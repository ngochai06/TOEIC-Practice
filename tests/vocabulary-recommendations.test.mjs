import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../backend/database.mjs";
import { saveProfile, todayPlan, updateRecall, updateWord } from "../backend/study-plan.mjs";
import { selectDailyVocabulary } from "../frontend/data/vocabulary-recommendations.js";
import { vocabularyForPrompt } from "../frontend/data/prompt-vocabulary.js";
import { vocabulary } from "../frontend/data/vocabulary.js";
import { dailyVocabulary } from "../frontend/modules/daily-vocabulary.js";
import { save } from "../frontend/modules/common.js";

const day = "2026-12-08";

test("guest vocabulary follows the weekly lesson, time budget and level, and stays stable while studying", t => {
  const store = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    setItem: (key, value) => store.set(key, value), getItem: key => store.get(key) ?? null
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
  const date = new Date(2026, 11, 8, 12);
  const roadmap = { start: day, weeks: 1, level: "A1", focus: "writing" };
  assert.equal(dailyVocabulary(date).words.length, 6);
  for (const [minutes, count] of [[15, 3], [30, 6], [45, 10]]) {
    save("roadmap", { ...roadmap, minutes });
    const daily = dailyVocabulary(date);
    assert.equal(daily.words.length, count);
    assert.equal(daily.vocabTime, minutes / 3);
    assert.ok(daily.words.every(word => word.level === "A1"));
    const relevant = vocabularyForPrompt(daily.email, { profile: roadmap });
    assert.ok(relevant.every(word => daily.words.some(item => item.term === word.term)));
  }
  const before = dailyVocabulary(date).words;
  save("learned", { [before[0].term]: true });
  assert.deepEqual(dailyVocabulary(date).words, before);
  save("recall-reviews", { [before[0].term]: "2026-12-09" });
  const tomorrow = dailyVocabulary(new Date(2026, 11, 9, 12));
  assert.equal(tomorrow.words[0].term, before[0].term);
  assert.equal(tomorrow.words[0].reason, "missed");
  assert.notEqual(tomorrow.lesson.label, dailyVocabulary(date).lesson.label);
  const afterSchedule = dailyVocabulary(new Date(2026, 11, 20, 12));
  assert.equal(afterSchedule.vocabTime, undefined);
  assert.ok(afterSchedule.words.length && afterSchedule.words.every(word => word.level === "A1"));
});

test("changing a profile replans today's unfinished words while preserving completed work and review history", () => {
  const db = openDatabase(":memory:");
  try {
    const id = "profile-update";
    db.prepare("INSERT INTO users (id, email, salt, password_hash) VALUES (?, ?, ?, ?)").run(id, "update@example.test", "", "");
    const initial = { level: "C1", focus: "writing", examDate: "2027-01-20", zone: "Asia/Ho_Chi_Minh", target: 5 };
    const time = Date.parse("2026-12-07T18:00:00Z");
    const get = profile => todayPlan(db, id, profile, time);
    const save = profile => saveProfile(db, id, profile, day);
    const old = get(save(initial));
    const [first, second, missed] = old.assignments.filter(word => word.level !== "A1");
    for (const word of [first, second]) updateWord(db, id, day, word.term, { done: true, remembered: true });
    updateRecall(db, id, day, missed.term, "missed");
    const before = get(save(initial));
    assert.deepEqual(before.assignments.map(word => word.term), old.assignments.map(word => word.term));
    const settings = { ...initial, level: "A1", focus: "speaking", target: 4, examDate: day };
    const changed = get(save(settings));
    assert.equal(changed.level, "A1");
    assert.equal(changed.phase, "Luyện đề và soát lỗi");
    assert.equal(changed.focus, "speaking");
    assert.equal(changed.assignments.length, 4);
    assert.deepEqual(changed.assignments.filter(word => word.done).map(word => word.term), [first.term, second.term]);
    assert.ok(changed.assignments.filter(word => !word.done).every(word => word.level === "A1"));
    assert.deepEqual(get(save(settings)).assignments, changed.assignments);
    const smaller = get(save({ ...settings, target: 1 }));
    assert.equal(smaller.target, 1);
    assert.deepEqual(smaller.assignments, changed.assignments.filter(word => word.done));
    assert.ok(updateWord(db, id, day, first.term, { done: false }));
    const reduced = get(save({ ...settings, target: 1 }));
    assert.deepEqual(reduced.assignments.map(word => word.term), [second.term]);
    assert.ok(updateWord(db, id, day, second.term, { done: false }));
    const pending = get(save({ ...settings, target: 1 })).assignments;
    assert.equal(pending.length, 1);
    assert.equal(pending[0].level, "A1");
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM learned_words WHERE user_id = ? AND stage = 1").get(id).count, 2);
    assert.equal(db.prepare("SELECT due_on FROM recall_reviews WHERE user_id = ? AND term = ?").get(id, missed.term).due_on, "2026-12-09");
  } finally { db.close(); }
});

