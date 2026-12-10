import { element } from "./common.js";
import { matchesNotebookAnswer, notebookPractice, resolveNotebookEntry } from "./notebook-data.js";

export function todayMistakes(root, refresh) {
  const select = element("select");
  const label = element("label", "Chọn lỗi để ôn");
  label.append(select);
  const start = element("button", "Ôn ngay", "button primary");
  start.type = "button";
  const form = element("form");
  const question = element("p", "", "notebook-question");
  const input = element("input");
  Object.assign(input, { required: true, maxLength: 2000, lang: "en" });
  const inputLabel = element("label");
  const check = element("button", "Kiểm tra", "button subtle");
  check.type = "submit";
  form.append(question, inputLabel, check);
  form.hidden = true;
  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  const detail = element("details", undefined, "translation-hint");
  root.append(label, start, form, status);
  let entries = [], active;
  let requested = new URLSearchParams(location.search).get("mistake");
  function reset() {
    active = null;
    form.hidden = true;
    start.hidden = false;
    status.textContent = "";
  }
  select.onchange = reset;
  start.onclick = () => {
    const entry = entries.find(e => e.id === select.value);
    if (!entry) return;
    active = entry;
    const exercise = notebookPractice(entry);
    Object.assign(question, { textContent: exercise.prompt, lang: exercise.lang });
    inputLabel.textContent = exercise.rewrite ? "Viết lại câu đã sửa" : entry.source === "Speaking" ? "Nói cả câu, rồi nhập cụm còn thiếu" :
      exercise.prompt.includes("____") ? "Điền từ hoặc cụm còn thiếu" : "Câu trả lời của bạn";
    inputLabel.append(input);
    input.value = "";
    detail.replaceChildren(element("summary", "Xem lại lỗi gốc"), element("p", entry.question),
      element("p", entry.expected), element("p", entry.explanation || ""));
    detail.open = false;
    form.append(detail);
    form.hidden = false;
    start.hidden = true;
    status.textContent = "";
    input.focus();
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (!active) return;
    const exercise = notebookPractice(active);
    if (!matchesNotebookAnswer(input.value, exercise.answer, exercise.rewrite)) {
      status.textContent = "Chưa khớp với đáp án. Bạn có thể xem lại lỗi gốc rồi thử thêm lần nữa.";
      input.focus();
      return;
    }
    if (!resolveNotebookEntry(active)) { status.textContent = "Chưa lưu được kết quả. Hãy thử lại."; return; }
    reset();
    refresh();
    status.textContent = "Chính xác! Đã ghi nhận bạn sửa được lỗi này.";
    root.hidden = false;
  };
  return list => {
    entries = list;
    const previous = select.value;
    if (active && !list.some(e => e.id === active.id)) reset();
    select.replaceChildren(...list.map(e => {
      const timing = e.dueAt > Date.now() ? " · ôn từ " + new Date(e.dueAt).toLocaleDateString("vi-VN") : "";
      return new Option(e.source + " · " + e.title + timing, e.id);
    }));
    if (list.some(e => e.id === previous)) select.value = previous;
    if (requested && list.some(e => e.id === requested)) {
      select.value = requested;
      requested = null;
    }
    label.hidden = !list.length;
    start.hidden = !list.length || Boolean(active);
    root.hidden = !list.length && !status.textContent;
  };
}
