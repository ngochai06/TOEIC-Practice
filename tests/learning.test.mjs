import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../backend/database.mjs";
import { createLearningApi } from "../backend/learning-api.mjs";
import { importCatalog, readCatalog } from "../backend/catalog.mjs";
import { assessPlacement } from "../backend/placement.mjs";
import { calendarDay, recommendedTarget, validDay } from "../backend/study-plan.mjs";

const instant = Date.parse("2026-12-08T11:00:00Z");
const password = "sample-password-2026";
const endpoint = (action, method = "GET", data, cookie, origin = "https://practice.test") => new Request(`https://practice.test/api/learning/${action}`, {
  method,
  headers: { ...(data === undefined ? {} : { "Content-Type": "application/json" }), ...(cookie ? { Cookie: cookie } : {}), Origin: origin },
  body: data === undefined ? undefined : JSON.stringify(data)
});

test("returning devices renew their own session; expired and logged-out sessions stay invalid", async t => {
  const db = openDatabase(":memory:");
  t.after(() => db.close());
  let time = instant;
  const api = createLearningApi(db, { now: () => time });
  const data = { email: "returning@example.test", password };
  const cookie = response => response.headers.get("set-cookie").split(";")[0];
  const active = cookie(await api(endpoint("register", "POST", data)));
  const idle = cookie(await api(endpoint("login", "POST", data)));
  const visit = device => api(endpoint("session", "GET", undefined, device));
  const day = 86400000;
  time += 29 * day;
  const renewed = await visit(active);
  assert.equal(cookie(renewed), active);
  assert.match(renewed.headers.get("set-cookie"), /Max-Age=2592000; Secure/);
  time += 2 * day;
  assert.equal((await (await visit(active)).json()).user.email, data.email);
  const expired = await visit(idle);
  assert.equal((await expired.json()).user, null);
  assert.equal(expired.headers.get("set-cookie"), null);
  await api(endpoint("logout", "POST", {}, active));
  assert.equal((await (await visit(active)).json()).user, null);
});

test("catalog imports keep existing entries and validate atomically", () => {
  const db = openDatabase(":memory:");
  try {
    const seed = readCatalog(db);
    assert.ok(seed.words.length >= 680);
    assert.ok(seed.prompts.writing.some(prompt => prompt.kind === "picture"));
    const wrong = structuredClone(seed);
    wrong.words[0].level = "Z9";
    assert.throws(() => importCatalog(db, wrong), /hợp lệ/);
    assert.deepEqual(readCatalog(db), seed);
    const next = structuredClone(seed);
    next.words[0].meaning = "Nghĩa đã cập nhật";
    next.words.push({ ...seed.words[0], term: "another valid term" });
    next.prompts.writing[0].title = "Updated title";
    const updated = importCatalog(db, next);
    assert.equal(updated.words.find(word => word.term === seed.words[0].term).meaning, "Nghĩa đã cập nhật");
    assert.equal(updated.words.length, seed.words.length + 1);
    assert.equal(updated.prompts.writing[0].title, "Updated title");
  } finally { db.close(); }
});

