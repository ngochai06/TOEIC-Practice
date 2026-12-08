import { contrastsFor } from "../data/daily-contrasts.js";
import { clozeExercises } from "../data/cloze.js";
import { vocabulary } from "../data/vocabulary.js";
import { byId, element } from "./common.js";
import { recallPool, recordRecall } from "./daily-recall.js";
import { englishWords, sameEnglishWords } from "./english-answer.js";
import { showVocabularyNotes } from "./vocabulary-notes.js";
import { recordWordMistake, resolveWordMistake } from "./notebook-data.js";

const roundSize = 6;

export function contrastQuestions(daily) {
  const words = recallPool(daily.words);
  const assigned = new Map(words.map(word => [word.term, word]));
  const bank = new Map(vocabulary.map(word => [word.term, word]));
  const rows = contrastsFor(daily.email?.themeId ?? daily.lesson.id);
  const questions = [];
  const used = new Set();
  const themeWords = rows.flatMap(row => row.slice(0, 2)).map(term => bank.get(term)).filter(Boolean);
  for (const [left, right, leftCue, rightCue, explanation] of rows) {
    if (!bank.has(left) || !bank.has(right)) continue;
    for (const [term, distractor, cue] of [[left, right, leftCue], [right, left, rightCue]]) {
      if (!assigned.has(term) || used.has(term)) continue;
      used.add(term);
      questions.push({ word: assigned.get(term), other: bank.get(distractor), cue, explanation });
    }
  }
  const clozes = new Map(clozeExercises.map(item => [item.term, item]));
  for (const word of words) {
    if (questions.length >= roundSize) break;
    if (used.has(word.term)) continue;
    const size = englishWords(word.term).length;
    const related = word.themeId ? vocabulary.filter(other => other.themeId === word.themeId) : [];
    const candidates = [...themeWords, ...words, ...related, ...daily.words].filter(other => other.term !== word.term && other.meaning !== word.meaning);
    const other = candidates.find(item => englishWords(item.term).length === size) ?? candidates[0];
    if (!other) continue;
    const context = clozes.get(word.term);
    questions.push({
      word, other, cue: word.exampleVi || `Trong tình huống hôm nay, bạn muốn diễn đạt “${word.meaning}”.`,
      sentence: word.exampleVi && context && sameEnglishWords(word.term, context.answer) ? context.prompt : "",
      explanation: `Trong tình huống này, ${word.term} diễn đạt “${word.meaning}”. ${other.term} diễn đạt “${other.meaning}”.`
    });
  }
  return questions.slice(0, roundSize);
}

export function initDailyContrasts(onSaved) {
  const count = byId("daily-contrast-count");
  const cue = byId("daily-contrast-cue");
  const sentence = byId("daily-contrast-sentence");
  const choices = byId("daily-contrast-choices");
  const feedback = byId("daily-contrast-status");
  const explanation = byId("daily-contrast-explanation");
  const notes = byId("daily-contrast-notes");
  const next = byId("daily-contrast-next");
  let run;

  function render() {
    const item = run.questions[run.index];
    feedback.textContent = explanation.textContent = "";
    choices.replaceChildren();
    next.hidden = true;
    notes.hidden = true;
    notes.replaceChildren();
    cue.textContent = item?.cue ?? "";
    sentence.textContent = item?.sentence ?? "";
    if (!item) {
      count.textContent = `Đúng ${run.correct}/${run.questions.length} · ${run.missed} từ đã lưu ôn ngày mai`;
      next.hidden = false;
      next.textContent = "Chơi lại";
      next.focus();
      return;
    }
    count.textContent = `Câu ${run.index + 1} / ${run.questions.length}`;
    const options = run.index % 2 ? [item.word, item.other] : [item.other, item.word];
    choices.append(...options.map(option => {
      const button = element("button", option.term, "button subtle");
      button.type = "button";
      button.lang = "en";
      button.onclick = () => choose(option, button);
      return button;
    }));
  }

  async function choose(option, selected) {
    const current = run;
    if (current.busy || current.answered) return;
    const item = current.questions[current.index];
    const correct = option.term === item.word.term;
    const buttons = [...choices.querySelectorAll("button")];
    current.busy = true;
    buttons.forEach(button => { button.disabled = true; });
    try {
      if (!correct) {
        await recordRecall(current.daily, item.word, "missed");
        recordWordMistake("contrast", item.word, { source: "Phân biệt từ", question: [item.cue, item.sentence].filter(Boolean).join("\n"),
          lang: "vi", submitted: option.term, explanation: item.explanation });
      } else resolveWordMistake("contrast", item.word.term);
      if (run !== current) return;
      if (correct) current.correct++;
      else {
        current.missed++;
        onSaved();
      }
      current.answered = true;
      buttons.find(button => button.textContent === item.word.term).dataset.choice = "correct";
      if (!correct) selected.dataset.choice = "incorrect";
      feedback.textContent = correct ? "Chính xác." : `Đáp án là “${item.word.term}”. Đã lưu từ này để ôn ngày mai.`;
      explanation.textContent = item.explanation;
      showVocabularyNotes(notes, [item.word, item.other]);
      notes.hidden = false;
      next.textContent = current.index + 1 < current.questions.length ? "Câu tiếp" : "Xem kết quả";
      next.hidden = false;
      next.focus();
    } catch (error) {
      if (run === current) {
        feedback.textContent = error.message;
        buttons.forEach(button => { button.disabled = false; });
      }
    } finally {
      current.busy = false;
    }
  }

  function open(daily, questions) {
    run = { daily, questions, index: 0, correct: 0, missed: 0 };
    render();
  }

  next.onclick = () => {
    if (!run) return;
    if (run.index >= run.questions.length) open(run.daily, run.questions);
    else {
      run.index++;
      run.answered = false;
      render();
    }
    choices.querySelector("button")?.focus();
  };
  return { open, stop() { run = undefined; } };
}
