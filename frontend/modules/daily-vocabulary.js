import { dailySession } from "../data/guided-lessons.js";
import { fitsLevel } from "../data/levels.js";
import { themeForPrompt, vocabularyForPrompt } from "../data/prompt-vocabulary.js";
import { vocabulary } from "../data/vocabulary.js";
import { selectDailyVocabulary } from "../data/vocabulary-recommendations.js";
import { prompts } from "../prompts.js";
import { read, save } from "./common.js";
import { recallReviewKey } from "./daily-recall.js";
import { learning } from "./learning-client.js";
import { localDate, sessions } from "./roadmap.js";
import { learnedTerms } from "./vocabulary-progress.js";

const minutesPerVocabularyItem = 1.5;
export const dailyVocabularyKey = "daily-vocabulary";

export function completedDailyTerms(daily) {
  if (daily.personal) {
    const assignments = daily.words.concat(daily.earlier ?? []);
    return new Set(assignments.filter(word => word.done).map(word => word.term));
  }
  const entry = read(dailyVocabularyKey, null);
  if (entry?.date !== daily.date || !Array.isArray(entry.terms)) return new Set();
  return new Set(daily.words.filter(word => entry.terms.includes(word.term)).map(word => word.term));
}

function localReviews() {
  const reviews = new Map([...learnedTerms()].map(term => [term, {}]));
  for (const [term, record] of Object.entries(read("cards", {}))) {
    if (Number.isFinite(record?.due)) reviews.set(term, { dueOn: localDate(new Date(record.due)), stage: record.stage });
  }
  for (const [term, missedOn] of Object.entries(read(recallReviewKey, {}))) {
    reviews.set(term, { ...reviews.get(term), missedOn });
  }
  return reviews;
}

// Freeze today's selection so checking off a word or rating a card never replaces it mid-session.
function localAssignments(options, key) {
  const saved = read("daily-selection", null);
  if (saved?.key === key && Array.isArray(saved.items)) {
    const byTerm = new Map(vocabulary.map(word => [word.term, word]));
    return saved.items.filter(item => byTerm.has(item.term) && fitsLevel(byTerm.get(item.term), options.level))
      .map(item => ({ ...byTerm.get(item.term), ...item }));
  }
  const words = selectDailyVocabulary(vocabulary, { ...options, reviews: localReviews() });
  save("daily-selection", { key, items: words.map(({ term, reason, review, inTheme }) => ({ term, reason, review, inTheme })) });
  return words;
}

export function dailyVocabulary(date = new Date()) {
  if (learning.profile) {
    const { plan, profile } = learning;
    const level = plan?.level ?? profile.level;
    const assignments = plan?.assignments ?? [];
    return {
      personal: true, date: plan?.date, level, target: plan?.target,
      lesson: { id: "personal", label: plan ? `${plan.theme} · ${plan.phase}` : "Chưa tải được kế hoạch" },
      words: assignments.filter(word => fitsLevel(word, level)),
      earlier: assignments.filter(word => word.done && !fitsLevel(word, level)),
      email: plan?.writing, speaking: plan?.speaking, focus: plan?.focus ?? profile.focus
    };
  }
  const daily = dailySession(date);
  const roadmap = read("roadmap", null);
  const session = roadmap && sessions(roadmap).find(item => item.date === daily.date);
  const level = roadmap?.level || learning.placement;
  if (!session && !level) return daily;

  const email = session?.writingPrompt ?? prompts.writing.find(prompt => prompt.id === daily.lesson.email.promptId);
  const speaking = session?.speakingPrompt ?? prompts.speaking.find(prompt => prompt.id === daily.lesson.speaking.promptId);
  const themeId = session?.themeId ?? themeForPrompt(email);
  const target = session ? Math.max(1, Math.floor(session.vocabTime / minutesPerVocabularyItem)) : daily.words.length;
  const scheduledPrompt = session?.mode === "writing" ? email : speaking;
  const options = { level, themeId, deckId: session?.deckId, target, day: daily.date, phase: session?.phase ?? "Xây nền",
    lessonTerms: session ? vocabularyForPrompt(scheduledPrompt, { profile: { level } }).map(word => word.term) : daily.words.map(word => word.term) };
  const key = JSON.stringify([daily.date, level, session?.deckId, session?.mode, options.phase, target, email?.id, speaking?.id]);
  return { ...daily, level, target, vocabTime: session?.vocabTime, minutes: session ? roadmap.minutes : null, focus: session?.mode, email, speaking,
    lesson: { ...daily.lesson, label: session ? `${session.theme} · ${session.phase}` : daily.lesson.label },
    words: localAssignments(options, key) };
}

export function suggestedVocabulary(prompt, entries) {
  const daily = dailyVocabulary();
  return vocabularyForPrompt(prompt, {
    profile: daily.level ? { level: daily.level } : null,
    plan: learning.plan ?? { assignments: daily.words },
    entries
  });
}