test("registration, placement, exam profile, and daily progress persist across sessions and database reopen", async () => {
  const folder = await mkdtemp(join(tmpdir(), "toeic-learning-"));
  const file = join(folder, "test.sqlite");
  let db = openDatabase(file);
  let time = instant;
  let api = createLearningApi(db, { now: () => time });
  const email = "learner@example.test";
  try {
    assert.equal((await api(endpoint("today"))).status, 401);
    assert.equal((await api(endpoint("register", "POST", { email, password }, null, "https://other.test"))).status, 403);
    const register = await api(endpoint("register", "POST", { email, password }));
    assert.equal(register.status, 201);
    const header = register.headers.get("set-cookie");
    assert.match(header, /HttpOnly; SameSite=Lax.*; Secure/);
    const session = header.split(";")[0];
    assert.notEqual(db.prepare("SELECT password_hash FROM users").get().password_hash, password);
    assert.notEqual(db.prepare("SELECT token_hash FROM sessions").get().token_hash, session.split("=")[1]);
    const placement = await (await api(endpoint("placement", "GET", undefined, session))).json();
    assert.equal(placement.questions.length, 15);
    assert.deepEqual(Object.keys(placement.questions[0]).sort(), ["choices", "id", "question"]);
    assert.equal((await api(endpoint("placement", "POST", { answers: [] }, session))).status, 400);
    assert.equal((await api(endpoint("placement", "POST", { answers: Array(15).fill(0) }, session))).status, 200);
    const profile = await api(endpoint("profile", "PUT", {
      level: "A1", examDate: "2027-02-08", zone: "Asia/Ho_Chi_Minh", focus: "writing", target: null
    }, session));
    assert.equal(profile.status, 200);
    const { plan } = await (await api(endpoint("today", "GET", undefined, session))).json();
    assert.equal(plan.date, "2026-12-08");
    assert.equal(plan.target, 20);
    assert.equal(plan.assignments.length, 20);
    assert.ok(plan.assignments.every(word => word.level === "A1"));
    assert.ok(plan.assignments.every(word => word.themeId === "schedules" && word.inTheme));
    assert.equal(plan.writing.id, "w-schedules-email");
    assert.equal(plan.speaking.id, "s-schedules-quick");
    assert.equal(plan.timeline.length, 3);
    const vocabulary = plan.assignments[0].term;
    const marked = await api(endpoint("today", "PATCH", { term: vocabulary, date: plan.date, done: true }, session));
    assert.equal(marked.status, 200);
    const data = await marked.json();
    assert.ok(data.plan.assignments[0].done);
    assert.ok(data.learned.includes(vocabulary));
    const reviewed = await api(endpoint("today", "PATCH", { term: vocabulary, date: plan.date, remembered: true }, session));
    assert.equal(reviewed.status, 200);
    assert.equal(db.prepare("SELECT stage FROM learned_words WHERE term = ?").get(vocabulary).stage, 1);
    assert.ok(plan.writing.message);
    const missed = plan.assignments.slice(0, 7).map(word => word.term);
    const recall = (term, date, result, token = session) => api(endpoint("today", "PATCH", { term, date, recall: result }, token));
    for (const term of missed) assert.equal((await recall(term, plan.date, "missed")).status, 200);
    assert.equal((await recall("not assigned", plan.date, "missed")).status, 404);
    assert.equal((await recall(vocabulary, plan.date, "skip")).status, 400);
    const retried = await (await recall(vocabulary, plan.date, "remembered")).json();
    assert.deepEqual(retried.plan.recallDue, []);

    // Simulate an older volume and an organizer's prior edit.
    db.exec("ALTER TABLE study_words DROP COLUMN reason");
    db.prepare("DELETE FROM catalog WHERE kind = 'word' AND id = ?").run("profit margin");
    db.prepare("UPDATE catalog SET payload = json_set(payload, '$.title', ?) WHERE kind = 'writing' AND id = 'w1'").run("Local workshop title");
    db.close();
    db = openDatabase(file);
    assert.ok(readCatalog(db).words.some(word => word.term === "profit margin"));
    assert.equal(readCatalog(db).prompts.writing.find(prompt => prompt.id === "w1").title, "Local workshop title");
    api = createLearningApi(db, { now: () => time });
    const login = await api(endpoint("login", "POST", { email, password }));
    assert.equal(login.status, 200);
    const second = login.headers.get("set-cookie").split(";")[0];
    const again = await (await api(endpoint("today", "GET", undefined, second))).json();
    assert.deepEqual(again.plan.assignments, data.plan.assignments);
    const other = await api(endpoint("register", "POST", { email: "other@example.test", password }));
    assert.deepEqual(await (await api(endpoint("today", "GET", undefined, other.headers.get("set-cookie").split(";")[0]))).json(), { plan: null });
    time += 86400000;
    assert.equal((await api(endpoint("today", "PATCH", { term: vocabulary, date: plan.date, done: true }, second))).status, 409);
    const next = await (await api(endpoint("today", "GET", undefined, second))).json();
    assert.equal(next.plan.date, "2026-12-09");
    assert.deepEqual(next.plan.recallDue.map(word => word.term).sort(), [...missed].sort());
    assert.ok(next.plan.recallDue.every(word => word.themeId === "schedules"));
    const resolved = await (await recall(missed[0], next.plan.date, "remembered", second)).json();
    assert.ok(!resolved.plan.recallDue.some(word => word.term === missed[0]));
    const moved = await (await recall(missed[1], next.plan.date, "missed", second)).json();
    assert.ok(!moved.plan.recallDue.some(word => word.term === missed[1]));
    assert.ok(next.plan.assignments.some(word => word.review));
    assert.equal(next.plan.writing.id, "w-meetings-email");
    assert.equal(next.plan.speaking.id, "s-meetings-quick");
    assert.ok(next.plan.assignments.some(word => word.inTheme && word.themeId === "meetings"));
    assert.ok(next.plan.assignments.every(word => word.level === "A1"));
    assert.equal(new Set(next.plan.assignments.map(word => word.term)).size, 20);
    time += 86400000;
    const third = await (await api(endpoint("today", "GET", undefined, second))).json();
    assert.ok(third.plan.recallDue.some(word => word.term === missed[1]));
    assert.ok(!third.plan.recallDue.some(word => word.term === missed[0]));
    await api(endpoint("logout", "POST", {}, second));
    assert.equal((await api(endpoint("today", "GET", undefined, second))).status, 401);
  } finally {
    db.close();
    await rm(file, { force: true });
    await rmdir(folder).catch(() => {});
  }
});

