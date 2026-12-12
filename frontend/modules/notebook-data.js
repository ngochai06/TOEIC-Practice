import { clozeExercises } from "../data/cloze.js";
import { vocabulary } from "../data/vocabulary.js";
import { changedRecord, read, save } from "./common.js";
import { englishWords, sameEnglishWords } from "./english-answer.js";

export const notebookKey = "notebook";
export const mistakeCategories = {
  articles: "Mạo từ", number: "Danh từ số ít và số nhiều", tense: "Thì động từ", agreement: "Hòa hợp chủ ngữ và động từ",
  prepositions: "Giới từ", "word-form": "Dạng từ", "verb-pattern": "Cấu trúc động từ", collocation: "Kết hợp từ",
  "sentence-structure": "Cấu trúc câu", pronunciation: "Phát âm", fluency: "Độ trôi chảy", "idea-development": "Phát triển ý", vocabulary: "Từ vựng"
};

export function notebookCategory(entry) {
  if (Object.hasOwn(mistakeCategories, entry.category)) return entry.category;
  return writingRules.find(rule => entry.id === "writing:" + rule.title)?.category ?? "";
}

function savedEntries() {
  const entries = read(notebookKey, []);
  return Array.isArray(entries) ? entries : [];
}

function storeEntry(entry) {
  const previous = savedEntries().find(item => item.id === entry.id);
  const now = Date.now();
  const occurrences = previous?.occurrences ?? [];
  entry = { ...entry, updatedAt: now, occurrences: entry.resolved ? occurrences : [...occurrences, now].slice(-64) };
  const list = savedEntries().filter(item => item.id !== entry.id);
  save(notebookKey, [entry, ...list]);
  changedRecord("note", entry.id, entry);
  return savedEntries().some(item => item.id === entry.id && item.resolved === entry.resolved);
}

function vocabularyEntry(type, word, { question, expected = word.term, submitted = "", source, reason = "wrong", explanation = "", lang = "en" }) {
  return { id: type + ":" + word.term, title: word.term, source, question, lang, expected, submitted, reason,
    explanation, example: word.example, meaning: word.meaning, themeId: word.themeId, category: "vocabulary", resolved: false };
}

export function recordWordMistake(type, word, context) {
  storeEntry(vocabularyEntry(type, word, context));
}

export function reviewResult(raw, answer) {
  const content = raw.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, "");
  let data;
  try { data = JSON.parse(content); } catch {
    if (!content.startsWith("{")) return { feedback: raw };
  }
  if (typeof data?.feedback !== "string" || !data.feedback.trim()) throw new Error("Gia sư trả về nhận xét chưa đầy đủ. Hãy thử lại.");
  const p = data.practice;
  const valid = p && ["title", "quote", "correction", "reason", "prompt", "answer"].every(k => typeof p[k] === "string" && p[k].trim() && p[k].length <= 800)
    && answer.includes(p.quote) && p.quote.trim() !== p.correction.trim() && p.prompt.split("____").length === 2 && englishWords(p.answer).length;
  const kinds = ["grammar", "word-choice", "collocation", "style", "advanced"];
  const corrections = (Array.isArray(data.corrections) ? data.corrections : []).filter(item =>
    item && kinds.includes(item.kind) && [item.quote, item.correction, item.reason].every(value =>
      typeof value === "string" && value.trim() && value.length <= 800) &&
    answer.includes(item.quote) && item.quote.trim() !== item.correction.trim()).slice(0, 3);
  const versions = ["minimal", "natural", "model"].every(key => typeof data.versions?.[key] === "string" &&
    data.versions[key].trim() && data.versions[key].length <= 12000) ? Object.fromEntries(
      ["minimal", "natural", "model"].map(key => [key, data.versions[key].trim()])) : null;
  const genuine = !Array.isArray(data.corrections) || corrections.some(item =>
    ["grammar", "word-choice", "collocation"].includes(item.kind) && item.quote === p?.quote && item.correction === p?.correction);
  return { feedback: data.feedback.trim(), practice: valid && genuine ? p : null,
    ...(corrections.length || versions ? { details: { corrections, versions } } : {}) };
}

