import test from "node:test";
import assert from "node:assert/strict";
import { handleApi } from "../backend/api.mjs";
import { sessions } from "../frontend/modules/roadmap.js";
import { groups } from "../frontend/data/vocabulary.js";
const key = { OPENAI_API_KEY: "test-only" };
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
      assert.ok(url.endsWith("/chat/completions"));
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
  const req = new Request("https://practice.test/api/transcribe", { method:"POST", body:new Blob(["sample"], { type:"audio/webm;codecs=opus" }) });
  const result = await handleApi(req, key, async (url, init) => {
    assert.ok(url.endsWith("/audio/transcriptions"));
    assert.equal(init.body.get("file").name, "attempt.webm");
    return Response.json({ text:"Hello!" });
  });
  assert.equal((await result.json()).text, "Hello!");
  assert.equal((await handleApi(post("hint", { task: "Email" }), key, async () => new Response(null, {status:429}))).status, 429);
});
