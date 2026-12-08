import { dailySession } from "../frontend/data/guided-lessons.js";
import { levels } from "../frontend/data/levels.js";
import { themeForDeck } from "../frontend/data/workplace-decks.js";
import { readCatalog } from "./catalog.mjs";

const dayMs = 86400000;
const reviewDays = [1, 3, 7, 14];

export function calendarDay(timestamp, zone) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(timestamp);
  const get = type => parts.find(part => part.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function validDay(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const timestamp = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === day;
}

const daysBetween = (start, end) => Math.round((Date.parse(end) - Date.parse(start)) / dayMs);
const addDays = (day, days) => new Date(Date.parse(day) + days * dayMs).toISOString().slice(0, 10);
export const recommendedTarget = days => days <= 30 ? 24 : days <= 75 ? 20 : 14;

export function profileFor(db, id) {
  return db.prepare(`SELECT level, exam_date AS examDate, start_date AS startDate, zone, target, focus
    FROM profiles WHERE user_id = ?`).get(id) ?? null;
}

export function saveProfile(db, id, profile, date) {
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`INSERT INTO profiles (user_id, level, exam_date, start_date, zone, target, focus) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET level=excluded.level, exam_date=excluded.exam_date,
      zone=excluded.zone, target=excluded.target, focus=excluded.focus`)
      .run(id, profile.level, profile.examDate, date, profile.zone, profile.target, profile.focus);
    db.prepare(`DELETE FROM study_days WHERE user_id = ? AND day = ? AND NOT EXISTS (
      SELECT 1 FROM study_words WHERE user_id = ? AND day = ? AND done = 1)`).run(id, date, id, date);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return profileFor(db, id);
}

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

function chooseTheme(catalog, eligible, profile, day, phase) {
  const byMode = catalog.prompts;
  const themes = catalog.decks.filter(deck => deck.themeId && eligible.some(word => word.themeId === deck.themeId) &&
    byMode.writing.some(prompt => prompt.themeId === deck.themeId && prompt.kind === "email") &&
    byMode.speaking.some(prompt => prompt.themeId === deck.themeId && prompt.kind === "quick"));
  const offset = Math.max(0, daysBetween(profile.startDate, day));
  const theme = themes[offset % themes.length];
  if (!theme) {
    const fallback = dailySession(new Date(day + "T12:00:00")).lesson;
    return { theme: fallback.label, writing: fallback.email.promptId, speaking: fallback.speaking.promptId };
  }
  const opinion = levels.indexOf(profile.level) >= 2 && (phase === "Luyện đề và soát lỗi" || offset % 2 === 1);
  const writing = byMode.writing.find(prompt => prompt.themeId === theme.themeId && prompt.kind === "email");
  const speaking = byMode.speaking.find(prompt => prompt.themeId === theme.themeId && prompt.kind === (opinion ? "opinion" : "quick")) ??
    byMode.speaking.find(prompt => prompt.themeId === theme.themeId && prompt.kind === "quick");
  return { theme: theme.label, themeId: theme.themeId, writing: writing.id, speaking: speaking.id };
}

function priorityWords(available, themeId, known, day, target) {
  const related = new Set(neighbors[themeId] ?? []);
  const isDue = word => (known.get(word.term)?.next_review ?? "9999-99-99") <= day;
  const rank = (a, b) => levels.indexOf(b.level) - levels.indexOf(a.level);
  const dueOrder = (a, b) => known.get(a.term).next_review.localeCompare(known.get(b.term).next_review) || rank(a, b);
  const primary = available.filter(word => word.themeId === themeId);
  const duePrimary = primary.filter(isDue).sort(dueOrder);
  const reviewCap = Math.floor(target / 4);
  const outsideReview = available.filter(word => word.themeId !== themeId && isDue(word)).sort(dueOrder).slice(0, reviewCap);
  const reserve = new Set(outsideReview.map(word => word.term));
  const coreSize = target - outsideReview.length;
  const core = [
    ...duePrimary.slice(0, reviewCap),
    ...primary.filter(word => !known.has(word.term)).sort(rank),
    ...duePrimary.slice(reviewCap),
    ...primary.filter(word => known.has(word.term) && !isDue(word)).sort(rank)
  ].slice(0, coreSize);
  const used = new Set(core.map(word => word.term));
  const rest = available.filter(word => !used.has(word.term) && !reserve.has(word.term)).sort((a, b) =>
    Number(related.has(b.themeId)) - Number(related.has(a.themeId)) ||
    Number(known.has(a.term)) - Number(known.has(b.term)) || rank(a, b));
  return [...core, ...rest.slice(0, coreSize - core.length), ...outsideReview];
}

