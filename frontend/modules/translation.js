import { bilingualExamples as translationExercises } from "../data/vocabulary.js";
import { byId, read, save } from "./common.js";
import { fillDeckSelect } from "./decks.js";
import { showVocabularyNotes } from "./vocabulary-notes.js";

export { translationExercises };

export function initTranslation() {
  const deck = byId("translate-deck");
  const direction = byId("translate-direction");
  const mode = byId("translate-mode");
  const answer = byId("translate-answer");
  const check = byId("translate-check");
  const reveal = byId("translate-reveal");
  const result = byId("translate-result");
  const note = byId("translate-note");
  const review = byId("translate-review");
  const complete = byId("translate-complete");
  const previous = byId("translate-previous");
  const next = byId("translate-next");
  const progress = read("translation", { "en-vi": {}, "vi-en": {} });
  let index = 0;
  let exercise;

  fillDeckSelect(deck, { byTask: false });

  function setRevealed(revealed) {
    result.hidden = !revealed;
    check.setAttribute("aria-expanded", String(revealed));
    reveal.setAttribute("aria-expanded", String(revealed));
  }

  function render({ keepAnswer = false } = {}) {
    const ratings = progress[direction.value];
    const topic = translationExercises.filter(item => deck.value === "all" || item.deckId === deck.value);
    const needsReview = topic.filter(item => ratings[item.term] === "review");
    const pool = mode.value === "review" ? needsReview : topic;
    index = Math.min(index, Math.max(0, pool.length - 1));
    exercise = pool[index];
    const understood = topic.filter(item => ratings[item.term] === "understood").length;
    byId("translate-count").textContent = `${exercise ? index + 1 : 0} / ${pool.length} câu · ${understood} đã hiểu · ${needsReview.length} cần ôn`;
    byId("translate-exercise").hidden = !exercise;
    previous.disabled = index === 0;
    next.disabled = index >= pool.length - 1;
    note.textContent = exercise ? "" : "Chưa có câu cần ôn trong chủ đề và chiều dịch này.";
    if (!keepAnswer) {
      answer.value = "";
      setRevealed(false);
      byId("translate-hint").parentElement.open = false;
    }
    if (!exercise) return;
    const reverse = direction.value === "vi-en";
    answer.lang = reverse ? "en" : "vi";
    byId("translate-topic").textContent = exercise.deckLabel;
    Object.assign(byId("translate-prompt"), { textContent: reverse ? exercise.exampleVi : exercise.example, lang: reverse ? "vi" : "en" });
    showVocabularyNotes(byId("translate-hint"), [exercise]);
    Object.assign(byId("translate-sample"), { textContent: reverse ? exercise.example : exercise.exampleVi, lang: reverse ? "en" : "vi" });
    review.setAttribute("aria-pressed", String(ratings[exercise.term] === "review"));
    complete.setAttribute("aria-pressed", String(ratings[exercise.term] === "understood"));
  }

  function rate(rating) {
    if (!exercise || result.hidden) return;
    const keepAnswer = mode.value === "all" || rating === "review";
    progress[direction.value][exercise.term] = rating;
    save("translation", progress);
    render({ keepAnswer });
    if (exercise) note.textContent = rating === "review" ? "Đã thêm câu vào danh sách cần ôn." : "Đã lưu tiến độ.";
    if (!keepAnswer) (exercise ? answer : mode).focus();
  }

  byId("translate-form").onsubmit = event => {
    event.preventDefault();
    if (!answer.value.trim()) {
      note.textContent = "Hãy nhập bản dịch của bạn hoặc chọn xem bản dịch mẫu.";
      answer.focus();
      return;
    }
    note.textContent = "";
    setRevealed(true);
  };
  reveal.onclick = () => {
    note.textContent = "";
    setRevealed(true);
  };
  review.onclick = () => rate("review");
  complete.onclick = () => rate("understood");
  previous.onclick = () => { index--; render(); };
  next.onclick = () => { index++; render(); };
  deck.onchange = direction.onchange = mode.onchange = () => { index = 0; render(); };
  render();
}
