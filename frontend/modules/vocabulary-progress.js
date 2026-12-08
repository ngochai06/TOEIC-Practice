import { vocabulary } from "../data/vocabulary.js";
import { read, save } from "./common.js";
import { learning } from "./learning-client.js";

function searchable(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
}

export function filterVocabulary(deckId, search, level = "all") {
  const query = searchable(search.trim());
  return vocabulary.filter(item => (deckId === "all" || item.deckId === deckId) &&
    (level === "all" || item.level === level) &&
    (!query || searchable(item.term).includes(query) || searchable(item.meaning).includes(query)));
}

export function learnedTerms() {
  const reviewed = read("cards", {});
  const overrides = read("learned", {});
  return new Set(vocabulary.filter(item => overrides[item.term] ?? (Boolean(reviewed[item.term]) || learning.learned.has(item.term))).map(item => item.term));
}

export function setLearned(term, learned) {
  const overrides = read("learned", {});
  save("learned", { ...overrides, [term]: learned });
}

const reviewDays = [1, 3, 7, 14];

export function scheduleFirstReview(term) {
  const records = read("cards", {});
  if (Object.hasOwn(records, term)) return;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  save("cards", { ...records, [term]: { stage: 0, due: tomorrow.getTime() } });
}

export function saveCardRating(term, remembered, fallback = {}) {
  const records = read("cards", fallback);
  const stage = remembered ? Math.min(reviewDays.length, (records[term]?.stage || 0) + 1) : 0;
  const delay = remembered ? reviewDays[stage - 1] * 86400000 : 600000;
  records[term] = { stage, due: Date.now() + delay };
  save("cards", records);
  setLearned(term, true);
  return records;
}