export function todayPlan(db, id, profile, timestamp) {
  const day = calendarDay(timestamp, profile.zone);
  const remaining = Math.max(0, daysBetween(day, profile.examDate));
  const totalDays = Math.max(1, daysBetween(profile.startDate, profile.examDate));
  const progress = 1 - remaining / totalDays;
  const phase = totalDays < 4 || progress >= .78 ? "Luyện đề và soát lỗi" : progress < .4 ? "Xây nền" : "Vận dụng";
  const periods = totalDays < 4 ? [{ label: phase, from: 0, until: totalDays }] : [
    { label: "Xây nền", from: 0, until: Math.ceil(totalDays * .4) },
    { label: "Vận dụng", from: Math.ceil(totalDays * .4), until: Math.ceil(totalDays * .78) },
    { label: "Luyện đề và soát lỗi", from: Math.ceil(totalDays * .78), until: totalDays }
  ];
  const timeline = periods.filter(step => step.from < step.until).map(step => ({ label: step.label, from: addDays(profile.startDate, step.from), to: addDays(profile.startDate, step.until - 1) }));
  const limit = profile.target ?? recommendedTarget(totalDays);
  const catalog = readCatalog(db);
  const themesByDeck = new Map(catalog.decks.map(deck => [deck.id, deck.themeId ?? themeForDeck(deck.id)]));
  const words = new Map(catalog.words.map(word => [word.term, { ...word, themeId: word.themeId ?? themesByDeck.get(word.deckId) }]));
  const key = db.prepare("SELECT theme, writing, speaking FROM study_days WHERE user_id = ? AND day = ?");
  let current = key.get(id, day);
  if (!current) {
    db.exec("BEGIN IMMEDIATE");
    try {
      current = key.get(id, day);
      if (!current) {
        const rank = levels.indexOf(profile.level);
        const eligible = [...words.values()].filter(word => levels.indexOf(word.level) <= rank);
        const nearby = eligible.filter(word => levels.indexOf(word.level) >= rank - 1);
        const available = nearby.length >= limit ? nearby : eligible;
        current = chooseTheme(catalog, available, profile, day, phase);
        const known = new Map(db.prepare("SELECT term, next_review FROM learned_words WHERE user_id = ?").all(id).map(row => [row.term, row]));
        const selected = priorityWords(available, current.themeId, known, day, limit);
        db.prepare("INSERT INTO study_days (user_id, day, theme, writing, speaking) VALUES (?, ?, ?, ?, ?)")
          .run(id, day, current.theme, current.writing, current.speaking);
        const insert = db.prepare("INSERT INTO study_words (user_id, day, term, position, review) VALUES (?, ?, ?, ?, ?)");
        selected.forEach((word, position) => insert.run(id, day, word.term, position, Number(known.has(word.term))));
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  const themeId = catalog.prompts.writing.find(prompt => prompt.id === current.writing)?.themeId;
  const assignments = db.prepare("SELECT term, review, done FROM study_words WHERE user_id = ? AND day = ? ORDER BY position").all(id, day)
    .map(row => {
      const word = words.get(row.term);
      return { ...word, inTheme: !themeId || word.themeId === themeId, review: Boolean(row.review), done: Boolean(row.done) };
    });
  const summarize = (mode, code) => {
    const { id, title, kind } = catalog.prompts[mode].find(prompt => prompt.id === code);
    return { id, title, kind: kind ?? (mode === "writing" ? "email" : "opinion") };
  };
  return { date: day, remaining, phase, target: limit, timeline, theme: current.theme, focus: profile.focus, assignments,
    writing: summarize("writing", current.writing), speaking: summarize("speaking", current.speaking) };
}

export function updateWord(db, id, day, term, { done, remembered }) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare("SELECT done FROM study_words WHERE user_id = ? AND day = ? AND term = ?").get(id, day, term);
    if (!row) { db.exec("COMMIT"); return false; }
    if (typeof done === "boolean") {
      db.prepare("UPDATE study_words SET done = ? WHERE user_id = ? AND day = ? AND term = ?").run(Number(done), id, day, term);
      if (done) db.prepare("INSERT OR IGNORE INTO learned_words (user_id, term, stage, next_review) VALUES (?, ?, 0, ?)")
        .run(id, term, addDays(day, 1));
    }
    if (typeof remembered === "boolean") {
      const existing = db.prepare("SELECT stage FROM learned_words WHERE user_id = ? AND term = ?").get(id, term);
      const stage = remembered ? Math.min((existing?.stage ?? 0) + 1, reviewDays.length) : 0;
      db.prepare(`INSERT INTO learned_words (user_id, term, stage, next_review) VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id, term) DO UPDATE SET stage=excluded.stage, next_review=excluded.next_review`)
        .run(id, term, stage, addDays(day, stage ? reviewDays[stage - 1] : 0));
    }
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
