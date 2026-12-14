import { byId, element } from "./common.js";
import { ask } from "./coach.js";
import { sentenceLessons } from "../data/sentence-lessons.js";
import { lessonState } from "./sentence-progress.js";
import { buildLesson, lessonPrompts, savedLessons, storeLesson } from "./lesson-bank.js";
import { icon } from "./navigation.js";

const fold = value => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d");

export function openPicker() {
  const entries = lessonPrompts();
  const cache = new Map(savedLessons().map(lesson => [lesson.id, lesson]));
  const themes = [...new Set(entries.map(entry => entry.theme))].sort((a,b) => a.localeCompare(b,"vi"));
  const filters = byId("bank-filters");
  const theme = byId("bank-theme");
  const query = byId("bank-query");
  const list = byId("bank-list");
  const button = byId("bank-create");
  const cancel = byId("bank-cancel");
  const status = byId("bank-status");
  const words = byId("bank-words");
  const more = byId("bank-more");
  let selected, request, limit = 6;
  const match = {
    all: () => true, email: e => e.kind === "email", essay: e => e.kind === "essay",
    speaking: e => e.mode === "speaking", saved: e => cache.has(e.id)
  };
  byId("bank-total").textContent = themes.length + " chủ đề · " + entries.length + " đề";
  theme.replaceChildren(new Option("Tất cả chủ đề", ""), ...themes.map(t => new Option(t, t)));
  filters.replaceChildren();
  for (const [key, label] of Object.entries({ all: "Tất cả", email: "Email", essay: "Essay", speaking: "Speaking", saved: "Đã tạo" })) {
    const tab = element("button", label + " · " + entries.filter(match[key]).length);
    tab.type = "button";
    tab.dataset.filter = key;
    tab.onclick = () => {
      filters.dataset.active = key;
      theme.value = query.value = "";
      render();
    };
    filters.append(tab);
  }
  function stop() {
    request?.abort();
    request = null;
    button.disabled = words.disabled = false;
    cancel.hidden = true;
    status.textContent = "";
  }
  function choose(entry) {
    stop();
    selected = entry;
    byId("bank-size").hidden = !entry || cache.has(entry.id);
    button.hidden = !entry;
    byId("bank-kind").textContent = entry ? entry.label + " · " + entry.theme : "";
    byId("bank-title").textContent = entry?.prompt.title ?? "Chưa có đề phù hợp";
    byId("bank-task").textContent = entry?.task ?? "";
    const stored = cache.get(entry?.id);
    const state = stored && lessonState(stored);
    byId("bank-note").textContent = !entry ? "Thử chọn dạng bài khác hoặc đổi từ khóa." :
      stored ? stored.phrases.length + " từ · " + state.count + "/" + stored.items.length + " lượt gõ · Đã lưu trên máy" :
      "Groq chỉ nhận đề đã chọn. Bài tạo xong được lưu trên máy. Bạn có thể xem đáp án sau khi nộp bài.";
    button.textContent = !stored ? "Tạo bài với Groq" : state.next === "review" ? "Xem lại bài" : "Tiếp tục học";
    for (const row of list.children) row.setAttribute("aria-pressed", String(row.dataset.id === entry?.id));
  }
  function render(extend = false) {
    const key = filters.dataset.active || "all";
    for (const tab of filters.children) tab.setAttribute("aria-pressed", String(tab.dataset.filter === key));
    const search = fold(query.value.trim());
    const results = entries.filter(e => match[key](e) && (!theme.value || theme.value === e.theme) &&
      fold([e.theme, e.prompt.title, e.task, e.prompt.terms?.join(" ")].join(" ")).includes(search));
    if (!extend) limit = 6;
    byId("bank-count").textContent = results.length + " đề phù hợp";
    list.replaceChildren();
    for (const entry of results.slice(0, limit)) {
      const row = element("button");
      row.type = "button";
      row.dataset.id = entry.id;
      const content = element("span");
      content.append(element("small", entry.label + " · " + entry.theme), element("strong", entry.prompt.title));
      row.append(icon(entry.mode === "speaking" ? "mic" : entry.kind === "essay" ? "pen" : "mail"), content,
        cache.has(entry.id) ? element("small", lessonState(cache.get(entry.id)).percent + "%") : icon("arrow"));
      row.onclick = () => {
        choose(entry);
        if (matchMedia("(max-width: 810px)").matches) button.closest("section").scrollIntoView({ block: "start" });
      };
      list.append(row);
    }
    more.hidden = limit >= results.length;
    choose(extend && results.includes(selected) ? selected : results[0]);
  }
  query.oninput = theme.onchange = () => render();
  more.onclick = () => { limit += 8; render(true); };
  cancel.onclick = stop;
  button.onclick = async () => {
    if (request || !selected) return;
    const entry = selected;
    let lesson = cache.get(entry.id);
    if (!lesson) {
      const controller = request = new AbortController();
      button.disabled = words.disabled = true;
      cancel.hidden = false;
      status.textContent = "Groq đang viết bài mẫu và chọn từ trọng tâm…";
      const count = Number(words.value);
      try {
        const raw = await ask("server", "lesson", { kind: entry.kind, task: entry.task, count }, { signal: controller.signal });
        if (controller.signal.aborted) return;
        lesson = buildLesson(entry, raw, count);
        storeLesson(lesson);
        cache.set(entry.id, lesson);
        stop();
      } catch (error) {
        if (!controller.signal.aborted) {
          stop();
          status.textContent = error.message + " Bạn cũng có thể học bài có sẵn ở cuối trang.";
        }
        return;
      }
    }
    location.hash = "typing/" + lesson.id + "/" + lessonState(lesson).next;
  };
  const basic = byId("bank-basic");
  basic.replaceChildren();
  for (const lesson of sentenceLessons) {
    const link = element("a", undefined, "card");
    link.href = "#typing/" + lesson.id + "/" + lessonState(lesson).next;
    link.append(icon(lesson.icon), lesson.title);
    basic.append(link);
  }
  render();
  return { dispose: stop };
}
