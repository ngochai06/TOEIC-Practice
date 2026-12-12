import assert from "node:assert/strict";
import test from "node:test";
import { clozeExercises } from "../frontend/data/cloze.js";
import { read, save, setStorageUser } from "../frontend/modules/common.js";
import { pendingPractice, recordReviewPractice, reviewResult } from "../frontend/modules/notebook-data.js";
import { addWritingCorrection, captureWritingMistakes, matchesNotebookAnswer, notebookEntries, notebookPractice,
  notebookSummary, recordWordMistake, resolveNotebookEntry } from "../frontend/modules/notebook-data.js";

function notebookStorage(t) {
  const values = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)
  } });
  t.after(() => {
    setStorageUser(undefined);
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
}

test("notebook preserves the real cloze attempt, imports legacy flags, and reopens a missed item for just its learner", t => {
  notebookStorage(t);
  const word = clozeExercises.find(item => item.term === "temporarily unavailable");
  save("cloze.mistakes", { [word.term]: true });
  assert.equal(notebookSummary().next.reason, "saved");
  assert.equal(notebookSummary().next.submitted, "");
  const capture = () => recordWordMistake("cloze", word, { question: word.prompt, source: "Điền cụm từ",
    expected: word.answer, submitted: "temporary unavailable" });
  capture();
  const first = notebookSummary().next;
  assert.equal(first.question, word.prompt);
  assert.equal(first.submitted, "temporary unavailable");
  assert.equal(notebookEntries().length, 1);
  const second = notebookPractice(first);
  assert.ok(second.isNew && second.prompt !== word.prompt);
  assert.ok(matchesNotebookAnswer("Temporarily unavailable!", second.answer));
  assert.ok(resolveNotebookEntry(first));
  assert.deepEqual(read("cloze.mistakes", null), {});
  assert.equal(notebookSummary().resolved, 1);
  capture();
  assert.equal(notebookSummary().pending, 1);
  setStorageUser("another-learner");
  assert.equal(notebookEntries().length, 0);
});

test("feedback creates a grounded, account-scoped exercise that stays scheduled across repeat reviews", t => {
  notebookStorage(t);
  const answer = "Please confirmation the date.";
  const p = { title: "Động từ sau please", quote: "Please confirmation", correction: "Please confirm",
    reason: "Dùng động từ.", prompt: "Please ____ the order today.", answer: "confirm" };
  const parse = (practice, original = answer) => reviewResult(JSON.stringify({ feedback: "Review", practice }), original);
  assert.equal(parse(p, "Thank you.").practice, null);
  assert.equal(parse({ ...p, prompt: "No gap" }).practice, null);
  assert.equal(parse(null).practice, null);
  assert.deepEqual(reviewResult("Plain review", answer), { feedback: "Plain review" });
  const now = new Date(2026, 11, 10, 18);
  for (const mode of ["speaking", "writing"]) {
    const entry = recordReviewPractice(mode, "Meeting", parse(p).practice, now);
    assert.equal(entry.dueAt, new Date(2026, 11, 12).getTime());
    assert.equal(recordReviewPractice(mode, "Meeting", p).id, entry.id);
  }
  const [first, second] = pendingPractice();
  assert.equal(pendingPractice().length, 2);
  assert.equal(notebookPractice(first).answer, "confirm");
  resolveNotebookEntry(first);
  assert.deepEqual(pendingPractice().map(e => e.id), [second.id]);
  setStorageUser("another");
  assert.equal(pendingPractice().length, 0);
});

test("a saved writing error keeps the learner's sentence and tests the form in a new context", t => {
  notebookStorage(t);
  captureWritingMistakes("Dear Kim,\nPlease confirmation the revised time.\nPlease advise me about the venue.", "Meeting time");
  const [entry] = notebookEntries();
  assert.equal(entry.submitted, "Please confirmation the revised time.");
  assert.equal(entry.expected, "Please confirm the revised time.");
  assert.equal(entry.context, "Meeting time");
  assert.equal(entry.category, "word-form");
  const review = notebookPractice(entry);
  assert.ok(review.isNew);
  assert.equal(review.answer, "confirmation");
  assert.equal(matchesNotebookAnswer("confirm", review.answer), false);
  assert.ok(matchesNotebookAnswer("CONFIRMATION", review.answer));
  captureWritingMistakes("Thank you for the confirmation. Please confirm the date.", "A correct email");
  assert.equal(notebookEntries().length, 1);
  const manual = addWritingCorrection("i will reply tomorrow.", "I will reply tomorrow.");
  const original = notebookPractice(manual);
  assert.equal(original.isNew, false);
  assert.equal(original.prompt, manual.submitted);
  assert.equal(matchesNotebookAnswer(manual.submitted, original.answer, original.rewrite), false);
  assert.equal(matchesNotebookAnswer(manual.expected, original.answer, original.rewrite), true);
});
