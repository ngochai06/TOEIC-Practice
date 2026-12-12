import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { handleApi } from "../backend/api.mjs";
import { openDatabase } from "../backend/database.mjs";
import { profileFor, saveProfile } from "../backend/study-plan.mjs";
import { withFullTestTiming } from "../frontend/data/full-tests.js";
import { miniTests } from "../frontend/data/mini-tests.js";
import { vocabulary } from "../frontend/data/vocabulary.js";
import { vocabularyUsage } from "../frontend/data/vocabulary-usage.js";
import { reviewResult } from "../frontend/modules/notebook-data.js";
import { recommendTask } from "../frontend/modules/session-budget.js";
import { savedToday } from "../frontend/modules/today-session.js";
import { weeklyReview } from "../frontend/modules/weekly-review.js";
import { readAttempts, setAttemptUser } from "../frontend/storage.js";
import { learning, refreshPlan, updateDailyWord } from "../frontend/modules/learning-client.js";

test("history accepts a newer IndexedDB and retries a blocked open without clearing the new connection", async t => {
  const openRequests = [];
  const stub = { open(...args) { const request = {}; openRequests.push({ args, request }); return request; } };
  const original = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: stub });
  t.after(() => {
    setAttemptUser(null);
    if (original) Object.defineProperty(globalThis, "indexedDB", original);
    else delete globalThis.indexedDB;
  });
  setAttemptUser("storage-test");
  const first = readAttempts();
  assert.deepEqual(openRequests[0].args, ["toeic-practice-room-storage-test"]);
  const blocked = openRequests[0].request;
  blocked.onblocked();
  await assert.rejects(first, { name: "InvalidStateError" });

  const getAll = () => {
    const query = { result: [{ id: "new", savedAt: 10 }, { id: "old", savedAt: 1 }] };
    queueMicrotask(() => query.onsuccess());
    return query;
  };
  const next = readAttempts();
  const db = { version: 4, close() {}, transaction: () => ({ objectStore: () => ({ getAll }) }) };
  openRequests[1].request.result = db;
  openRequests[1].request.onsuccess();
  let closed = false;
  blocked.result = { close() { closed = true; } };
  blocked.onsuccess();
  assert.deepEqual((await next).map(item => item.id), ["new", "old"]);
  assert.equal(closed, true);
  await readAttempts();
  assert.equal(openRequests.length, 2);
});

test("the daily recommendation respects skill focus, practice evidence and timezones", () => {
  const now = Date.parse("2026-12-11T17:30:00Z");
  const zone = "Asia/Ho_Chi_Minh";
  const daily = { date: "2026-12-12", lesson: {}, email: { id: "w1" }, speaking: { id: "s1" } };
  const e = { mode: "writing", prompt: { id: "w1" }, savedAt: now };
  assert.equal(savedToday([{ ...e, conflictCopy: true }], { mode: "writing", prompt: e.prompt }, daily.date, zone), false);
  assert.equal(savedToday([e], { mode: "writing", prompt: e.prompt }, daily.date, zone), true);
  assert.equal(recommendTask(daily, { attempts: [e], zone, now }).task.mode, "speaking");
  const note = { context: "Working from home", source: "Speaking", occurrences: [now - 1, now] };
  assert.match(recommendTask(daily, { notes: [note], zone, now }).reason, /lỗi lặp lại/);
  const exam = { testId: "full-speaking", finishedAt: now - 1, results: [{ state: "unrecorded" }] };
  exam.results[10] = { state: "blank" };
  assert.match(recommendTask(daily, { exams: [exam], zone, now }).reason, /bỏ trống dạng câu này/);
  assert.equal(recommendTask({ ...daily, focus: "writing" }, { notes: [note], zone, now }).task.mode, "writing");
  assert.equal(weeklyReview([{ mode: "writing", savedAt: now }], [], now).writing, 1);
});

test("slow plan reads cannot overwrite completed vocabulary updates", async t => {
  const fetch = globalThis.fetch;
  const state = { ...learning };
  t.after(() => { globalThis.fetch = fetch; Object.assign(learning, state); });
  const slow = Promise.withResolvers();
  const started = Promise.withResolvers();
  globalThis.fetch = async (_, { method }) => {
    if (method === "PATCH") return Response.json({ plan: { assignments: [{ term: "box", done: true }] } });
    started.resolve();
    return slow.promise;
  };
  const stale = refreshPlan();
  await started.promise;
  await updateDailyWord({ term: "box", done: true });
  slow.resolve(Response.json({ plan: { assignments: [{ term: "box", done: false }] } }));
  await stale;
  assert.equal(learning.plan.assignments[0].done, true);
});

