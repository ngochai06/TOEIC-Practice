import { read, save } from "./common.js";
import { dueRecallWords } from "./daily-recall.js";
import { completedDailyTerms } from "./daily-vocabulary.js";
import { dailyTask, practiceUrl, savedToday, scheduledTask } from "./today-session.js";
import { promptKind } from "../prompts.js";
import { examSummaries } from "./exam-history.js";
import { fullTestKinds } from "../data/full-tests.js";

const limits = { 5: 3, 15: 5, 30: 10 };

export function recommendTask(daily, { attempts = [], notes = [], exams = [], zone, now = Date.now() } = {}) {
  const scheduled = scheduledTask(daily);
  const alternate = !daily.focus || daily.focus === "both" ? dailyTask(daily, scheduled?.mode === "speaking" ? "writing" : "speaking") : null;
  const candidates = [scheduled, alternate].filter(Boolean);
  const remaining = candidates.filter(task => !savedToday(attempts, task, daily.date, zone));
  const withinTwoWeeks = timestamp => timestamp >= now - 14 * 86400000 && timestamp <= now;
  const recent = attempts.filter(a => !a.conflictCopy && a.prompt && withinTwoWeeks(a.savedAt));
  const recentExams = exams.filter(exam => withinTwoWeeks(exam.finishedAt));
  const ranked = (remaining.length ? remaining : candidates).map(task => {
    const repeated = notes.filter(note => !note.resolved && (!note.dueAt || note.dueAt <= now) && note.context === task.prompt.title &&
      note.source === (task.mode === "speaking" ? "Speaking" : "Writing") && note.occurrences?.length >= 2).length;
    const count = recent.filter(a => a.mode === task.mode && promptKind(a.mode, a.prompt) === task.kind).length;
    const testId = `full-${task.mode}`;
    const blankExams = recentExams.filter(exam => exam.testId === testId && exam.results.some((result, i) =>
      result.state === "blank" && fullTestKinds[testId][i] === task.kind)).length;
    return { task, repeated, blankExams, count };
  });
  const first = ranked[0];
  if (!first) return {};
  ranked.sort((a, b) => b.repeated - a.repeated || b.blankExams - a.blankExams || a.count - b.count);
  const choice = ranked[0];
  let reason = "Áp dụng từ vựng cùng chủ đề trong bài luyện hôm nay.";
  if (choice.repeated) reason = "Ôn lại lỗi lặp lại ở đề này trong sổ lỗi.";
  else if (choice.blankExams) reason = `Bạn đã bỏ trống dạng câu này trong ${choice.blankExams} đề thi thử gần đây.`;
  else if (choice !== first) reason = "Bạn đã lưu ít lượt hơn ở dạng bài này trong 14 ngày qua.";
  return { task: choice.task, reason };
}

export function selectBudget(daily, minutes, evidence) {
  if (!daily.date || !Object.hasOwn(limits, minutes)) return null;
  const existing = activeBudget(daily);
  if (existing?.minutes === minutes && existing.taskId) return existing;
  const done = completedDailyTerms(daily);
  const unfinished = daily.words.filter(w => !done.has(w.term));
  const ordered = [...dueRecallWords(daily), ...unfinished.filter(w => w.review), ...unfinished.filter(w => !w.review)];
  const terms = [...new Set(ordered.map(w => w.term))].slice(0, limits[minutes]);
  const { task, reason } = recommendTask(daily, { exams: examSummaries(), ...evidence });
  const session = { minutes, date: daily.date, level: daily.level, focus: daily.focus, terms,
    seen: existing?.minutes === minutes ? existing.seen : [], taskId: task?.prompt.id, reason };
  save("session-budget", session);
  return session;
}

export function activeBudget(daily) {
  const s = read("session-budget", null);
  if (s?.date !== daily.date || s?.level !== daily.level || s?.focus !== daily.focus || !limits[s?.minutes]) return null;
  return s;
}

export function budgetWords(daily, session) {
  const byTerm = new Map([...daily.words, ...dueRecallWords(daily)].map(w => [w.term, w]));
  return session.terms.filter(term => !session.seen.includes(term)).map(term => byTerm.get(term)).filter(Boolean);
}

export function markBudgetTerm(daily, term) {
  const s = activeBudget(daily);
  if (s && !s.seen.includes(term)) save("session-budget", { ...s, seen: [...s.seen, term] });
}

export function budgetPractice(daily) {
  const s = activeBudget(daily);
  const task = budgetTask(daily, s);
  return task && s ? practiceUrl(task.prompt.id) + "&session=" + s.minutes : "./";
}

export function budgetTask(daily, session) {
  if (session?.taskId) {
    const task = [dailyTask(daily, "speaking"), dailyTask(daily, "writing")].find(item => item?.prompt.id === session.taskId);
    if (task) return task;
  }
  return scheduledTask(daily);
}
