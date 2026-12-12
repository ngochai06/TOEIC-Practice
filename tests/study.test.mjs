import test from "node:test";
import assert from "node:assert/strict";
import { handleApi } from "../backend/api.mjs";
import { sessions } from "../frontend/modules/roadmap.js";
import { groups, vocabulary, vocabularyDecks } from "../frontend/data/vocabulary.js";
import { translationExercises } from "../frontend/modules/translation.js";
import { transcriptIncludes } from "../frontend/modules/speaking.js";
import { clozeExercises } from "../frontend/data/cloze.js";
import { miniTests } from "../frontend/data/mini-tests.js";
import { dailySession, guidedLessons, guidedVocabulary, speakingGuides } from "../frontend/data/guided-lessons.js";
import { pronunciations } from "../frontend/data/pronunciations.js";
import { vocabularyForPrompt } from "../frontend/data/prompt-vocabulary.js";
import { practiceFormats, promptKind, prompts } from "../frontend/prompts.js";
import { dictationDifference, sameEnglishWords } from "../frontend/modules/english-answer.js";
import { formatClock, remainingSeconds } from "../frontend/modules/clock.js";
const key = { GROQ_API_KEY: "test-only" };
const post = (action, body, headers = {}) => new Request("https://practice.test/api/" + action, {
  method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body)
});
test("roadmaps span the selected weeks, rotate prompts and favor the chosen skill", () => {
  const days = sessions({ weeks: 2, focus: "writing", minutes: 30, start: "2026-12-28" });
  assert.equal(days.length, 14);
  assert.equal(days.at(-1).date, "2027-01-10");
  assert.equal(days[0].phase, "Xây nền");
  assert.equal(days.at(-1).phase, "Tăng tốc");
  assert.ok(days.filter(d => d.tasks[1].href.includes("=w")).length > 7);
  const deckIds = new Set(groups.map(g => g.id));
  for (const day of days) assert.ok(deckIds.has(new URL(day.tasks[0].href, "https://practice.test").searchParams.get("deck")));
});
test("vocabulary and translation preserve distinct progress keys across decks", () => {
  assert.equal(new Set(vocabularyDecks.map(deck => deck.id)).size, vocabularyDecks.length);
  assert.equal(new Set(vocabulary.map(card => card.term)).size, vocabulary.length);
  for (const deck of vocabularyDecks.filter(deck => !groups.includes(deck))) {
    const exercises = translationExercises.filter(item => item.deckId === deck.id);
    assert.ok(exercises.length >= 6, deck.id);
    assert.ok(exercises.every(item => item.example.trim() && item.exampleVi.trim()));
  }
});
test("flashcards and suggested vocabulary have US IPA and Vietnamese meanings", () => {
  assert.ok(Object.keys(pronunciations).every(term => vocabulary.some(item => item.term === term)));
  assert.ok(vocabulary.every(item => item.ipa?.trim() && item.meaning.trim()));
  for (const prompt of Object.values(prompts).flat()) {
    const suggestions = vocabularyForPrompt(prompt.id);
    assert.ok(suggestions.length > 0);
    assert.ok(suggestions.every(item => item?.ipa && item.meaning));
  }
});
test("workplace themes connect graded bilingual vocabulary with relevant speaking and writing tasks", () => {
  const topics = vocabularyDecks.filter(deck => deck.themeId);
  assert.equal(topics.length, 17);
  assert.equal(vocabulary.filter(word => word.referenceLevel).length, 185);
  for (const deck of topics) {
    const words = vocabulary.filter(word => word.deckId === deck.id);
    assert.ok(words.length >= 25);
    assert.ok(words.every(word => word.exampleVi && word.ipa && word.level));
    for (const [mode, kind] of [["speaking", "quick"], ["speaking", "opinion"], ["writing", "email"], ["writing", "essay"]]) {
      const prompt = prompts[mode].find(item => item.themeId === deck.themeId && item.kind === kind);
      assert.ok(prompt, deck.id);
      assert.ok(vocabularyForPrompt(prompt.id).every(word => word.themeId === deck.themeId), prompt.id);
    }
  }
});
test("every prompt has a resolvable format and task-appropriate time", () => {
  const ids = Object.values(prompts).flat().map(prompt => prompt.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [mode, pool] of Object.entries(prompts)) {
    for (const kind of Object.keys(practiceFormats[mode])) {
      assert.ok(pool.some(prompt => promptKind(mode, prompt) === kind));
    }
    for (const prompt of pool) {
      const timing = practiceFormats[mode][promptKind(mode, prompt)];
      assert.ok(timing?.respond > 0);
      if (mode === "speaking") assert.ok(timing.prepare > 0 && (prompt.question || prompt.photo));
      if (promptKind(mode, prompt) === "email") assert.ok(prompt.sender && prompt.subject && prompt.message);
    }
  }
  assert.equal(practiceFormats.writing.email.respond, 600);
  assert.equal(practiceFormats.writing.essay.respond, 1800);
});
test("daily words lead to real email and speaking tasks and follow the calendar", () => {
  for (let offset = 0; offset < guidedLessons.length; offset++) {
    const morning = dailySession(new Date(2026, 11, 7 + offset, 8));
    const evening = dailySession(new Date(2026, 11, 7 + offset, 23));
    assert.equal(morning.lesson.id, guidedLessons[offset].id);
    assert.equal(evening.date, morning.date);
    assert.equal(evening.lesson.id, morning.lesson.id);
    assert.equal(new Set(morning.words.map(word => word.term)).size, 6);
    assert.ok(morning.words.every(word => word.ipa && word.meaning && word.usage && word.usageExample));
    assert.ok(prompts.writing.some(prompt => prompt.id === morning.lesson.email.promptId && promptKind("writing", prompt) === "email"));
    const speaking = morning.lesson.speaking;
    assert.ok(speakingGuides[speaking.type]);
    assert.ok(prompts.speaking.some(prompt => prompt.id === speaking.promptId && prompt.kind === speaking.type));
  }
  assert.equal(dailySession(new Date(2026, 11, 11)).lesson.id, guidedLessons[0].id);
  assert.ok(Object.values(speakingGuides).every(guide =>
    guide.checks.length > 1 && guidedVocabulary(guide.vocabulary).every(item => item.term && item.ipa)));
});
test("transcript comparison matches the phrase across punctuation and word boundaries", () => {
  assert.ok(transcriptIncludes("I need a ROUND–TRIP ticket, please.", "round-trip ticket"));
  assert.ok(transcriptIncludes("The job opening. The job opening.", "job opening"));
  assert.equal(transcriptIncludes("He quietly downloaded it.", "load"), false);
  assert.equal(transcriptIncludes("We can issue a full refund.", "issue a refund"), false);
});
test("each cloze blanks the full term in context and restores the original sentence", () => {
  assert.equal(clozeExercises.length, vocabulary.length);
  for (const exercise of clozeExercises) {
    assert.equal(exercise.prompt.split("____").length, 2);
    assert.equal(exercise.prompt.replace("____", exercise.answer), exercise.example);
  }
  assert.equal(clozeExercises.find(item => item.term === "travel expense").answer, "travel expenses");
  assert.ok(sameEnglishWords("  Are   STACKED on!", "are stacked on"));
  assert.equal(sameEnglishWords("set the the booth", "set the booth"), false);
});
test("dictation identifies omitted, repeated, and reordered words", () => {
  assert.deepEqual(dictationDifference("We’ll go, now!", "We'll go now."), { missing: [], extra: [] });
  assert.deepEqual(dictationDifference("Please book a room", "Please book a meeting room"), { missing: ["meeting"], extra: [] });
  assert.deepEqual(dictationDifference("We need the the receipt", "We need the receipt"), { missing: [], extra: ["the"] });
  assert.deepEqual(dictationDifference("Please email the quote today", "Please email the invoice today"), { missing: ["invoice"], extra: ["quote"] });
  const reordered = dictationDifference("today call us", "call us today");
  assert.deepEqual(reordered, { missing: ["today"], extra: ["today"] });
});
test("mini tests provide timed questions and complete model answers", () => {
  assert.deepEqual(miniTests.map(set => [set.id, set.questions.length]), [
    ["speaking", 5], ["writing", 3], ["speaking-b", 3], ["writing-b", 2],
    ["speaking-c", 3], ["speaking-d", 3], ["writing-c", 3], ["writing-d", 3], ["full-speaking", 11], ["full-writing", 8]
  ]);
  assert.ok(miniTests.some(set => set.questions.some(task => task.photo?.alt)));
  for (const set of miniTests) {
    assert.ok(["speaking", "writing"].includes(set.mode));
    for (const task of set.questions) {
      assert.ok(task.respond > 0 && task.instruction && task.sample && task.checks.length > 1);
    }
  }
  assert.equal(remainingSeconds(6000, 5100), 1);
  assert.equal(remainingSeconds(6000, 6200), 0);
  assert.equal(formatClock(105), "01:45");
});
test("missing key, cross-origin posts and invalid roles stop before upstream calls", async () => {
  assert.equal((await handleApi(post("hint", {}), {})).status, 503);
  assert.equal((await handleApi(post("hint", {}, { Origin: "https://other.test" }), key)).status, 403);
  assert.equal((await handleApi(post("chat", { messages: [{ role: "system", content: "x" }] }), key)).status, 400);
});
test("hint, review and multi-turn chat retain task context", async () => {
  for (const [route, input] of Object.entries({
    hint: { task: "Reply to the client" }, review: { task: "Reply to the client", answer: "Thanks for your mail." },
    chat: { messages: [{ role: "user", content: "Role play" }, { role: "assistant", content: "Hello!" }, { role: "user", content: "What time?" }] }
  })) {
    const result = await handleApi(post(route, input), key, async (url, init) => {
      assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
      assert.equal(JSON.parse(init.body).model, "openai/gpt-oss-120b");
      assert.equal(init.headers.Authorization, "Bearer test-only");
      const msgs = JSON.parse(init.body).messages;
      assert.equal(msgs[0].role, "system");
      if (route === "chat") assert.deepEqual(msgs.slice(1), input.messages);
      else assert.deepEqual(JSON.parse(msgs.at(-1).content), input);
      return Response.json({ choices: [{ message: { content: "Test response" } }] });
    });
    assert.deepEqual(await result.json(), { text: "Test response" });
  }
});
test("recorded audio reaches the transcription adapter and quota errors are surfaced", async () => {
  const audioRequest = bytes => new Request("https://practice.test/api/transcribe", { method:"POST", body:new Blob([bytes], { type:"audio/webm;codecs=opus" }) });
  const invalid = await handleApi(audioRequest("sample"), key, async () => assert.fail("Invalid audio reached provider"));
  assert.equal(invalid.status, 415);
  const req = audioRequest(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x00, 0x00]));
  const result = await handleApi(req, key, async (url, init) => {
    assert.equal(url, "https://api.groq.com/openai/v1/audio/transcriptions");
    assert.equal(init.body.get("model"), "whisper-large-v3-turbo");
    assert.equal(init.body.get("language"), "en");
    assert.equal(init.headers.Authorization, "Bearer test-only");
    assert.equal(init.body.get("file").name, "attempt.webm");
    return Response.json({ text:"Hello!" });
  });
  assert.equal((await result.json()).text, "Hello!");
  assert.equal((await handleApi(post("hint", { task: "Email" }), key, async () => new Response(null, {status:429}))).status, 429);
});

test("only Groq credentials enable the server tutor; key values stay private", async () => {
  const status = env => handleApi(new Request("https://practice.test/api/status"), env);
  assert.deepEqual(await (await status(key)).json(), { configured: true });
  assert.deepEqual(await (await status({ OPENAI_API_KEY: "old", GROQ_API_KEY: " " })).json(), { configured: false });
  const rejected = await handleApi(post("hint", { task: "Reply to the client" }), key,
    async () => new Response("sensitive upstream text", { status: 401 }));
  assert.equal(rejected.status, 502);
  assert.match((await rejected.json()).error, /GROQ_API_KEY/);
});
