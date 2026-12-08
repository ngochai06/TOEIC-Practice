import { clozeExercises } from "../data/cloze.js";
import { byId, read, save } from "./common.js";
import { fillDeckSelect } from "./decks.js";
import { englishWords, sameEnglishWords } from "./english-answer.js";
import { showVocabularyNotes } from "./vocabulary-notes.js";
import { recordWordMistake, resolveWordMistake } from "./notebook-data.js";

export function initCloze() {
  const deck = byId("cloze-deck");
  const mode = byId("cloze-mode");
  const input = byId("cloze-input");
  const submit = byId("cloze-check");
  const reveal = byId("cloze-reveal");
  const retry = byId("cloze-retry");
  const hint = byId("cloze-hint");
  const result = byId("cloze-result");
  const note = byId("cloze-note");
  const previous = byId("cloze-previous");
  const next = byId("cloze-next");
  let mistakes = read("cloze.mistakes", {});
  let index = 0;
  let pool;
  let current;
  let resolved = false;
  let usedHint = false;

  fillDeckSelect(deck);

  function updateCount() {
    const count = clozeExercises.filter(item => (deck.value === "all" || item.deckId === deck.value) && mistakes[item.term]).length;
    byId("cloze-count").textContent = `${current ? index + 1 : 0} / ${pool.length} câu · ${count} cần ôn`;
  }

  function render() {
    pool = clozeExercises.filter(item => (deck.value === "all" || item.deckId === deck.value) &&
      (mode.value === "all" || mistakes[item.term]));
    index = Math.min(index, Math.max(pool.length - 1, 0));
    current = pool[index];
    resolved = false;
    usedHint = false;
    updateCount();
    note.textContent = current ? "" : "Chưa có câu cần ôn trong bộ thẻ này.";
    byId("cloze-exercise").hidden = !current;
    result.hidden = true;
    input.disabled = submit.disabled = reveal.disabled = false;
    previous.disabled = index === 0;
    next.disabled = index >= pool.length - 1;
    next.textContent = "Câu sau";
    if (!current) return;
    input.value = "";
    hint.parentElement.open = false;
    byId("cloze-topic").textContent = current.deckLabel;
    byId("cloze-prompt").textContent = current.prompt;
    showVocabularyNotes(hint, [current]);
  }

  function check(revealed) {
    if (!current || !result.hidden) return;
    if (!revealed && !englishWords(input.value).length) {
      note.textContent = "Hãy nhập cụm từ còn thiếu.";
      input.focus();
      return;
    }
    const correct = !revealed && sameEnglishWords(input.value, current.answer);
    const recalled = correct && !usedHint && !hint.parentElement.open;
    const key = "cloze.mistakes";
    mistakes = { ...read(key, mistakes) };
    if (recalled) {
      if (mistakes[current.term]) resolveWordMistake("cloze", current.term);
      delete mistakes[current.term];
    }
    else {
      mistakes[current.term] = true;
      recordWordMistake("cloze", current, { source: "Điền cụm từ", question: current.prompt,
        submitted: input.value.trim(), expected: current.answer, reason: revealed ? "revealed" : correct ? "hint" : "wrong" });
    }
    save(key, mistakes);
    resolved = mode.value === "review" && recalled;
    note.textContent = "";
    byId("cloze-feedback").textContent = recalled ? "Đúng cụm từ cần luyện." :
      correct ? "Khớp đáp án. Câu vẫn nằm trong danh sách để bạn thử lại mà không mở gợi ý." :
      revealed ? "Đã ghi câu này vào Sổ lỗi để bạn tự thử lại." : "Cụm bạn nhập chưa khớp. Bạn có thể làm lại câu này trong Sổ lỗi.";
    byId("cloze-solution").textContent = current.answer;
    byId("cloze-example").textContent = current.example;
    result.hidden = false;
    input.disabled = submit.disabled = reveal.disabled = true;
    retry.hidden = resolved;
    updateCount();
    next.disabled = !resolved && index >= pool.length - 1;
    next.textContent = resolved && pool.length === 1 ? "Hoàn tất lượt ôn" : "Câu sau";
    result.focus();
  }

  byId("cloze-form").onsubmit = event => { event.preventDefault(); check(false); };
  hint.parentElement.ontoggle = () => { if (hint.parentElement.open) usedHint = true; };
  reveal.onclick = () => check(true);
  retry.onclick = () => { render(); input.focus(); };
  previous.onclick = () => { index--; render(); };
  next.onclick = () => { if (!resolved) index++; render(); (current ? input : mode).focus(); };
  deck.onchange = mode.onchange = () => { index = 0; render(); };
  render();
  return { refresh() {
    const saved = read("cloze.mistakes", {});
    if (JSON.stringify(saved) !== JSON.stringify(mistakes)) { mistakes = saved; render(); }
  } };
}