test("daily recommendations balance scheduled reviews and relevant new words across exam phases", () => {
  const card = (term, level = "B1", themeId = "meetings") => ({ term, level, themeId });
  const words = [
    card("missed", "A1", "service"), card("future"), card("too advanced", "C1"),
    ...Array.from({ length: 6 }, (_, n) => card("review " + n)),
    ...Array.from({ length: 6 }, (_, n) => card("new " + n)),
    card("lower", "A2"), card("neighbor", "B2", "projects")
  ];
  const reviews = new Map([
    ["missed", { missedOn: day }], ["future", { dueOn: "2027-01-01" }],
    ...Array.from({ length: 6 }, (_, n) => ["review " + n, { dueOn: day, stage: n }])
  ]);
  const context = { level: "B2", themeId: "meetings", target: 6, day, reviews, lessonTerms: ["new 5"] };
  for (const [phase, count] of [["Xây nền", 2], ["Vận dụng", 3], ["Luyện đề và soát lỗi", 5]]) {
    const list = selectDailyVocabulary(words, { ...context, phase });
    assert.equal(list.length, 6);
    assert.equal(list.filter(word => word.review).length, count);
    assert.equal(list[0].reason, "missed");
    assert.equal(list[0].inTheme, false);
    assert.equal(list[1].term, "review 0");
    assert.equal(list[count].term, "new 5");
    assert.ok(list.every(word => !["future", "too advanced", "lower"].includes(word.term)));
    assert.equal(new Set(list.map(word => word.term)).size, 6);
  }
  assert.equal(selectDailyVocabulary(words, { ...context, target: 1 })[0].term, "missed");
  assert.deepEqual(selectDailyVocabulary([card("future")], context), []);
});

test("prompt notes use the active catalog, learner's level and only schedule items related to the task", () => {
  const beginner = { level: "A1" };
  const tuesday = vocabulary.find(word => word.term === "Tuesday");
  const oldNotes = [{ ...tuesday, usage: "Nói rõ ngày hẹn." }];
  const changed = [{ ...tuesday, meaning: "nghĩa trong kho hiện tại" }];
  const alternate = { ...tuesday, term: "Friday" };
  const unrelated = { ...tuesday, term: "fork", themeId: "catering" };
  const plan = { assignments: [unrelated, alternate] };
  const words = [...changed, alternate, unrelated, { ...tuesday, term: "scheduling conflict", level: "B2" }];
  const prompt = { id: "custom", themeId: "schedules", title: "Tuesday or Friday", terms: ["scheduling conflict"] };
  const suggestions = vocabularyForPrompt(prompt, { profile: beginner, plan, words, entries: oldNotes });
  assert.deepEqual(suggestions.map(word => word.term), ["Friday", "Tuesday"]);
  assert.equal(suggestions[1].meaning, changed[0].meaning);
  assert.equal(suggestions[1].usage, oldNotes[0].usage);
  assert.deepEqual(vocabularyForPrompt(prompt, { entries: oldNotes }), oldNotes);
  assert.ok(vocabularyForPrompt("w-schedules-email", { profile: beginner }).every(word => word.level === "A1"));
});

test("a successful scheduled review resolves its due recall while keeping future retries and daily reasons", () => {
  const db = openDatabase(":memory:");
  try {
    const id = "learner";
    db.prepare("INSERT INTO users (id, email, salt, password_hash) VALUES (?, ?, ?, ?)").run(id, "sample@example.test", "", "");
    const profile = saveProfile(db, id, { level: "A1", examDate: "2027-01-20", zone: "UTC", focus: "both", target: 4 }, day);
    const at = date => Date.parse(date + "T12:00:00Z");
    const [a, b] = todayPlan(db, id, profile, at(day)).assignments;
    updateRecall(db, id, day, a.term, "missed");
    updateRecall(db, id, day, b.term, "missed");
    const tomorrow = "2026-12-09";
    const next = todayPlan(db, id, profile, at(tomorrow));
    assert.deepEqual(next.assignments.slice(0, 2).map(word => word.reason), ["missed", "missed"]);
    const [first, second] = next.assignments;
    updateRecall(db, id, tomorrow, second.term, "missed");
    for (const word of [first, second]) updateWord(db, id, tomorrow, word.term, { done: true, remembered: true });
    const remaining = db.prepare("SELECT term, due_on FROM recall_reviews WHERE user_id = ?").all(id);
    assert.deepEqual(remaining.map(row => [row.term, row.due_on]), [[second.term, "2026-12-10"]]);
    const refreshed = todayPlan(db, id, profile, at(tomorrow));
    assert.deepEqual(refreshed.recallDue, []);
    assert.ok(refreshed.assignments.slice(0, 2).every(word => word.done && word.reason === "missed"));
  } finally { db.close(); }
});
