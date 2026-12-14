import { storedLesson } from "./lesson-bank.js";
import { read, save } from "./common.js";
import { sentenceLessons } from "../data/sentence-lessons.js";
import { englishWords, sameEnglishWords } from "./english-answer.js";

export const stages = ["type", "speaking", "writing", "review"];
export const stageLabels = ["Gõ câu", "Speaking", "Writing", "Ôn lại"];
export const courseUrl = (lesson, stage) => "./study.html#typing/" + lesson.id + "/" + stage;

export function lessonState(lesson) {
  const state = read("sentence." + lesson.id, {});
  const typed = lesson.items.map((_, i) => state?.typed?.[i] || 0);
  const count = typed.filter(Boolean).length;
  if (lesson.mode) {
    const done = !!state?.[lesson.mode];
    const completed = [count === typed.length, done && lesson.mode === "speaking", done && lesson.mode === "writing"];
    const next = !completed[0] ? "type" : !done ? lesson.mode : "review";
    const percent = Math.round(100 * (count + Number(done)) / (typed.length + 1));
    return { ...state, typed, count, completed, next, percent };
  }
  const completed = [count === typed.length, !!state?.speaking, !!state?.writing];
  const next = stages[completed.indexOf(false)] ?? "review";
  const units = count + Number(completed[1]) + Number(completed[2]);
  return { ...state, typed, count, completed, next, percent: Math.round(100 * units / (typed.length + 2)) };
}

export function updateLesson(lesson, changes) {
  const key = "sentence." + lesson.id;
  save(key, { ...read(key, {}), ...changes });
}

export function completeItem(lesson, index, zone, now = Date.now()) {
  const { typed, activity = [] } = lessonState(lesson);
  typed[index] = now;
  // Keep one timestamp per practice day, even after the learner repeats an item.
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" });
  if (!activity.length || fmt.format(activity.at(-1)) !== fmt.format(now)) activity.push(now);
  updateLesson(lesson, { typed, activity });
}

export function resumeLesson() {
  const last = read("sentence-last", null);
  const current = storedLesson(last) ?? sentenceLessons.find(l => l.id === last);
  if (current && lessonState(current).next !== "review") return current;
  return sentenceLessons.find(l => lessonState(l).next !== "review") ?? current ?? sentenceLessons[0];
}

export function gradeTyping(raw, reference) {
  const words = englishWords(raw);
  const expected = englishWords(reference);
  if (!words.length) return { error: "Hãy gõ đáp án tiếng Anh trước khi kiểm tra." };
  if (sameEnglishWords(raw, reference) && !/[^\x00-\x7F‘’“”–—…]/.test(raw)) return { correct: true };
  const index = expected.findIndex((word, i) => word !== words[i]);
  if (index < 0) return { error: words.length > expected.length ? "Bạn đã gõ thừa từ ở cuối." : "Kiểm tra lại ký tự có dấu trong đáp án." };
  const hint = expected[index][0] + "＿".repeat(expected[index].length - 1);
  return { index, error: (index >= words.length ? "Còn thiếu từ thứ " : "Kiểm tra từ thứ ") + (index + 1) + " · " + hint };
}

export function calendarStats(times, zone, now = Date.now()) {
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" });
  const active = new Set(times.filter(t => Number.isFinite(t) && t > 0 && t <= now).map(t => fmt.format(t)));
  const today = Date.parse(fmt.format(now));
  const day = n => new Date(today - n * 86400000).toISOString().slice(0, 10);
  const days = Array.from({ length: 7 }, (_, i) => day(6 - i));
  let streak = 0;
  const start = active.has(day(0)) ? 0 : 1;
  while (active.has(day(start + streak))) streak++;
  return { streak, days, active };
}
