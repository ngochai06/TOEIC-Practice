import { vocabulary } from "./vocabulary.js";
import { prompts } from "../prompts.js";
import { levels } from "./levels.js";

const termsByPrompt = {
  s1: ["strike a balance", "make the most of", "in the long run"],
  s2: ["on-the-job training", "relevant experience", "a practical alternative"],
  s3: ["during peak hours", "within walking distance", "claim reimbursement"],
  s4: ["delegate tasks", "touch base", "meet a deadline"],
  w1: ["confirm availability", "prior registration", "provide further details"],
  w2: ["make a reservation", "make arrangements", "confirm availability"],
  w3: ["propose a new time", "please let me know", "apologize for the inconvenience"],
  w4: ["relevant experience", "event coordinator", "hand out"]
};

// The original practice sets predate theme IDs on prompts.
const originalThemes = {
  s1: "workplace-policy", s2: "training", s3: "business-travel", s4: "projects",
  s5: "schedules", s6: "facilities", s7: "training", s8: "correspondence",
  s9: "technology", s10: "training", s11: "meetings", s12: "service",
  s13: "schedules", s14: "recruitment", s15: "schedules", s16: "training",
  s17: "facilities", s18: "training", s19: "business-travel", s20: "shipping",
  w1: "training", w2: "facilities", w3: "schedules", w4: "events",
  w5: "service", w6: "projects", w7: "billing", w8: "meetings",
  w9: "business-travel", w10: "orders", w11: "schedules", w12: "billing",
  w13: "meetings", w14: "workplace-policy", w15: "service", w16: "training",
  w17: "correspondence", w18: "recruitment", w19: "business-travel", w20: "projects"
};

const englishWords = text => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function themeForPrompt(prompt) {
  return prompt?.themeId ?? originalThemes[prompt?.id];
}

export function vocabularyForPrompt(idOrPrompt, { profile, plan, words = vocabulary, entries } = {}) {
  const prompt = typeof idOrPrompt === "string" ? Object.values(prompts).flat().find(item => item.id === idOrPrompt) : idOrPrompt;
  const pool = new Map(words.map(word => [word.term, word]));
  const authored = entries ?? (prompt?.terms ?? termsByPrompt[prompt?.id] ?? []).map(term => pool.get(term)).filter(Boolean);
  const ceiling = levels.indexOf(profile?.level);
  if (ceiling < 0) return authored;

  const notes = new Map(authored.map(word => [word.term, word]));
  const assigned = new Set(plan?.assignments?.map(word => word.term));
  const theme = themeForPrompt(prompt);
  const passage = " " + englishWords([prompt?.title, prompt?.subject, prompt?.message, prompt?.text, prompt?.question, prompt?.sample].filter(Boolean).join(" ")) + " ";
  const candidates = [];
  for (const word of words) {
    const rank = levels.indexOf(word.level);
    if (rank < 0 || rank > ceiling) continue;
    const note = notes.get(word.term);
    const inPassage = passage.includes(" " + englishWords(word.term) + " ");
    const inTheme = Boolean(theme && theme === word.themeId);
    if (!note && !inTheme && !inPassage) continue;
    const scheduled = assigned.has(word.term);
    const relevance = scheduled && (note || inPassage) ? 0 : note ? 1 : inPassage ? 2 : scheduled ? 3 : 4;
    const priority = relevance + (ceiling - rank > 1 ? 3 : 0);
    candidates.push({ word: note ? { ...note, ...word } : word, priority, inTheme, rank });
  }
  return candidates.sort((a, b) => a.priority - b.priority || Number(b.inTheme) - Number(a.inTheme) || b.rank - a.rank)
    .slice(0, 3).map(item => item.word);
}
