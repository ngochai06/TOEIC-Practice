import { byId, element } from "./common.js";
import { addWritingCorrection, matchesNotebookAnswer, mistakeCategories, notebookCategory, notebookEntries, notebookPractice, resolveNotebookEntry } from "./notebook-data.js";

export function initNotebook() {
  const select = byId("notebook-select");
  const category = byId("notebook-category");
  const browse = byId("notebook-browse");
  const detail = byId("notebook-detail");
  const start = byId("notebook-start");
  const form = byId("notebook-practice");
  const input = byId("notebook-answer");
  const feedback = byId("notebook-feedback");
  let selected;
  let exercise;

  function showDetail() {
    const entry = notebookEntries().find(item => item.id === select.value);
    if (!entry) return;
    selected = entry;
    const meta = element("p", [entry.source, entry.context, mistakeCategories[notebookCategory(entry)],
      entry.occurrences?.length > 1 ? `${entry.occurrences.length} lần gặp` : ""].filter(Boolean).join(" · "), "practice-note");
    const question = element("p", entry.question, "notebook-question");
    question.lang = entry.lang;
    const answers = element("dl", undefined, "notebook-answers");
    function line(label, value) {
      const answer = element("dd", value);
      answer.lang = "en";
      answers.append(element("dt", label), answer);
    }
    if (entry.source !== "Writing" && entry.submitted) line("Bạn đã trả lời", entry.submitted);
    line(entry.source === "Writing" ? "Câu sau khi sửa" : "Đáp án", entry.expected);
    detail.replaceChildren(meta, element("h3", entry.source === "Writing" ? "Câu bạn đã viết" : "Câu đã luyện"), question, answers);
    if (entry.reason === "revealed" || entry.reason === "hint") {
      detail.append(element("p", entry.reason === "revealed" ? "Bạn đã mở đáp án ở lượt này." : "Bạn đã dùng gợi ý ở lượt này.", "practice-note"));
    }
    if (entry.example && entry.example !== entry.question) {
      const example = element("p", entry.example);
      example.lang = "en";
      detail.append(example);
    }
    if (entry.explanation) detail.append(element("p", entry.explanation));
    start.textContent = entry.resolved ? "Luyện lại lần nữa" : "Làm lại";
  }

  function refresh(requested) {
    const all = notebookEntries();
    const groups = new Set(all.map(notebookCategory).filter(Boolean));
    const filter = category.value;
    category.replaceChildren(new Option("Tất cả nhóm", ""), ...[...groups].sort((a, b) =>
      mistakeCategories[a].localeCompare(mistakeCategories[b], "vi")).map(group => new Option(mistakeCategories[group], group)));
    category.hidden = byId("notebook-category-label").hidden = !groups.size;
    if (groups.has(filter) && (!requested || all.some(entry => entry.id === requested && notebookCategory(entry) === filter))) category.value = filter;
    const list = category.value ? all.filter(entry => notebookCategory(entry) === category.value) : all;
    const pending = list.filter(entry => !entry.resolved);
    const resolved = list.filter(entry => entry.resolved);
    byId("notebook-count").textContent = list.length ? `${pending.length} cần luyện · ${resolved.length} đã sửa đúng` : "Sổ lỗi của bạn đang trống.";
    byId("notebook-empty").hidden = Boolean(list.length);
    browse.hidden = !list.length;
    form.hidden = true;
    feedback.textContent = "";
    const previous = select.value;
    select.replaceChildren();
    for (const [label, entries] of [["Cần luyện", pending], ["Đã sửa đúng", resolved]]) {
      if (!entries.length) continue;
      const group = element("optgroup");
      group.label = label;
      for (const entry of entries) group.append(new Option(entry.source + " · " + entry.title, entry.id));
      select.append(group);
    }
    const id = requested ?? previous;
    if (list.some(entry => entry.id === id)) select.value = id;
    showDetail();
  }

  select.onchange = () => { feedback.textContent = ""; showDetail(); };
  category.onchange = () => refresh();
  start.onclick = () => {
    exercise = notebookPractice(selected);
    browse.hidden = true;
    form.hidden = false;
    byId("notebook-add").open = false;
    byId("notebook-practice-title").textContent = exercise.isNew ? "Thử lại trong câu mới" : "Làm lại câu gốc";
    Object.assign(byId("notebook-question"), { lang: exercise.lang, textContent: exercise.prompt });
    Object.assign(byId("notebook-hint"), { hidden: !exercise.hint, textContent: exercise.hint ? "Nghĩa cần diễn đạt · " + exercise.hint : "" });
    byId("notebook-answer-label").textContent = exercise.rewrite ? "Viết lại câu đã sửa" : exercise.prompt.includes("____") ? "Điền từ hoặc cụm từ còn thiếu" : "Cụm tiếng Anh";
    feedback.textContent = input.value = "";
    input.focus();
  };
  byId("notebook-back").onclick = () => { refresh(selected.id); start.focus(); };
  form.onsubmit = event => {
    event.preventDefault();
    if (!matchesNotebookAnswer(input.value, exercise.answer, exercise.rewrite)) {
      feedback.textContent = "Câu trả lời chưa khớp. Hãy thử lại hoặc xem lại câu gốc.";
      input.focus();
      return;
    }
    if (!resolveNotebookEntry(selected)) {
      feedback.textContent = "Bạn đã trả lời đúng. Trình duyệt chưa lưu được kết quả, hãy thử lại.";
      return;
    }
    refresh(selected.id);
    feedback.textContent = exercise.isNew ? "Chính xác. Bạn đã dùng đúng từ trong câu mới." : "Chính xác. Bạn đã tự sửa được câu này.";
    select.focus();
  };
  byId("notebook-add-form").onsubmit = event => {
    event.preventDefault();
    const original = byId("notebook-original").value.trim();
    const corrected = byId("notebook-corrected").value.trim();
    if (!original || !corrected || matchesNotebookAnswer(original, corrected, true)) {
      feedback.textContent = "Nhập câu gốc và câu đã chỉnh sửa để lưu lỗi.";
      byId("notebook-corrected").focus();
      return;
    }
    const entry = addWritingCorrection(original, corrected);
    if (!entry) { feedback.textContent = "Chưa lưu được câu. Hãy kiểm tra bộ nhớ trình duyệt rồi thử lại."; return; }
    event.currentTarget.reset();
    byId("notebook-add").open = false;
    refresh(entry.id);
    feedback.textContent = "Đã thêm câu Writing vào sổ lỗi.";
    start.focus();
  };
  return { refresh };
}
