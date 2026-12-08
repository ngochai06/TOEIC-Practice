import assert from "node:assert/strict";
import test from "node:test";
import { handleApi } from "../backend/api.mjs";
import { contrastsFor } from "../frontend/data/daily-contrasts.js";
import { dailySituation } from "../frontend/data/daily-roleplay.js";
import { dailySession, guidedLessons } from "../frontend/data/guided-lessons.js";
import { inboxRequirements } from "../frontend/data/inbox-requirements.js";
import { themedWriting } from "../frontend/data/themed-prompts.js";
import { vocabulary } from "../frontend/data/vocabulary.js";
import { contrastQuestions } from "../frontend/modules/daily-contrasts.js";
import { inboxDraft, inboxVocabulary } from "../frontend/modules/daily-inbox.js";
import { addRecallRetry, guestRecallDue, nextRecallDay, quickRecallBatch, recallPool, recordRecall } from "../frontend/modules/daily-recall.js";
import { learnedTerms, saveCardRating } from "../frontend/modules/vocabulary-progress.js";

test("daily recall uses topical words, repeats a miss after two cards and schedules calendar boundaries", () => {
  const words = [{ term: "agenda", inTheme: true }, { term: "invoice", inTheme: false }];
  assert.deepEqual(recallPool(words), [words[0]]);
  assert.deepEqual(recallPool([words[1]]), [words[1]]);
  const queue = ["second", "third", "fourth"].map(term => ({ word: { term }, retry: false }));
  addRecallRetry(queue, words[0]);
  assert.deepEqual(queue.map(item => item.word.term), ["second", "third", "agenda", "fourth"]);
  assert.equal(queue[2].retry, true);
  assert.equal(nextRecallDay("2026-12-31"), "2027-01-01");
});

test("quick recall prioritizes eligible due and scheduled words, then rotates through unfinished words", () => {
  const word = (term, level = "A2") => ({ term, level });
  const due = [word("merger", "B2"), word("invoice"), word("request")];
  const words = [word("desk", "A1"), word("meeting"), word("invoice"), { ...word("agenda"), review: true },
    word("message"), word("order"), word("stamp")];
  const options = { due, words, done: new Set(["desk"]), seen: new Set(), level: "A2" };
  const first = quickRecallBatch(options).map(item => item.term);
  assert.deepEqual(first, ["invoice", "request", "agenda", "meeting", "message"]);
  first.forEach(term => options.seen.add(term));
  const second = quickRecallBatch(options).map(item => item.term);
  assert.deepEqual(second, ["order", "stamp", "desk"]);
  second.forEach(term => options.seen.add(term));
  assert.deepEqual(quickRecallBatch(options), []);
});

test("quick recall works with short guest lists, due words only and empty plans", () => {
  const guest = dailySession(new Date(2026, 11, 7, 12));
  const [finished, next] = guest.words;
  const options = { due: [], words: [finished, next], done: new Set([finished.term]), seen: new Set() };
  assert.deepEqual(quickRecallBatch(options), [next, finished]);
  assert.deepEqual(quickRecallBatch({ ...options, words: [], due: [finished] }), [finished]);
  assert.deepEqual(quickRecallBatch({ ...options, words: [] }), []);
});

test("guest answers persist recalled words and missed words on their separate review schedules", async () => {
  const storage = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)
  } });
  try {
    const daily = dailySession();
    const [correct, missed] = daily.words;
    const now = Date.now();
    const cards = saveCardRating(correct.term, true);
    assert.ok(learnedTerms().has(correct.term));
    assert.equal(cards[correct.term].stage, 1);
    assert.ok(cards[correct.term].due >= now + 86400000);
    await recordRecall(daily, missed, "missed");
    assert.ok(!learnedTerms().has(missed.term));
    assert.deepEqual(guestRecallDue(daily.date), []);
    assert.deepEqual(guestRecallDue(nextRecallDay(daily.date)).map(word => word.term), [missed.term]);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
});

