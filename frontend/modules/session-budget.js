import { read, save } from "./common.js";
import { dueRecallWords } from "./daily-recall.js";
import { completedDailyTerms } from "./daily-vocabulary.js";
import { practiceUrl, scheduledTask } from "./today-session.js";

const limits = { 5: 3, 15: 5, 30: 10 };

export function selectBudget(daily, minutes) {
  if (!daily.date || !Object.hasOwn(limits, minutes)) return null;
  const done = completedDailyTerms(daily);
  const ordered = [...dueRecallWords(daily), ...daily.words.filter(w => w.review), ...daily.words.filter(w => !w.review && !done.has(w.term))];
  const terms = [...new Set(ordered.map(w => w.term))].slice(0, limits[minutes]);
  const session = { minutes, date: daily.date, level: daily.level, focus: daily.focus, terms, seen: [] };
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
  const task = scheduledTask(daily);
  const s = activeBudget(daily);
  return task && s ? practiceUrl(task.prompt.id) + "&session=" + s.minutes : "./";
}
