import { weeklyReview } from "../frontend/modules/weekly-review.js";
import assert from "node:assert/strict";
import test from "node:test";
import { sameExercise, sentenceChanges } from "../frontend/modules/attempt-comparison.js";
import { setStorageUser } from "../frontend/modules/common.js";
import { latestWritingDraft, readWritingDraft, removeWritingDraft, writeWritingDraft } from "../frontend/modules/writing-drafts.js";

test("writing drafts restore remaining time and isolate exercises and learners", t => {
  const values = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key)
  } });
  t.after(() => {
    setStorageUser(null);
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  });
  const entry = { promptId: "w1", text: "Dear Maya,", phase: "writing", remaining: 422 };
  const draft = writeWritingDraft(null, entry);
  assert.deepEqual(readWritingDraft("w1"), draft);
  assert.equal(readWritingDraft("w2"), null);
  const reviewed = writeWritingDraft(draft, { ...entry, feedback: "Add your proposed meeting time." });
  assert.equal(readWritingDraft("w1").feedback, "Add your proposed meeting time.");
  const newer = writeWritingDraft(reviewed, { ...entry, text: "Dear Maya, could we meet tomorrow?", phase: "review", remaining: 0 });
  assert.equal(readWritingDraft("w1").feedback, undefined);
  assert.equal(newer.id, draft.id);
  assert.throws(() => writeWritingDraft(draft, entry), /tab/);
  removeWritingDraft(draft);
  assert.deepEqual(latestWritingDraft([{ id: "w1" }, { id: "w2" }]), newer);
  assert.equal(latestWritingDraft([{ id: "w2" }]), null);
  setStorageUser("another");
  assert.equal(readWritingDraft("w1"), null);
  setStorageUser(null);
  removeWritingDraft(newer);
  assert.equal(readWritingDraft("w1"), null);
});

test("writing comparison distinguishes retained, changed, inserted and removed sentences", () => {
  const draft = "Dear Maya,\nTuesday is free. We can meet at four. Thanks.";
  const final = "Dear Maya,\nWednesday is free. The morning would work. We can meet at four.";
  const diff = sentenceChanges(draft, final);
  assert.deepEqual(diff.original.map(line => line.change), ["same", "edited", "same", "removed"]);
  assert.deepEqual(diff.revision.map(line => line.change), ["same", "edited", "added", "same"]);
  assert.deepEqual(sentenceChanges("", "Thanks.").revision, [{ text: "Thanks.", change: "added" }]);
  assert.ok(sentenceChanges(draft, draft).original.every(line => line.change === "same"));
});

test("comparison groups each skill and exercise and can match an older snapshot", () => {
  const current = { mode: "writing", prompt: { id: "w1", title: "Schedules", message: "Can we meet?" } };
  const legacy = { mode: "writing", prompt: { title: "Schedules", message: "Can we meet?" } };
  assert.ok(sameExercise(current, legacy));
  assert.equal(sameExercise(current, { ...legacy, mode: "speaking" }), false);
  assert.equal(sameExercise(current, { mode: "writing", prompt: { ...current.prompt, id: "w2" } }), false);
  assert.equal(sameExercise(current, { mode: "writing", prompt: { ...legacy.prompt, message: "Please confirm." } }), false);
});

test("weekly guidance links recurring mistakes and drops a rewrite suggestion after a corrected attempt", () => {
  const now = Date.now();
  const mail = id => ({ id, mode: "writing", savedAt: now - 10, text: "We can meet on Friday.",
    prompt: { id, instruction: "Propose a new time and ask for confirmation." } });
  const work = [mail("a"), mail("b")];
  const note = { id: "recall:work", occurrences: [now - 1, now - 2], resolved: false };
  const week = weeklyReview(work, [note], now);
  assert.equal(week.rewrite.ending, work[0].text);
  assert.equal(week.next.count, 2);
  work.push({ ...work[0], savedAt: now, text: "Could you confirm that Friday works?" });
  assert.equal(weeklyReview(work, [note], now).rewrite, null);
});
