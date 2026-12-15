import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { buildExam, forms, advance, begin, result } from "../frontend/modules/lr-exam-model.js";
import { scriptLines } from "../frontend/modules/lr-practice.js";

test("five reproducible 200-question forms with complete materials and keys", () => {
  const unique = new Set();
  for (const id of forms) {
    const exam = buildExam(id);
    const { questions, groups } = exam;
    assert.deepEqual(exam, buildExam(id));
    assert.equal(questions.length, 200);
    assert.deepEqual([1,2,3,4,5,6,7].map(p => questions.filter(q => q.part === p).length), [6,25,39,30,30,16,54]);
    assert.deepEqual([1,2,3].map(n => questions.filter(q => q.part === 7 && groups[q.index].docs.length === n).length), [29,10,15]);
    for (const g of groups) {
      assert.ok(!/@\d|undefined|[~|]/.test(JSON.stringify(g)));
      if (g.part === 1) assert.ok(existsSync("frontend/assets/" + g.photo + ".jpg"));
      if ([3,4].includes(g.part)) assert.equal(g.questions.length, 3);
      if (g.part < 5) assert.ok(scriptLines(g, { items: g.questions }).length >= [0,4,4,3,1][g.part]);
      if (g.part === 6) {
        assert.equal(g.questions.length, 4);
        assert.deepEqual(g.docs[0][1].match(/\[\d\]/g), ["[1]","[2]","[3]","[4]"]);
      }
      for (const q of g.questions) {
        assert.ok(q.prompt && q.why && q.choices.every(c => c.trim()));
        assert.equal(new Set(q.choices).size, g.part === 2 ? 3 : 4);
        assert.deepEqual([...q.order].sort(), q.choices.map((_, i) => i));
        const content = JSON.stringify([g.audio, g.docs, g.photo, q.prompt, [...q.choices].sort()]);
        assert.ok(!unique.has(content), content);
        unique.add(content);
      }
    }
    const run = begin(id);
    assert.equal(result(run, questions).skipped, 200);
    questions.forEach(q => run.answers[q.n] = q.order.indexOf(0));
    assert.deepEqual(result(run, questions).scores, [100,100]);
    run.answers[1] = questions[0].order.indexOf(1);
    delete run.answers[200];
    const scores = result(run, questions);
    assert.deepEqual(scores.scores, [99,99]);
    assert.equal(scores.skipped, 1);
  }
  assert.equal(unique.size, 1000);
});

test("timers survive absence and lock submissions", () => {
  const minute = 60000;
  const run = begin(2, 0);
  assert.equal(advance(run, 45 * minute - 1), false);
  assert.ok(advance(run, 50 * minute));
  assert.equal(run.position, 101);
  assert.equal(run.deadline, 120 * minute);
  assert.ok(advance(run, 120 * minute));
  assert.equal(advance(run, 123 * minute, true), false);
  const late = begin(1, 0);
  advance(late, 180 * minute);
  assert.equal(late.stage, 2);
  assert.equal(late.finished, 120 * minute);
  const early = begin(5, 0);
  advance(early, 10 * minute, true);
  assert.equal(early.deadline, 85 * minute);
});

test("no shared pictures, audio passages, reading passages or substantive question stems", () => {
  const content = new Set();
  const stems = new Set();
  for (const id of forms) {
    const { groups, questions } = buildExam(id);
    assert.ok(groups.some(g => g.speakers?.includes(2)));
    for (const part of [3, 4]) assert.ok(groups.some(g => g.part === part && g.graphic?.length > 1));
    for (const g of groups) {
      if (g.part !== 5) {
        const stimulus = JSON.stringify(g.photo ?? g.audio ?? g.docs);
        assert.ok(!content.has(stimulus), stimulus);
        content.add(stimulus);
      }
      if (g.speakers) assert.equal(g.speakers.length, g.audio.length);
      for (const doc of g.docs ?? []) assert.ok(doc[0] && doc[1] && !doc[1].includes("^"));
    }
    for (const q of questions) {
      assert.ok(q.skill);
      if (![3,4,5,7].includes(q.part)) continue;
      assert.ok(!stems.has(q.prompt), q.prompt);
      stems.add(q.prompt);
    }
  }
  assert.equal(stems.size, 765);
});
