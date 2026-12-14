import { test } from "node:test";
import assert from "node:assert/strict";
import { handleApi } from "../backend/api.mjs";
import { lessonPrompts, buildLesson } from "../frontend/modules/lesson-bank.js";
import { example } from "./typing-bank.mjs";

test("generated drills use only distinct words and phrases grounded in the actual sample", () => {
  const entry = lessonPrompts()[0];
  const rows = [example.rows[0], ["missing","thiếu","missing phrase","cụm từ thiếu","A missing phrase.","Một cụm từ thiếu."], ...example.rows];
  const lesson = buildLesson(entry, JSON.stringify({ ...example, rows }), 6);
  assert.equal(lesson.items.length, 18);
  assert.equal(lesson.prompt.sample, example.sample);
  assert.equal(lesson.prompt.id, entry.prompt.id);
  assert.ok(!lesson.items.some(item => item.en === "missing"));
  assert.throws(() => buildLesson(entry, JSON.stringify({ ...example, sample: "No useful answer." }), 6));
  assert.throws(() => buildLesson(entry, "{}", 6));
  assert.throws(() => buildLesson(entry, "<html>", 6));
});

test("lesson API validates inputs before calling Groq and uses structured JSON", async () => {
  const request = payload => new Request("https://example.test/api/lesson", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
  });
  const payload = { task: "Respond to the customer.", kind: "email", count: 6 };
  const env = { GROQ_API_KEY: "test" };
  for (const bad of [{ count: 500 }, { kind: "unknown" }, { task: " " }]) {
    const response = await handleApi(request({ ...payload, ...bad }), env, () => assert.fail("unexpected API call"));
    assert.equal(response.status, 400);
  }
  const result = await handleApi(request(payload), env, async (_, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.response_format.type, "json_object");
    assert.deepEqual(JSON.parse(body.messages[1].content), payload);
    return Response.json({ choices: [{ message: { content: JSON.stringify(example) } }] });
  });
  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse((await result.json()).text), example);
});
