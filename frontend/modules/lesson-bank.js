import { practiceFormats, promptKind, prompts } from "../prompts.js";
import { themeForPrompt } from "../data/prompt-vocabulary.js";
import { workplaceDecks } from "../data/workplace-decks.js";
import { read, save, storageKey } from "./common.js";
import { englishWords } from "./english-answer.js";

const themes = new Map(workplaceDecks.map(deck => [deck.themeId, deck.label]));
const labels = { email: "Email", essay: "Essay", quick: "Speaking · Trả lời nhanh", opinion: "Speaking · Nêu ý kiến" };
const prefix = "typing-bank.";

export function lessonPrompts() {
  return ["writing", "speaking"].flatMap(mode => prompts[mode].flatMap(prompt => {
    const kind = promptKind(mode, prompt);
    if (!Object.hasOwn(labels, kind)) return [];
    const task = [prompt.subject && "From: " + prompt.sender, prompt.subject && "Subject: " + prompt.subject,
      prompt.message, prompt.question, prompt.instruction].filter(Boolean).join("\n\n");
    return [{ id: "ai-" + mode + "-" + prompt.id, mode, kind, prompt, task,
      label: labels[kind], theme: themes.get(themeForPrompt(prompt)) || "Chủ đề khác" }];
  }));
}

const normalize = text => " " + englishWords(text).join(" ") + " ";
const contains = (text, part) => normalize(text).includes(normalize(part));

export function buildLesson(entry, raw, count) {
  let data;
  try { data = JSON.parse(raw.trim().replace(/^`{3}(?:json)?\s*|\s*`{3}$/gi, "")); } catch { /* Invalid response. */ }
  const error = new Error("Bài mẫu chưa đủ từ khớp với đáp án. Hãy thử tạo lại.");
  if (typeof data?.sample !== "string" || data.sample.length > 6000 || !Array.isArray(data.rows) ||
      ![6, 9, 12].includes(count) || englishWords(data.sample).length < 15) throw error;
  const sample = data.sample.trim();
  const seen = new Set();
  const items = [], phrases = [];
  for (const row of data.rows.slice(0, 24)) {
    if (!Array.isArray(row) || row.length !== 6 || !row.every(s => typeof s === "string" && s.trim() && s.length <= 300)) continue;
    const [word, meaning, phrase, gloss, sentence, translation] = row.map(s => s.trim().replace(/\s+/g, " "));
    const key = normalize(word);
    if (seen.has(key) || englishWords(word).length !== 1 || englishWords(phrase).length < 2 ||
        !contains(sample, phrase) || !contains(phrase, word) || !contains(sentence, phrase) ||
        [word, phrase, sentence].some(s => /[^\x20-\x7E‘’“”–—…]/.test(s))) continue;
    seen.add(key);
    const middle = { en: phrase, vi: gloss, kind: "Cụm từ" };
    items.push({ en: word, vi: meaning, kind: "Từ trọng tâm" }, middle,
      { en: sentence, vi: translation, kind: "Câu vận dụng" });
    phrases.push(middle);
    if (phrases.length === count) break;
  }
  if (phrases.length < Math.ceil(count * 0.66)) throw error;
  const { id, mode, kind, label, prompt, task, theme } = entry;
  return { id, mode, kind, label, theme, title: prompt.title, task, prompt: { ...prompt, sample },
    icon: mode === "speaking" ? "mic" : kind === "essay" ? "pen" : "mail",
    seconds: practiceFormats[mode][kind].respond, items, phrases, createdAt: Date.now() };
}

export function storedLesson(id) {
  if (!id?.startsWith("ai-")) return null;
  const lesson = read(prefix + id, null);
  return lesson?.id === id && lesson.items?.length && lesson.prompt?.sample ? lesson : null;
}

export function storeLesson(lesson) {
  save(prefix + lesson.id, lesson);
  if (storedLesson(lesson.id)?.createdAt !== lesson.createdAt) throw new Error("Chưa lưu được bài. Hãy kiểm tra dung lượng trình duyệt.");
}

export function savedLessons() {
  const key = storageKey(prefix);
  try {
    return Object.keys(localStorage).filter(k => k.startsWith(key)).map(k => storedLesson(k.slice(key.length)))
      .filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
  } catch { return []; }
}
