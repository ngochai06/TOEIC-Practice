import { changedRecord, element, read, storageKey } from "./common.js";
import { fullTestKinds } from "../data/full-tests.js";

const key = "exam-history";
const states = { answered: "Có câu trả lời", unrecorded: "Đã qua câu, chưa có bản ghi", blank: "Bỏ trống", unsubmitted: "Chưa nộp" };

export function examSummaries() {
  const entries = read(key, []);
  return Array.isArray(entries) ? entries.filter(entry => entry && Object.hasOwn(fullTestKinds, entry.testId) &&
    typeof entry.id === "string" && Number.isFinite(entry.finishedAt) && Math.abs(entry.finishedAt) <= 8640000000000000 &&
    Array.isArray(entry.results) && entry.results.length === fullTestKinds[entry.testId].length &&
    entry.results.every(result => result && Object.hasOwn(states, result.state))) : [];
}

export function storeExamSummary(summary, notify = true) {
  const entries = examSummaries();
  if (entries.some(item => item.id === summary.id)) return;
  const sorted = [summary, ...entries].sort((a, b) => b.finishedAt - a.finishedAt);
  localStorage.setItem(storageKey(key), JSON.stringify(sorted.slice(0, 50)));
  if (notify) changedRecord("exam", summary.id, summary);
}

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function renderExamHistory(panel) {
  const entries = examSummaries();
  const list = panel.querySelector("div");
  list.replaceChildren(...entries.map(summary => {
    const skill = summary.testId === "full-speaking" ? "Speaking" : "Writing";
    const row = element("details", undefined, "translation-hint");
    row.append(element("summary", `${skill} · ${date.format(summary.finishedAt)}`));
    const answered = summary.results.filter(result => result.state === "answered").length;
    const timedOut = summary.results.filter(result => result.timedOut).length;
    row.append(element("p", `${answered}/${summary.results.length} câu có câu trả lời · ${timedOut} câu hết giờ`, "practice-note"));
    const questions = element("ol");
    questions.append(...summary.results.map(result => element("li", states[result.state] + (result.timedOut ? " · Hết giờ" : ""))));
    row.append(questions);
    return row;
  }));
  panel.hidden = !list.childElementCount;
}
