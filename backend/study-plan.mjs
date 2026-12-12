import { dailySession } from "../frontend/data/guided-lessons.js";
import { levels } from "../frontend/data/levels.js";
import { vocabularyForPrompt } from "../frontend/data/prompt-vocabulary.js";
import { selectDailyVocabulary } from "../frontend/data/vocabulary-recommendations.js";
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
  return db.prepare(`SELECT level, exam_date AS examDate, start_date AS startDate, zone, target, focus,
    speaking_target AS speakingTarget, writing_target AS writingTarget, daily_minutes AS dailyMinutes
    FROM profiles WHERE user_id = ?`).get(id) ?? null;
}

export function saveProfile(db, id, profile, date) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const previous = profileFor(db, id);
    db.prepare(`INSERT INTO profiles (user_id, level, exam_date, start_date, zone, target, focus, speaking_target, writing_target, daily_minutes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET level=excluded.level, exam_date=excluded.exam_date,
      zone=excluded.zone, target=excluded.target, focus=excluded.focus, speaking_target=excluded.speaking_target,
      writing_target=excluded.writing_target, daily_minutes=excluded.daily_minutes`)
      .run(id, profile.level, profile.examDate, date, profile.zone, profile.target, profile.focus,
        profile.speakingTarget === undefined ? previous?.speakingTarget ?? null : profile.speakingTarget,
        profile.writingTarget === undefined ? previous?.writingTarget ?? null : profile.writingTarget,
        profile.dailyMinutes === undefined ? previous?.dailyMinutes ?? null : profile.dailyMinutes);
    const saved = profileFor(db, id);
    const changed = previous && ["level", "examDate", "zone", "target", "focus"].some(field => previous[field] !== saved[field]);
    if (changed && db.prepare("SELECT 1 FROM study_days WHERE user_id = ? AND day = ?").get(id, date)) {
      const catalog = readCatalog(db);
      generateAssignments(db, id, saved, date, scheduleFor(saved, date), catalog, catalogWords(catalog));
    }
    db.exec("COMMIT");
    return saved;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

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

function reviewSchedule(db, id) {
  const learned = db.prepare("SELECT term, stage, next_review AS dueOn FROM learned_words WHERE user_id = ?").all(id);
  const reviews = new Map(learned.map(row => [row.term, row]));
  for (const row of db.prepare("SELECT term, due_on AS missedOn FROM recall_reviews WHERE user_id = ?").all(id)) {
    reviews.set(row.term, { ...reviews.get(row.term), ...row });
  }
  return reviews;
}

function scheduleFor(profile, day) {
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
  return { remaining, phase, target: limit, timeline };
}

function catalogWords(catalog) {
  const themesByDeck = new Map(catalog.decks.map(deck => [deck.id, deck.themeId ?? themeForDeck(deck.id)]));
  return new Map(catalog.words.map(word => [word.term, { ...word, themeId: word.themeId ?? themesByDeck.get(word.deckId) }]));
}

// The caller holds a write transaction for both the plan and its word list.
function generateAssignments(db, id, profile, day, { phase, target }, catalog, words) {
  const completed = db.prepare("SELECT term, position FROM study_words WHERE user_id = ? AND day = ? AND done = 1 ORDER BY position").all(id, day);
  const completedTerms = new Set(completed.map(row => row.term));
  const rank = levels.indexOf(profile.level);
  const eligible = [...words.values()].filter(word => levels.indexOf(word.level) <= rank);
  const current = chooseTheme(catalog, eligible, profile, day, phase);
  const modes = profile.focus === "both" ? ["writing", "speaking"] : [profile.focus];
  const lessonTerms = modes.flatMap(mode => {
    const prompt = catalog.prompts[mode].find(item => item.id === current[mode]);
    return vocabularyForPrompt(prompt, { profile, words: eligible }).map(word => word.term);
  });
  const selected = selectDailyVocabulary(eligible.filter(word => !completedTerms.has(word.term)), {
    level: profile.level, themeId: current.themeId, target: Math.max(0, target - completed.length),
    phase, day, lessonTerms, reviews: reviewSchedule(db, id)
  });
  db.prepare(`INSERT INTO study_days (user_id, day, theme, writing, speaking) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, day) DO UPDATE SET theme=excluded.theme, writing=excluded.writing, speaking=excluded.speaking`)
    .run(id, day, current.theme, current.writing, current.speaking);
  db.prepare("DELETE FROM study_words WHERE user_id = ? AND day = ? AND done = 0").run(id, day);
  const position = (completed.at(-1)?.position ?? -1) + 1;
  const insert = db.prepare("INSERT INTO study_words (user_id, day, term, position, review, reason) VALUES (?, ?, ?, ?, ?, ?)");
  selected.forEach((word, index) => insert.run(id, day, word.term, position + index, Number(word.review), word.reason));
  return current;
}

