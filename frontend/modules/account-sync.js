import { readAttempts, saveAttempt } from "../storage.js";
import { prompts } from "../prompts.js";
import { read, storageKey, watchRecords } from "./common.js";
import { learningHeaders, learningRequest } from "./learning-client.js";
import { notebookEntries } from "./notebook-data.js";
import { storeExamSummary } from "./exam-history.js";

export async function initAccountSync(user) {
  if (!user) return;
  const route = "records?owner=" + encodeURIComponent(user.id);
  const prefix = storageKey("pending.");
  const versionKey = (kind, key) => storageKey("revision." + kind + "." + key);
  const version = (kind, key) => Number(localStorage.getItem(versionKey(kind, key)) || 0);
  const notice = document.createElement("small");
  notice.className = "sync-status";
  notice.setAttribute("role", "status");
  document.querySelector(".account-navigation")?.append(notice);
  let timer, running;
  let backedUp = false;
  function pendingKeys() { return Object.keys(localStorage).filter(k => k.startsWith(prefix)); }
  function queue(kind, key, payload, migrate = false) {
    const item = prefix + kind + "." + key;
    if (migrate && (version(kind, key) || localStorage.getItem(item))) return;
    localStorage.setItem(item, JSON.stringify({ kind, key, payload, migrate }));
    notice.textContent = "Chờ đồng bộ";
    clearTimeout(timer);
    timer = setTimeout(sync, 350);
  }

  async function apply({ kind, key, payload }) {
    if (kind === "attempt") await saveAttempt(payload, false);
    if (kind === "exam" && payload) storeExamSummary(payload, false);
    if (kind === "note") {
      const list = read("notebook", []).filter(entry => entry.id !== key);
      localStorage.setItem(storageKey("notebook"), JSON.stringify([payload, ...list].sort((a,b) => (b.updatedAt || 0) - (a.updatedAt || 0))));
    }
    if (kind === "draft") {
      const slot = storageKey("writing-draft." + key);
      if (payload) localStorage.setItem(slot, JSON.stringify(payload));
      else localStorage.removeItem(slot);
    }
  }

  async function cycle() {
    // Publish the finished answer before deleting its draft, even if a device disconnects mid-sync.
    const slots = pendingKeys().sort((a,b) => Number(b.startsWith(prefix + "attempt.")) - Number(a.startsWith(prefix + "attempt.")));
    for (const slot of slots) {
      const raw = localStorage.getItem(slot);
      if (!raw) continue;
      const item = JSON.parse(raw);
      const { kind, key, payload } = item;
      const result = await learningRequest(route, "PUT", { ...item, base: version(kind, key) });
      if (result.conflict && !result.alreadySaved && !result.superseded && kind === "draft" && payload?.text?.trim() && payload.text !== result.payload?.text) {
        const prompt = prompts.writing.find(p => p.id === key) ?? { id: key, title: key };
        const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload.text));
        const copyId = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
        backedUp = true;
        await saveAttempt({ id: payload.id + "-copy-" + copyId, mode: "writing", conflictCopy: true, text: payload.text,
          savedAt: payload.updatedAt, prompt: { ...prompt, title: prompt.title + " (bản sao khi đồng bộ)" } });
      }
      if (result.conflict && localStorage.getItem(slot) !== raw) continue;
      localStorage.setItem(versionKey(kind, key), String(result.revision));
      if (localStorage.getItem(slot) !== raw) continue;
      if (result.conflict) {
        if (kind === "note" && !result.payload) continue;
        if (kind === "note" && !item.migrate && (payload.updatedAt || 0) > (result.payload.updatedAt || 0)) continue;
        await apply({ kind, key, payload: result.payload });
      }
      if (localStorage.getItem(slot) === raw) localStorage.removeItem(slot);
    }
    let cursor = Number(read("sync-cursor", 0));
    let count;
    do {
      const { records } = await learningRequest(route + "&after=" + cursor);
      count = records.length;
      for (const row of records) {
        if (localStorage.getItem(prefix + row.kind + "." + row.key)) return;
        if (row.revision > version(row.kind, row.key)) {
          await apply(row);
          localStorage.setItem(versionKey(row.kind, row.key), String(row.revision));
        }
        cursor = row.revision;
      }
      localStorage.setItem(storageKey("sync-cursor"), String(cursor));
    } while (count === 32);
  }

  function sync() {
    if (running) return running;
    clearTimeout(timer);
    running = (async () => {
      notice.textContent = "Đang đồng bộ…";
      try {
        if (navigator.locks) await navigator.locks.request("toeic-sync-" + user.id, cycle);
        else await cycle();
        notice.textContent = pendingKeys().length ? "Chờ đồng bộ" : backedUp ? "Đã đồng bộ · bản sao trong Bài đã lưu" : "Đã đồng bộ";
        if (pendingKeys().length) timer = setTimeout(sync, 350);
        window.dispatchEvent(new Event("learning-synced"));
      } catch (error) {
        if (error.status === 401 || error.status === 409) {
          notice.textContent = "Phiên học đã thay đổi · tải lại để đồng bộ";
          return;
        }
        notice.textContent = navigator.onLine ? "Chưa đồng bộ · thử lại sau" : "Đã lưu trên máy · chờ mạng";
        timer = setTimeout(sync, 30000);
      }
    })().finally(() => { running = null; });
    return running;
  }

  watchRecords(queue);
  try {
    if (!read("sync-exam-history", false)) {
      // Older tabs may have advanced their cursor past an unknown exam record.
      for (const key of Object.keys(localStorage).filter(key => key.startsWith(storageKey("revision.exam.")))) localStorage.removeItem(key);
      localStorage.removeItem(storageKey("sync-cursor"));
      localStorage.setItem(storageKey("sync-exam-history"), "true");
    }
    if (!read("sync-imported", false)) {
      for (const k of Object.keys(localStorage).filter(k => k.startsWith(storageKey("writing-draft.")))) {
        const draft = JSON.parse(localStorage.getItem(k));
        if (draft?.promptId) queue("draft", draft.promptId, draft, true);
      }
      for (const entry of notebookEntries()) queue("note", entry.id, entry, true);
      for (const item of await readAttempts()) if (item.mode === "writing") queue("attempt", item.id, item, true);
      localStorage.setItem(storageKey("sync-imported"), "true");
    }
  } catch { notice.textContent = "Chưa đọc được dữ liệu trên máy"; }
  window.addEventListener("online", sync);
  window.addEventListener("pagehide", () => {
    // A last keystroke can arrive after visibilitychange. Persisted changes are retried on the next visit.
    const pending = pendingKeys();
    const hasAttempts = pending.some(key => key.startsWith(prefix + "attempt."));
    for (const slot of pending) {
      const item = JSON.parse(localStorage.getItem(slot));
      if (!item || hasAttempts && item.kind === "draft" && item.payload === null) continue;
      const body = JSON.stringify({ ...item, base: version(item.kind, item.key) });
      if (new Blob([body]).size < 60000)
        fetch("./api/learning/" + route, { method: "PUT", keepalive: true, headers: learningHeaders(item), body }).catch(() => {});
    }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden || pendingKeys().length) sync(); });
  await sync();
}