export function recordReviewPractice(mode, context, p, now = new Date(), evidenceId) {
  const source = mode === "speaking" ? "Speaking" : "Writing";
  const existing = savedEntries().find(e => e.coach && e.source === source && e.question === p.quote && e.expected === p.correction);
  const evidence = existing?.evidence ?? [];
  if (existing && (evidence.includes(evidenceId) || !existing.resolved && !evidenceId)) return existing;
  const due = new Date(now);
  due.setDate(due.getDate() + 2);
  due.setHours(0, 0, 0, 0);
  const entry = { id: existing?.id ?? "coach:" + crypto.randomUUID(), coach: true, source, context, title: p.title,
    question: p.quote, expected: p.correction, explanation: p.reason, lang: "en", resolved: false,
    dueAt: existing && !existing.resolved ? existing.dueAt : due.getTime(), practice: { prompt: p.prompt, answer: p.answer },
    ...((Object.hasOwn(mistakeCategories, p.category) && !["pronunciation", "fluency"].includes(p.category)) ? { category: p.category } :
      existing?.category ? { category: existing.category } : {}),
    ...(evidenceId ? { evidence: [...evidence, evidenceId].slice(-64) } : {}) };
  return storeEntry(entry) ? entry : null;
}

export function pendingPractice(now = Date.now()) {
  return notebookEntries().filter(e => !e.resolved).sort((a, b) =>
    Number((a.dueAt || 0) > now) - Number((b.dueAt || 0) > now) ||
    Number(Boolean(b.coach)) - Number(Boolean(a.coach)) || (a.dueAt || 0) - (b.dueAt || 0));
}

export function notebookEntries() {
  const entries = savedEntries();
  // Earlier versions kept a flag per cloze term, without the learner's answer.
  const flags = read("cloze.mistakes", {});
  const ids = new Set(entries.map(entry => entry.id));
  for (const word of clozeExercises) {
    if (flags[word.term] === true && !ids.has("cloze:" + word.term)) {
      entries.push(vocabularyEntry("cloze", word, { question: word.prompt, expected: word.answer, source: "Điền cụm từ", reason: "saved" }));
    }
  }
  return entries;
}

export function notebookSummary() {
  const list = notebookEntries();
  const pending = list.filter(entry => !entry.resolved);
  return { pending: pending.length, resolved: list.length - pending.length, next: pending[0] ?? null };
}

export function resolveNotebookEntry(entry) {
  if (!storeEntry({ ...entry, resolved: true })) return false;
  if (entry.id.startsWith("cloze:")) {
    const flags = read("cloze.mistakes", {});
    delete flags[entry.title];
    save("cloze.mistakes", flags);
  }
  return true;
}

export function resolveWordMistake(type, term) {
  const entry = notebookEntries().find(item => item.id === type + ":" + term);
  if (entry && !entry.resolved) resolveNotebookEntry(entry);
}

const writingRules = [
  {
    match: /\b(please\s+)confirmation\b/i, replace: "$1confirm", title: "confirm / confirmation",
    category: "word-form",
    explanation: "Sau “please”, dùng động từ “confirm”. “Confirmation” là danh từ.",
    practice: { prompt: "We need written ____ before we book the room.", answer: "confirmation" }
  },
  {
    match: /\b(please\s+)advice\s+me\b/i, replace: "$1advise me", title: "advise / advice",
    category: "word-form",
    explanation: "“Advise” là động từ chỉ hành động đưa ra lời khuyên. “Advice” là danh từ.",
    practice: { prompt: "Thank you for your helpful ____ about the interview.", answer: "advice" }
  },
  {
    match: /\b(look forward to\s+)hear(\s+from you)\b/i, replace: "$1hearing$2", title: "look forward to + V-ing",
    category: "verb-pattern",
    explanation: "Sau “look forward to”, dùng danh từ hoặc động từ thêm -ing.",
    practice: { prompt: "We look forward to ____ your team at the conference. (meet)", answer: "meeting" }
  }
];

