import { vocabulary } from "../data/vocabulary.js";
import { read, save } from "./common.js";
import { dailySession } from "../data/guided-lessons.js";
import { fitsLevel } from "../data/levels.js";
import { learning, updateDailyWord } from "./learning-client.js";

export const recallReviewKey = "recall-reviews";
export const recallRoundSize = 8;
export const nextRecallDay = date => new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);

export function guestRecallDue(date) {
  const queue = read(recallReviewKey, {});
  return vocabulary.filter(word => Object.hasOwn(queue, word.term) && queue[word.term] <= date)
    .sort((a, b) => queue[a.term].localeCompare(queue[b.term]));
}

export async function recordRecall({ personal, date }, word, recall) {
  if (personal) return updateDailyWord({ term: word.term, date, recall });
  if (date !== dailySession().date) throw new Error("Đã sang ngày mới. Hãy mở lại danh sách hôm nay.");
  let queue = { ...read(recallReviewKey, {}) };
  if (recall === "missed") {
    queue = { ...queue, [word.term]: nextRecallDay(date) };
  } else if (Object.hasOwn(queue, word.term) && queue[word.term] <= date) delete queue[word.term];
  save(recallReviewKey, queue);
  if (read(recallReviewKey, {})[word.term] !== queue[word.term]) throw new Error("Trình duyệt chưa lưu được lịch ôn. Hãy thử lại.");
}

export function dueRecallWords(daily) {
  return daily.personal ? learning.plan?.recallDue ?? [] : guestRecallDue(daily.date).filter(word => fitsLevel(word, daily.level));
}

export function recallPool(words) {
  const themed = words.filter(word => word.inTheme !== false);
  return themed.length ? themed : words;
}

export function quickRecallBatch({ due, words, done, seen, level }) {
  const candidates = [
    ...due,
    ...words.filter(word => word.review && !done.has(word.term)),
    ...words.filter(word => !done.has(word.term)),
    ...words
  ];
  const used = new Set(seen);
  const batch = [];
  for (const word of candidates) {
    if (used.has(word.term) || !fitsLevel(word, level)) continue;
    used.add(word.term);
    batch.push(word);
    if (batch.length === 5) break;
  }
  return batch;
}

export function addRecallRetry(queue, word) {
  queue.splice(Math.min(2, queue.length), 0, { word, retry: true });
}
