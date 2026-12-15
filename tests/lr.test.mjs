import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { parts, groups, questions, groupById, createRun, dayKey, checkBlock, score,
  pending, validRun, scriptLines } from "../frontend/modules/lr-practice.js";

const day = "2026-12-15";

test("all seven LR parts have complete prompts, keys, explanations and supporting material", () => {
  assert.equal(new Set(questions.map(q => q.id)).size, 128);
  assert.equal(groups.filter(g => g.part < 5).flatMap(g => g.questions).length, 64);
  for (const group of groups) {
    if (group.part === 1) assert.ok(existsSync(new URL("../frontend/assets/" + group.photo + ".jpg", import.meta.url)));
    if ([2, 3, 4].includes(group.part)) assert.ok(group.audio.every(Boolean));
    if ([3, 4].includes(group.part)) assert.equal(group.questions.length, 3);
    if (group.part === 6) {
      assert.equal(group.questions.length, 4);
      assert.deepEqual(group.docs[0][1].match(/\[\d\]/g), ["[1]", "[2]", "[3]", "[4]"]);
    }
    if (group.part === 7) assert.ok(group.docs.length);
    for (const q of group.questions) {
      assert.ok(q.prompt && q.why && q.choices.every(Boolean));
      assert.equal(new Set(q.choices).size, group.part === 2 ? 3 : 4);
    }
  }
});

test("daily challenge follows local date, rotates, and always mixes five listening and five reading questions", () => {
  assert.equal(dayKey("Asia/Ho_Chi_Minh", Date.parse("2026-12-14T17:15Z")), day);
  assert.deepEqual(createRun("daily", {}, day), createRun("daily", {}, day));
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const date = new Date(Date.parse(day) + i * 86400000).toISOString().slice(0, 10);
    for (const mode of ["daily", "mix"]) {
      const run = createRun(mode, {}, date);
      assert.ok(validRun(run));
      assert.equal(score(run).total, 10);
      assert.equal(new Set(run.blocks.map(b => b.group)).size, run.blocks.length);
      assert.equal(run.blocks.filter(b => groupById.get(b.group).part <= 4).flatMap(b => b.items).length, 5);
      if (mode === "daily") run.blocks.forEach(b => seen.add(groupById.get(b.group).part));
    }
  }
  assert.equal(seen.size, 7);
});

test("answer order follows spoken labels and saved rounds, including three choices for Part 2", () => {
  for (const part of parts) {
    const run = createRun(String(part.part), {}, day);
    assert.ok(validRun(JSON.parse(JSON.stringify(run))));
    for (const block of run.blocks) {
      const group = groupById.get(block.group);
      assert.equal(group.part, part.part);
      if (part.part <= 2) {
        const choices = scriptLines(group, block).filter(l => l.choice);
        assert.deepEqual(choices.map(l => l.text), block.items[0].order.map(i => group.questions[0].choices[i]));
        assert.equal(choices.map(l => l.label).join(""), part.part === 2 ? "ABC" : "ABCD");
      }
    }
  }
});

test("grading once, assistance and targeted retries preserve other answers", () => {
  const marks = {};
  const run = createRun("3", marks, day);
  const block = run.blocks[0];
  assert.equal(checkBlock(run, marks), false);
  block.items.forEach((item,i) => { item.answer = item.order.indexOf(i === 1 ? 1 : 0); });
  assert.ok(checkBlock(run, marks));
  assert.equal(checkBlock(run, marks), false);
  assert.deepEqual(score(run), { correct: 2, answered: 3, total: 6, best: 1, streak: 1, aided: 0 });
  const retry = createRun("retry", marks, day);
  assert.equal(score(retry).total, 1);
  const item = retry.blocks[0].items[0];
  assert.equal(item.id, block.items[1].id);
  retry.blocks[0].aided = true;
  item.answer = item.order.indexOf(0);
  checkBlock(retry, marks);
  assert.ok(pending(marks, item));
  assert.equal(score(retry).aided, 1);
  assert.equal(score(retry).best, 0);
  const again = createRun("retry", marks, day);
  const q = again.blocks[0].items[0];
  q.answer = q.order.indexOf(0);
  checkBlock(again, marks);
  assert.equal(createRun("retry", marks, day), null);
  assert.equal(Object.keys(marks).length, 3);
});

test("new rounds prioritize unseen material and reject corrupted groups", () => {
  const stats = {};
  const first = createRun("5", stats, day);
  for (const block of first.blocks) stats[block.items[0].id] = { time: 1, correct: true };
  const next = createRun("5", stats, day);
  assert.ok(next.blocks.every(b => !stats[b.items[0].id]));
  next.blocks[0].items[0].order = [0,0,0,0];
  assert.equal(validRun(next), false);
  assert.equal(createRun("unknown", {}, day), null);
});
