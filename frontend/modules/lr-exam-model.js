import { firstForm } from "../data/exam-one.js";
import { shortSets } from "../data/exam-short.js";
import { dialogues } from "../data/exam-listening.js";
import { talks } from "../data/exam-talks.js";
import { grammar } from "../data/exam-grammar.js";
import { cloze } from "../data/exam-cloze.js";
import { passages } from "../data/exam-reading.js";

export const forms = [1, 2, 3, 4, 5];
export const minutes = [45, 75];

// Stable order is essential for resuming and reviewing saved answers.
export function buildExam(number) {
  if (!forms.includes(number)) throw new RangeError("Invalid form");
  let seed = 1079 * number;
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(seed * (i + 1) / 4294967296);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  const form = number - 1;
  const pool = form ? [...shortSets(form), ...dialogues(form), ...talks(form), ...cloze(form), ...passages(form)] : structuredClone(firstForm);
  pool.push(...grammar(form));
  const groups = [];
  for (let part = 1; part <= 7; part++) {
    const section = pool.filter(g => g.part === part);
    if (part !== 7) groups.push(...shuffle(section));
    else for (const size of [1, 2, 3]) groups.push(...shuffle(section.filter(g => g.docs.length === size)));
  }
  const questions = [];
  groups.forEach((group, index) => {
    group.index = index;
    group.first = questions.length + 1;
    group.questions.forEach(q => {
      q.skill ??= ["", "Quan sát hình", "Hỏi đáp", "Chi tiết", "Chi tiết", "Từ vựng và ngữ pháp", "Hoàn thành đoạn", group.docs?.length > 1 ? "Đối chiếu văn bản" : "Đọc hiểu"][group.part];
      q.n = questions.length + 1;
      q.id = "exam-" + number + "-" + q.n;
      q.index = index;
      q.part = group.part;
      q.order = shuffle(q.choices.map((_, i) => i));
      questions.push(q);
    });
  });
  return { groups, questions };
}

export function begin(number, now = Date.now()) {
  return { number, started: now, stage: 0, position: 1, deadline: now + minutes[0] * 60000, answers: {}, flags: [] };
}

// A late wake-up must not extend either section, even across a reload.
export function advance(run, now = Date.now(), manual = false) {
  if (run.stage === 2 || (!manual && now < run.deadline)) return false;
  if (run.stage === 0) {
    run.stage = 1;
    run.position = 101;
    run.deadline = Math.min(now, run.deadline) + minutes[1] * 60000;
    if (now < run.deadline) return true;
  }
  run.stage = 2;
  run.finished = Math.min(now, run.deadline);
  return true;
}

export const correct = (run, q) => q.order[run.answers[q.n]] === 0;

export function result(run, questions) {
  const byPart = Array.from({ length: 7 }, () => ({ total: 0, right: 0, skipped: 0 }));
  const scores = [0, 0];
  for (const q of questions) {
    const part = byPart[q.part - 1];
    part.total++;
    if (run.answers[q.n] == null) part.skipped++;
    else if (correct(run, q)) {
      part.right++;
      scores[Number(q.part >= 5)]++;
    }
  }
  return { byPart, scores, total: scores[0] + scores[1], skipped: byPart.reduce((s, p) => s + p.skipped, 0) };
}
