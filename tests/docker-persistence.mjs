import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { setTimeout as pause } from "node:timers/promises";

const project = process.env.TOEIC_TEST_DOCKER_PROJECT ?? "";
const base = new URL(process.env.TOEIC_TEST_URL ?? "http://127.0.0.1:4393");
if (!/^toeic-qa-[a-z0-9-]+$/.test(project) || base.protocol !== "http:" || base.hostname !== "127.0.0.1" || !base.port) {
  throw new Error("Set TOEIC_TEST_DOCKER_PROJECT to a disposable toeic-qa-* project and TOEIC_TEST_URL to its local port");
}

let cookie;
let generation = 0;
const password = `Docker fixture ${randomUUID()}`;
const request = (path, method = "GET", data) => fetch(`${base.origin}/api/${path}`, {
  method,
  headers: { ...(data === undefined ? {} : { "Content-Type": "application/json" }),
    ...(cookie ? { Cookie: cookie, "X-TOEIC-Learning-Generation": String(generation) } : {}) },
  body: data === undefined ? undefined : JSON.stringify(data),
  signal: AbortSignal.timeout(3000)
});
const useCookie = response => { cookie = response.headers.get("set-cookie").split(";")[0]; };

async function restart() {
  const args = ["compose", "--env-file", ".env.example", "-p", project, "restart", "app"];
  const restarted = spawnSync("docker", args, { timeout: 30000, stdio: "inherit" });
  assert.equal(restarted.status, 0, "restart of the disposable project failed");
  for (let attempt = 0; attempt < 40; attempt++) {
    const health = await request("health").catch(() => null);
    if (health?.ok) return;
    await pause(350);
  }
  assert.fail("test service did not become ready after restart");
}

const registration = await request("learning/register", "POST", { email: `docker-${randomUUID()}@example.test`, password });
assert.equal(registration.status, 201);
useCookie(registration);
const { user } = await registration.json();
const route = "learning/records?owner=" + user.id;
const examDate = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);
const profile = await request("learning/profile", "PUT", { level: "B1", examDate, focus: "both", zone: "UTC", target: 3 });
assert.equal(profile.status, 200);
const { plan } = await (await request("learning/today")).json();
const term = plan.assignments[0].term;
assert.equal((await request("learning/today", "PATCH", { term, date: plan.date, done: true })).status, 200);
const payload = { id: "docker-attempt", mode: "writing", text: "I can attend the workshop on Friday.",
  savedAt: Date.now(), prompt: { id: "w1", title: "Training workshop" } };
assert.equal((await request(route, "PUT", { kind: "attempt", key: payload.id, base: 0, payload })).status, 200);
await restart();
const after = await (await request("learning/today")).json();
assert.equal(after.plan.assignments.find(item => item.term === term).done, true);
assert.deepEqual((await (await request(route)).json()).records[0].payload, payload);
console.log("PASS Docker restart preserves session, Writing history and vocabulary progress");

const response = await request("learning/data", "DELETE", { password });
assert.equal(response.status, 200);
useCookie(response);
generation = (await response.json()).user.generation;
await restart();
assert.equal((await (await request("learning/session")).json()).user.generation, 1);
assert.deepEqual(await (await request(route)).json(), { records: [] });
assert.deepEqual(await (await request("learning/today")).json(), { plan: null });
console.log("PASS Docker restart preserves the completed reset and replacement session");