test("the learner-goal migration preserves a legacy SQLite profile and older updates", async () => {
  const folder = await mkdtemp(join(tmpdir(), "toeic-profile-migration-"));
  const path = join(folder, "legacy.sqlite");
  const legacy = new DatabaseSync(path);
  legacy.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, password_hash TEXT NOT NULL);
    CREATE TABLE profiles (user_id TEXT PRIMARY KEY REFERENCES users(id), level TEXT NOT NULL, exam_date TEXT NOT NULL,
      start_date TEXT NOT NULL, zone TEXT NOT NULL, target INTEGER, focus TEXT NOT NULL);
    INSERT INTO users VALUES ('legacy', 'test@example.test', '', '');
    INSERT INTO profiles VALUES ('legacy', 'B1', '2027-01-01', '2026-12-01', 'UTC', 10, 'both');`);
  legacy.close();
  try {
    const db = openDatabase(path);
    try {
      const previous = profileFor(db, "legacy");
      assert.equal(previous.startDate, "2026-12-01");
      assert.equal(previous.speakingTarget, null);
      const goals = { speakingTarget: 120, writingTarget: 160, dailyMinutes: 15 };
      saveProfile(db, "legacy", { ...previous, ...goals }, "2026-12-12");
      const { speakingTarget, writingTarget, dailyMinutes, ...fields } = previous;
      const updated = saveProfile(db, "legacy", { ...fields, level: "B2" }, "2026-12-12");
      assert.deepEqual([updated.speakingTarget, updated.writingTarget, updated.dailyMinutes], [120, 160, 15]);
    } finally { db.close(); }
    const reopened = openDatabase(path);
    try { assert.equal(profileFor(reopened, "legacy").level, "B2"); }
    finally { reopened.close(); }
  } finally { await rm(folder, { recursive: true, force: true }); }
});

test("full test timers apply to existing SQLite content and read the Q8 schedule separately", () => {
  const [speaking, writing] = miniTests.filter(set => set.full).map(withFullTestTiming);
  assert.deepEqual(speaking.questions.map(q => [q.prepare, q.respond]), [
    [45,45], [45,45], [45,30], [45,30], [3,15], [3,15], [3,30], [3,15], [3,15], [3,30], [45,60]
  ]);
  assert.equal(speaking.questions[7].read, 45);
  assert.equal(speaking.questions[9].repeat, 2);
  assert.deepEqual(writing.questions.map(q => q.respond), [480,480,480,480,480,600,600,1800]);
});

test("authored vocabulary notes retain the existing catalog terms and include collocations", () => {
  assert.equal(vocabularyUsage.size, 24);
  for (const [term, [role, definition, collocations, caution]] of vocabularyUsage) {
    assert.ok(vocabulary.some(word => word.term === term), term);
    assert.ok(role && definition && caution);
    assert.ok(collocations.length >= 2 && collocations.every(Boolean));
  }
});

const fixtures = [
  { outcome: "weak", answer: "Please confirmation the date.", corrections: [{ kind: "grammar", quote: "Please confirmation", correction: "Please confirm", reason: "Cần động từ." }], expected: ["grammar"] },
  { outcome: "average", answer: "Please check the date.", corrections: [{ kind: "style", quote: "Please check", correction: "Could you verify", reason: "Cách diễn đạt khác." }], expected: ["style"] },
  { outcome: "strong", answer: "Could you confirm whether Friday works for your team?", corrections: [], expected: [] },
  { outcome: "incomplete", answer: "Dear Ms. Patel,", corrections: [{ kind: "grammar", quote: "invented quote", correction: "Thank you", reason: "Không có trong bài." }], expected: [] },
  { outcome: "off-topic", answer: "Paris is a beautiful city.", corrections: [{ kind: "unrecognized", quote: "Paris", correction: "Toronto", reason: "Không hợp lệ." }], expected: [] }
];

test("feedback fixtures ground correction evidence and never queue optional style as a mistake", () => {
  for (const { outcome, answer, corrections, expected } of fixtures) {
    const phrase = corrections[0];
    const practice = phrase && { ...phrase, title: "Cách dùng từ", prompt: "Please ____ the date.", answer: "check" };
    const actual = reviewResult(JSON.stringify({ feedback: outcome, corrections, practice, versions: null }), answer);
    assert.deepEqual(actual.details?.corrections.map(item => item.kind) ?? [], expected);
    assert.equal(Boolean(actual.practice), outcome === "weak");
  }
});

test("structured provider responses reject invalid JSON and AI limits apply before provider calls", async () => {
  const request = () => new Request("https://practice.test/api/review", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ task: "Reply to an email", answer: "I can attend.", mode: "writing", withPractice: true }) });
  const env = { GROQ_API_KEY: "test-only", AI_REQUESTS_PER_MINUTE: "2" };
  const response = content => Response.json({ choices: [{ message: { content } }] });
  const invalid = await handleApi(request(), env, async () => response("not JSON"), "fixture-review");
  assert.equal(invalid.status, 502);
  const valid = await handleApi(request(), env, async (_, init) => {
    const sent = JSON.parse(init.body);
    assert.equal(sent.response_format.type, "json_object");
    assert.match(sent.messages[0].content, /writing-v2/);
    return response(JSON.stringify({ feedback: "Includes availability.", practice: null, corrections: [], versions: null }));
  }, "fixture-review");
  assert.equal(valid.status, 200);
  const limited = await handleApi(request(), env, async () => assert.fail("unexpected upstream request"), "fixture-review");
  assert.equal(limited.status, 429);
});

test("guest and account AI limits leave room for unrelated signed-in learners", async () => {
  const env = { GROQ_API_KEY: "test-only", AI_REQUESTS_PER_MINUTE: "100", AI_REQUESTS_PER_ACCOUNT: "1", AI_GUEST_REQUESTS_PER_MINUTE: "1" };
  const request = subject => new Request("https://practice.test/api/hint", { method: "POST", headers: {
    "Content-Type": "application/json", "X-Account-Id": subject ?? "claimed"
  }, body: JSON.stringify({ task: "Write a sentence" }) });
  const provider = async () => Response.json({ choices: [{ message: { content: "Use a subject and verb." } }] });
  const hint = accountId => handleApi(request(), env, provider, accountId);
  assert.equal((await hint()).status, 200);
  assert.equal((await hint()).status, 429);
  assert.equal((await hint("learner-one")).status, 200);
  const limited = await hint("learner-one");
  assert.equal(limited.status, 429);
  assert.match(limited.headers.get("Retry-After"), /^(?:[1-9]|[1-5]\d|60)$/);
  assert.equal((await hint("learner-two")).status, 200);
});