export function todayPlan(db, id, profile, timestamp) {
  const day = calendarDay(timestamp, profile.zone);
  const schedule = scheduleFor(profile, day);
  const catalog = readCatalog(db);
  const words = catalogWords(catalog);
  const key = db.prepare("SELECT theme, writing, speaking FROM study_days WHERE user_id = ? AND day = ?");
  let current = key.get(id, day);
  if (!current) {
    db.exec("BEGIN IMMEDIATE");
    try {
      current = key.get(id, day);
      if (!current) {
        current = generateAssignments(db, id, profile, day, schedule, catalog, words);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  const email = catalog.prompts.writing.find(prompt => prompt.id === current.writing);
  const themeId = email?.themeId;
  const assignments = db.prepare("SELECT term, review, reason, done FROM study_words WHERE user_id = ? AND day = ? ORDER BY position").all(id, day)
    .map(row => {
      const word = words.get(row.term);
      return { ...word, inTheme: !themeId || word.themeId === themeId, review: Boolean(row.review),
        reason: row.reason ?? (row.review ? "review" : "new"), done: Boolean(row.done) };
    });
  const recallDue = db.prepare("SELECT term FROM recall_reviews WHERE user_id = ? AND due_on <= ? ORDER BY due_on, term")
    .all(id, day).map(row => words.get(row.term)).filter(word => word && levels.indexOf(word.level) <= levels.indexOf(profile.level));
  return { date: day, ...schedule, level: profile.level, theme: current.theme, focus: profile.focus, assignments, recallDue,
    writing: { ...email, kind: email?.kind ?? "email" }, speaking: catalog.prompts.speaking.find(prompt => prompt.id === current.speaking) };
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
      if (remembered) db.prepare("DELETE FROM recall_reviews WHERE user_id = ? AND term = ? AND due_on <= ?").run(id, term, day);
    }
    // An earlier completion can sit outside the new level or above today's reduced target.
    if (done === false && row.done) {
      const profile = profileFor(db, id);
      const schedule = scheduleFor(profile, day);
      const count = db.prepare("SELECT COUNT(*) AS n FROM study_words WHERE user_id = ? AND day = ?").get(id, day).n;
      const level = db.prepare("SELECT json_extract(payload, '$.level') AS level FROM catalog WHERE kind = 'word' AND id = ?").get(term)?.level;
      if (count > schedule.target || levels.indexOf(level) > levels.indexOf(profile.level)) {
        const catalog = readCatalog(db);
        generateAssignments(db, id, profile, day, schedule, catalog, catalogWords(catalog));
      }
    }
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function updateRecall(db, id, day, term, recall) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const queued = db.prepare("SELECT due_on FROM recall_reviews WHERE user_id = ? AND term = ?").get(id, term);
    const assigned = db.prepare("SELECT 1 FROM study_words WHERE user_id = ? AND day = ? AND term = ?").get(id, day, term);
    if (!assigned && !(queued && queued.due_on <= day)) { db.exec("COMMIT"); return false; }
    if (recall === "missed") {
      db.prepare(`INSERT INTO recall_reviews (user_id, term, due_on) VALUES (?, ?, ?)
        ON CONFLICT(user_id, term) DO UPDATE SET due_on=excluded.due_on`).run(id, term, addDays(day, 1));
    } else if (queued && queued.due_on <= day) {
      db.prepare("DELETE FROM recall_reviews WHERE user_id = ? AND term = ?").run(id, term);
    }
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