test("placement and calendar handle proficiency and local date boundaries", () => {
  const answers = [0, 1, 2, 2, 0, 1, 1, 0, 2, 1, 0, 2, 1, 0, 2];
  assert.equal(assessPlacement(answers).level, "C1");
  assert.equal(assessPlacement(answers.map((answer, i) => i < 6 ? answer : (answer + 1) % 3)).level, "A2");
  assert.equal(calendarDay(Date.parse("2026-12-08T18:00:00Z"), "Asia/Ho_Chi_Minh"), "2026-12-09");
  assert.equal(validDay("2027-02-29"), false);
  assert.equal(recommendedTarget(62), 20);
});

test("account sync isolates users, accepts retries and preserves a newer draft or tombstone", async t => {
  const db = openDatabase(":memory:");
  t.after(() => db.close());
  const api = createLearningApi(db);
  async function account(email) {
    const res = await api(endpoint("register", "POST", { email, password }));
    return { cookie: res.headers.get("set-cookie").split(";")[0], user: (await res.json()).user };
  }
  const a = await account("sync@example.test");
  const b = await account("other@example.test");
  const route = "records?owner=" + a.user.id;
  const put = async (data, cookie = a.cookie) => (await api(endpoint(route, "PUT", data, cookie))).json();
  const payload = { promptId: "w1", text: "first", id: "draft-one", updatedAt: instant, revision: 1, phase: "writing", remaining: 90 };
  const first = { kind: "draft", key: "w1", base: 0, payload };
  const saved = await put(first);
  assert.ok(saved.revision > 0);
  assert.deepEqual(await put(first), saved);
  const conflict = await put({ ...first, payload: { ...payload, text: "another device" } });
  assert.equal(conflict.conflict, true);
  assert.deepEqual(conflict.payload, payload);
  assert.equal((await api(endpoint(route, "GET", undefined, b.cookie))).status, 409);
  assert.deepEqual((await (await api(endpoint("records?owner=" + b.user.id, "GET", undefined, b.cookie))).json()).records, []);
  const deletion = await put({ ...first, base: saved.revision, payload: null });
  const changes = (await (await api(endpoint(route + "&after=" + saved.revision, "GET", undefined, a.cookie))).json()).records;
  assert.deepEqual(changes, [{ kind: "draft", key: "w1", revision: deletion.revision, payload: null }]);
  assert.equal((await put(first)).conflict, true);
});

