import { levels } from "../frontend/data/levels.js";
import { groups, subjectDecks, vocabulary } from "../frontend/data/vocabulary.js";
import { practiceFormats, promptKind, prompts } from "../frontend/prompts.js";
import { miniTests } from "../frontend/data/mini-tests.js";

const seed = {
  decks: [...groups.map(({ id, label }) => ({ id, label, kind: "task" })),
    ...subjectDecks.map(({ id, label, themeId }) => ({ id, label, themeId, kind: "subject" }))],
  words: vocabulary,
  prompts,
  miniTests
};

function batches(catalog) {
  return {
    deck: catalog.decks,
    word: catalog.words,
    speaking: catalog.prompts.speaking,
    writing: catalog.prompts.writing,
    mini: catalog.miniTests
  };
}

const identifier = value => typeof value === "string" && /^[a-z0-9-]{1,64}$/.test(value);
const text = (value, max = 2000) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
const seconds = value => Number.isInteger(value) && value > 0 && value <= 3600;

function validate(catalog) {
  const entries = batches(catalog);
  for (const [kind, rows] of Object.entries(entries)) {
    if (!Array.isArray(rows) || rows.length > 10000 || new Set(rows.map(row => row?.[kind === "word" ? "term" : "id"])).size !== rows.length) {
      throw new Error(`Danh sách ${kind} không hợp lệ hoặc có khóa trùng.`);
    }
  }
  if (entries.deck.some(row => !identifier(row.id) || !text(row.label, 120) || !["task", "subject"].includes(row.kind) ||
      (row.themeId != null && !identifier(row.themeId)))) throw new Error("Bộ từ không hợp lệ.");
  const deckIds = new Set(entries.deck.map(row => row.id));
  if (entries.word.some(row => !text(row.term, 160) || row.term.trim() !== row.term || !deckIds.has(row.deckId) || !levels.includes(row.level) ||
      !text(row.ipa, 240) || !text(row.meaning, 1000) || !text(row.example) || (row.exampleVi != null && !text(row.exampleVi)) ||
      (row.themeId != null && !identifier(row.themeId)) || (row.referenceLevel != null && !levels.includes(row.referenceLevel)))) {
    throw new Error("Mỗi từ cần từ khóa, bộ từ, cấp độ, IPA, nghĩa và ví dụ hợp lệ.");
  }
  const terms = new Set(entries.word.map(row => row.term));
  for (const mode of ["speaking", "writing"]) {
    if (entries[mode].some(row => !identifier(row.id) || !text(row.title, 160) || !text(row.instruction) ||
      !Object.hasOwn(practiceFormats[mode], promptKind(mode, row)) ||
      (row.themeId != null && !identifier(row.themeId)) || (row.level != null && !levels.includes(row.level)) ||
      (promptKind(mode, row) === "email" ? !text(row.sender) || !text(row.subject) || !text(row.message) :
        promptKind(mode, row) === "picture" ? !/^\.\/assets\/[a-z0-9-]+\.jpg$/.test(row.photo?.src) || !text(row.photo?.alt) : !text(row.question)) ||
      (row.terms != null && (!Array.isArray(row.terms) || row.terms.some(term => !terms.has(term)))))) {
      throw new Error(`Một đề ${mode} thiếu nội dung, dạng bài hoặc từ gợi ý hợp lệ.`);
    }
  }
  if (entries.mini.some(row => !identifier(row.id) || !text(row.label, 160) || !["speaking", "writing"].includes(row.mode) ||
    !Array.isArray(row.questions) || !row.questions.length || row.questions.length > 30 || row.questions.some(question =>
      !text(question?.title) || !text(question.instruction) || !text(question.sample, 12000) || !seconds(question.respond) ||
      (question.prepare != null && !seconds(question.prepare)) || !Array.isArray(question.checks) || !question.checks.every(check => text(check)) ||
      (question.photo != null && (!/^\.\/assets\/[a-z0-9-]+\.jpg$/.test(question.photo.src) || !text(question.photo.alt)))))) {
    throw new Error("Đề mini hoặc thời lượng không hợp lệ.");
  }
  const speakingMini = entries.mini.find(row => row.id === "speaking");
  if (!speakingMini?.questions[1]?.photo || !speakingMini.questions[3]?.question) throw new Error("Đề Speaking A cần giữ bài mô tả ảnh và bài tra lịch cho phần hướng dẫn.");
}

export function readCatalog(db) {
  const data = { decks: [], words: [], prompts: { speaking: [], writing: [] }, miniTests: [] };
  const target = { deck: data.decks, word: data.words, speaking: data.prompts.speaking, writing: data.prompts.writing, mini: data.miniTests };
  for (const { kind, payload } of db.prepare("SELECT kind, payload FROM catalog ORDER BY position, id").all()) target[kind].push(JSON.parse(payload));
  return data;
}

export function seedCatalog(db) {
  const insert = db.prepare("INSERT OR IGNORE INTO catalog (kind, id, position, payload) VALUES (?, ?, ?, ?)");
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const [kind, rows] of Object.entries(batches(seed))) rows.forEach((row, position) =>
      insert.run(kind, kind === "word" ? row.term : row.id, position, JSON.stringify(row)));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function importCatalog(db, incoming) {
  const upsert = db.prepare(`INSERT INTO catalog (kind, id, position, payload) VALUES (?, ?, ?, ?)
    ON CONFLICT(kind, id) DO UPDATE SET position = excluded.position, payload = excluded.payload`);
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = batches(readCatalog(db));
    const update = batches(incoming);
    for (const [kind, rows] of Object.entries(update)) {
      if (!Array.isArray(rows)) throw new Error(`Thiếu danh sách ${kind}.`);
      const key = kind === "word" ? "term" : "id";
      if (new Set(rows.map(row => row?.[key])).size !== rows.length) throw new Error(`Danh sách ${kind} có khóa trùng.`);
      const merged = new Map(existing[kind].map(row => [row[key], row]));
      for (const row of rows) merged.set(row[key], row);
      [...merged.values()].forEach((row, position) => upsert.run(kind, row[key], position, JSON.stringify(row)));
    }
    const result = readCatalog(db);
    validate(result);
    const labels = new Map(result.decks.map(deck => [deck.id, deck.label]));
    result.words.forEach((row, position) => {
      row.deckLabel = labels.get(row.deckId);
      upsert.run("word", row.term, position, JSON.stringify(row));
    });
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