test("office inbox has distinct requirements per theme and clearly identifies blank replies", () => {
  const emails = themedWriting.filter(prompt => prompt.kind === "email");
  assert.equal(emails.length, 17);
  assert.ok(emails.every(email => new Set(inboxRequirements(email)).size === 3));
  assert.ok(guidedLessons.every(lesson => inboxRequirements({ id: lesson.email.promptId }).length === 3));
  const requirements = inboxRequirements(emails[0]);
  const draft = inboxDraft(requirements, ["Tuesday at 3 p.m. works for me.", "  ", "Which room should I go to?"]);
  assert.deepEqual(draft.items.map(item => item.filled), [true, false, true]);
  assert.match(draft.response, /Hello,\n\nTuesday.*\n\nWhich room.*\n\nBest regards,/);
  assert.deepEqual(inboxRequirements({ ...emails[0], instruction: "A new exercise." }), ["A new exercise."]);
  const selected = inboxVocabulary([
    { term: "topic", inTheme: true }, { term: "invoice", inTheme: false }, { term: "time slot", inTheme: true }
  ], emails[0]);
  assert.deepEqual(selected.map(item => item.term), ["time slot", "topic"]);
});

test("role play and contextual contrasts cover each guest and workplace topic", () => {
  const words = new Set(vocabulary.map(word => word.term));
  const themes = themedWriting.filter(prompt => prompt.kind === "email");
  for (const email of themes) {
    const daily = {
      email, lesson: { id: "personal" },
      words: vocabulary.filter(word => word.themeId === email.themeId).map(word => ({ ...word, inTheme: true }))
    };
    assert.ok(dailySituation(daily).question.endsWith("?"), email.themeId);
    assert.ok(contrastsFor(email.themeId).flatMap(row => row.slice(0, 2)).every(term => words.has(term)));
    const questions = contrastQuestions(daily);
    assert.equal(questions.length, 6);
    assert.ok(questions.every(item => item.word.themeId === email.themeId && item.word.term !== item.other.term));
    const easy = daily.words.filter(word => word.level === "A1").slice(0, 1);
    if (easy.length) assert.equal(contrastQuestions({ ...daily, words: easy })[0].word.term, easy[0].term);
  }
  for (let index = 0; index < guidedLessons.length; index++) {
    const daily = dailySession(new Date(2026, 11, 7 + index, 12));
    assert.ok(dailySituation(daily).followUp.endsWith("?"));
    assert.equal(contrastQuestions(daily).length, 6);
  }
});

test("role play keeps follow-up context and only queues any grounded daily vocabulary errors", async () => {
  const url = "https://practice.test/api/roleplay";
  const env = { GROQ_API_KEY: "test-only" };
  const question = "When can you send the report?";
  const answer = "I can apply a job today.";
  const body = { scenario: "Office call", terms: ["apply for a job", "invoice"], turns: [{ question, answer }] };
  const request = value => new Request(url, { method: "POST", body: JSON.stringify(value), headers: { "Content-Type": "application/json" } });
  const valid = { term: "apply for a job", quote: "apply a job", correction: "apply for a job", reason: "Thiếu for trước a job." };
  const send = async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.response_format.type, "json_object");
    assert.deepEqual(JSON.parse(payload.messages[1].content).turns[0], { question, answer });
    return Response.json({ choices: [{ message: { content: JSON.stringify({
      strength: "Câu trả lời có mốc thời gian.", improvement: "Hãy trả lời về báo cáo.", modelAnswer: "I can send it by five.",
      followUp: "What time will it be ready?", mistakes: [
        valid, valid, { ...valid, term: "unknown" }, { ...valid, quote: "invented phrase" }, { ...valid, term: "invoice" }
      ]
    }) } }] });
  };
  const first = await handleApi(request(body), env, send);
  assert.equal(first.status, 200);
  const firstData = (await first.json()).roleplay;
  assert.equal(firstData.followUp, "What time will it be ready?");
  assert.deepEqual(firstData.mistakes, [valid]);
  const second = await handleApi(request({ ...body, turns: [...body.turns, { question: firstData.followUp, answer: "At five." }] }), env, send);
  assert.deepEqual((await second.json()).roleplay.mistakes, []);
  const invalid = await handleApi(request({ ...body, turns: [] }), env, () => assert.fail("invalid role play must stay local"));
  assert.equal(invalid.status, 400);
});