test("reset clears only the authorized learner and fences an in-flight upload by an old device", async t => {
  const db = openDatabase(":memory:");
  t.after(() => db.close());
  const api = createLearningApi(db, { now: () => instant });
  const learner = { email: "privacy@example.test", password };
  const other = { email: "separate@example.test", password };
  const sessionCookie = reply => reply.headers.get("set-cookie").split(";")[0];
  const account = await api(endpoint("register", "POST", learner));
  const signedIn = sessionCookie(account);
  const { user } = await account.json();
  const oldDevice = sessionCookie(await api(endpoint("login", "POST", learner)));
  const otherAccount = await api(endpoint("register", "POST", other));
  const otherDevice = sessionCookie(otherAccount);
  const otherUser = (await otherAccount.json()).user;
  const route = id => "records?owner=" + id;
  const attempt = { kind: "attempt", key: "test-attempt", base: 0, payload: {
    id: "test-attempt", text: "Original learner response", mode: "writing", savedAt: instant, prompt: { id: "w1", title: "Email" }
  } };
  for (const [id, cookie] of [[user.id, signedIn], [otherUser.id, otherDevice]]) {
    assert.equal((await api(endpoint(route(id), "PUT", attempt, cookie))).status, 200);
  }
  const exam = { id: "test-exam", testId: "full-writing", finishedAt: instant, results: Array.from({ length: 8 }, () => ({ state: "answered", timedOut: false, text: "not part of the summary" })) };
  assert.equal((await api(endpoint(route(user.id), "PUT", { kind: "exam", key: exam.id, base: 0, payload: { ...exam, results: [] } }, signedIn))).status, 400);
  assert.equal((await api(endpoint(route(user.id), "PUT", { kind: "exam", key: exam.id, base: 0, payload: exam }, signedIn))).status, 200);
  const sync = await (await api(endpoint(route(user.id), "GET", undefined, signedIn))).json();
  assert.equal(sync.records.find(record => record.kind === "exam").payload.results[0].text, undefined);
  assert.equal((await api(endpoint("profile", "PUT", { level: "B1", examDate: "2027-02-01", focus: "both", zone: "UTC", target: 3 }, signedIn))).status, 200);
  assert.equal((await api(endpoint("today", "GET", undefined, signedIn))).status, 200);
  const reset = (candidate, origin) => api(endpoint("data", "DELETE", { password: candidate }, signedIn, origin));
  assert.equal((await reset(password, "https://elsewhere.test")).status, 403);
  assert.equal((await reset("wrong-example-password")).status, 403);
  assert.equal(db.prepare("SELECT count(*) AS count FROM learning_records WHERE user_id = ?").get(user.id).count, 2);

  let stream;
  const pending = api(new Request(`https://practice.test/api/learning/${route(user.id)}`, {
    method: "PUT", duplex: "half", headers: { "Content-Type": "application/json", Cookie: oldDevice },
    body: new ReadableStream({ start(controller) { stream = controller; } })
  }));
  const cleared = await reset(password);
  assert.equal(cleared.status, 200);
  const renewed = sessionCookie(cleared);
  const cleanProfile = await cleared.json();
  assert.deepEqual(cleanProfile, { user: { ...user, generation: 1 }, profile: null, placement: null });
  stream.enqueue(new TextEncoder().encode(JSON.stringify(attempt)));
  stream.close();
  assert.equal((await pending).status, 401);
  assert.equal((await api(endpoint(route(user.id), "PUT", attempt, renewed))).status, 409);

  const fresh = endpoint(route(user.id), "GET", undefined, renewed);
  fresh.headers.set("X-TOEIC-Learning-Generation", "1");
  assert.deepEqual(await (await api(fresh)).json(), { records: [] });
  assert.equal(db.prepare("SELECT count(*) AS count FROM study_words WHERE user_id = ?").get(user.id).count, 0);
  assert.equal((await (await api(endpoint(route(otherUser.id), "GET", undefined, otherDevice))).json()).records.length, 1);
  assert.equal((await api(endpoint("login", "POST", learner))).status, 200);
});

test("draft sync accepts the latest revision of the same editor while retaining cross-device conflicts", async t => {
  const db = openDatabase(":memory:");
  t.after(() => db.close());
  const api = createLearningApi(db);
  const res = await api(endpoint("register", "POST", { email: "reloading@example.test", password }));
  const cookie = res.headers.get("set-cookie").split(";")[0];
  const { user } = await res.json();
  const route = "records?owner=" + user.id;
  const draft = { promptId: "w1", title: "An email", id: "shared-draft", phase: "writing",
    editorId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa", remaining: 120, updatedAt: instant, text: "", revision: 1 };
  const put = async (payload, base = 0) => (await api(endpoint(route, "PUT", { kind: "draft", key: "w1", base, payload }, cookie))).json();
  const blank = await put(draft);
  const next = { ...draft, text: "Body paragraph", sections: ["", "Body paragraph", "", "", ""], revision: 7 };
  const accepted = await put(next);
  assert.ok(accepted.revision > blank.revision);
  assert.equal(accepted.conflict, undefined);
  const superseded = await put(draft, accepted.revision);
  assert.equal(superseded.superseded, true);
  assert.deepEqual(superseded.payload, next);
  const simultaneous = await put({ ...next, text: "A competing edit" }, accepted.revision);
  assert.equal(simultaneous.conflict, true);
  assert.equal(simultaneous.superseded, false);
  const foreign = await put({ ...draft, editorId: "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb", revision: 9 });
  assert.equal(foreign.conflict, true);
  assert.equal(foreign.superseded, undefined);
  assert.deepEqual(foreign.payload.sections, next.sections);
});