export function captureWritingMistakes(text, promptTitle) {
  const sentences = String(text).match(/[^.!?\n]+[.!?]*/g) ?? [];
  for (const rule of writingRules) {
    const sentence = sentences.find(part => rule.match.test(part))?.trim();
    if (!sentence) continue;
    storeEntry({ id: "writing:" + rule.title, title: rule.title, source: "Writing", context: promptTitle,
      question: sentence, lang: "en", expected: sentence.replace(rule.match, rule.replace), submitted: sentence,
      explanation: rule.explanation, practice: rule.practice, category: rule.category, reason: "wrong", resolved: false });
  }
}

export function addWritingCorrection(original, corrected) {
  const rule = writingRules.find(rule => rule.match.test(original) && sameEnglishWords(original.replace(rule.match, rule.replace), corrected));
  const duplicate = savedEntries().find(entry => entry.source === "Writing" && entry.question === original && entry.expected === corrected);
  const title = corrected.length > 72 ? corrected.slice(0, 69).trimEnd() + "…" : corrected;
  const entry = { id: duplicate?.id ?? "note:" + crypto.randomUUID(), title: rule?.title ?? title,
    source: "Writing", question: original, lang: "en", expected: corrected, submitted: original,
    explanation: rule?.explanation, practice: rule?.practice, category: rule?.category, manual: true, reason: "wrong", resolved: false };
  return storeEntry(entry) ? entry : null;
}

function blankPhrase(sentence, phrase) {
  const escape = word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp("\\b" + escape(phrase) + "\\b", "ig");
  if (!pattern.test(sentence)) return null;
  return sentence.replace(pattern, "____");
}

const extraExamples = new Map([
  ["temporarily unavailable", "The booking page is ____ while we update our system."],
  ["scheduled maintenance", "The online store will close for ____ on Sunday evening."],
  ["on behalf of", "I am signing the contract ____ the director."],
  ["until further notice", "The west entrance will remain closed ____."],
  ["confirm availability", "Before I book the hall, could you ____ for June 10?"],
  ["meeting room", "Could you reserve a ____ for our team of six?"],
  ["deadline", "The ____ for submitting your travel expenses is Friday."],
  ["invoice", "Please send an ____ for the replacement parts."],
  ["waiting list", "The course is full, but the receptionist can put you on the ____."],
  ["delivery address", "Please check the ____ before we send your order."],
  ["reschedule a meeting", "I need to ____ because our client will arrive late."],
  ["take minutes", "Could you ____ and send us a written summary afterward?"]
]);

export function notebookPractice(entry) {
  if (entry.practice) return { ...entry.practice, lang: "en", isNew: true };
  if (entry.source === "Writing") return { prompt: entry.question, answer: entry.expected, lang: "en", rewrite: true, isNew: false };
  // Reuse a second attested example in the same workplace theme where possible.
  const phrase = entry.title;
  const prepared = extraExamples.get(phrase);
  if (prepared && prepared !== entry.question) return { prompt: prepared, answer: phrase, lang: "en", hint: entry.meaning, isNew: true };
  const another = vocabulary.find(word => entry.themeId && word.themeId === entry.themeId &&
    word.example !== entry.example && blankPhrase(word.example, phrase));
  if (another) return { prompt: blankPhrase(another.example, phrase), answer: phrase, lang: "en", hint: entry.meaning, isNew: true };
  return { prompt: entry.question, answer: entry.expected, lang: entry.lang, hint: entry.lang === "en" ? entry.meaning : "", isNew: false };
}

export function matchesNotebookAnswer(actual, expected, rewrite = false) {
  if (rewrite) return actual.trim().replace(/\s+/g, " ") === expected.trim().replace(/\s+/g, " ");
  return englishWords(actual).length > 0 && sameEnglishWords(actual, expected);
}
