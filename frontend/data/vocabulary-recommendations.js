import { levels } from "./levels.js";

const neighbors = {
  schedules: ["meetings", "events", "training"], meetings: ["projects", "correspondence", "schedules"],
  correspondence: ["meetings", "service", "projects"], recruitment: ["training", "workplace-policy"],
  training: ["recruitment", "technology", "events"], service: ["orders", "shipping", "billing"],
  orders: ["shipping", "service", "sales"], shipping: ["orders", "service", "billing"],
  billing: ["sales", "orders", "shipping"], "business-travel": ["schedules", "facilities", "billing"],
  events: ["catering", "facilities", "training"], facilities: ["events", "technology", "schedules"],
  projects: ["meetings", "training", "technology"], technology: ["projects", "training", "facilities"],
  sales: ["orders", "billing", "service"], "workplace-policy": ["recruitment", "training", "schedules"],
  catering: ["events", "business-travel", "service"]
};

const reviewShare = { "Xây nền": 1 / 3, "Vận dụng": 1 / 2, "Luyện đề và soát lỗi": 3 / 4, "Tăng tốc": 3 / 4 };

export function selectDailyVocabulary(words, { level, themeId, deckId, target, phase, day, lessonTerms = [], reviews = new Map() }) {
  const ceiling = levels.indexOf(level);
  const related = new Set(neighbors[themeId] ?? []);
  const practice = new Set(lessonTerms);
  const fresh = [];
  const due = [];
  for (const word of words) {
    const rank = levels.indexOf(word.level);
    if (ceiling >= 0 && (rank < 0 || rank > ceiling)) continue;
    const review = reviews.get(word.term);
    const missed = review?.missedOn && review.missedOn <= day;
    const scheduled = review?.dueOn && review.dueOn <= day;
    if (review && !missed && !scheduled) continue;
    const inDeck = Boolean(deckId && word.deckId === deckId);
    const inTheme = inDeck || Boolean(themeId && word.themeId === themeId);
    const distance = ceiling < 0 ? 0 : ceiling - rank;
    const candidate = {
      word, inTheme, inDeck, distance, topicRank: inTheme ? 0 : related.has(word.themeId) ? 1 : 2,
      practices: practice.has(word.term), reason: missed ? "missed" : scheduled ? "due" : "new",
      dueOn: missed ? review.missedOn : review?.dueOn, stage: review?.stage ?? 0
    };
    (review ? due : fresh).push(candidate);
  }

  // Review older and previously missed items even if the learner has since moved up a level.
  due.sort((a, b) => Number(b.reason === "missed") - Number(a.reason === "missed") ||
    a.dueOn.localeCompare(b.dueOn) || a.stage - b.stage || a.topicRank - b.topicRank);
  fresh.sort((a, b) => Number(a.distance > 1) - Number(b.distance > 1) ||
    a.topicRank - b.topicRank || Number(b.practices) - Number(a.practices) ||
    a.distance - b.distance || Number(b.inDeck) - Number(a.inDeck));

  const reviewSlots = Math.min(due.length, Math.ceil(target * (reviewShare[phase] ?? 1 / 2)));
  return [...due.slice(0, reviewSlots), ...fresh.slice(0, target - reviewSlots), ...due.slice(reviewSlots)]
    .slice(0, target)
    .map(({ word, inTheme, reason }) => ({ ...word, inTheme, reason, review: reason !== "new" }));
}
