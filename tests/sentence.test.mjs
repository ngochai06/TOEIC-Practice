import test from "node:test";
import assert from "node:assert/strict";
import { sentenceLessons } from "../frontend/data/sentence-lessons.js";
import { prompts } from "../frontend/prompts.js";
import { calendarStats, gradeTyping, completeItem, lessonState, resumeLesson, updateLesson } from "../frontend/modules/sentence-progress.js";
import { setStorageUser } from "../frontend/modules/common.js";

test("each lesson builds three phrases and reuses them in the call alongside an inbox task", () => {
  assert.equal(new Set(sentenceLessons.map(l => l.id)).size, 4);
  for (const topic of sentenceLessons) {
    assert.equal(topic.items.length, 9);
    assert.equal(topic.email.requirements.length, 3);
    assert.ok(prompts.writing.find(p => p.id === topic.email.promptId)?.message);
    topic.phrases.forEach(({ en }, i) => {
      const phrase = en.toLowerCase();
      assert.ok(phrase.includes(topic.items[i * 3].en));
      assert.ok(topic.items[i * 3 + 2].en.toLowerCase().includes(phrase));
      assert.ok(topic.reply.toLowerCase().includes(phrase));
    });
  }
});

test("typing accepts case and punctuation differences, locates missing, extra or incorrect words", () => {
  assert.ok(gradeTyping("  I'M   ready! ", "I’m ready.").correct);
  assert.equal(gradeTyping("can we go", "can we please go").index, 2);
  assert.equal(gradeTyping("can we", "can we go").index, 2);
  assert.ok(gradeTyping("training 123", "training").error);
  assert.ok(gradeTyping("trainingấ", "training").error);
  assert.ok(gradeTyping("", "training").error);
});

test("progress resumes by account and remembers previously practised days when an item is repeated", () => {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v) };
  const topic = sentenceLessons[0];
  const zone = "Asia/Ho_Chi_Minh";
  const now = Date.parse("2026-12-14T00:05:00+07:00");
  try {
    completeItem(topic, 0, zone, now - 600000);
    topic.items.forEach((_, i) => completeItem(topic, i, zone, now));
    assert.equal(lessonState(topic).next, "speaking");
    assert.equal(lessonState(topic).activity.length, 2);
    assert.equal(calendarStats(lessonState(topic).activity, zone, now).streak, 2);
    updateLesson(topic, { speaking: now });
    assert.equal(lessonState(topic).next, "writing");
    updateLesson(topic, { writing: now });
    assert.equal(lessonState(topic).percent, 100);
    assert.equal(resumeLesson(), sentenceLessons[1]);
    setStorageUser("another");
    assert.equal(lessonState(topic).count, 0);
    assert.equal(resumeLesson(), topic);
  } finally {
    setStorageUser(null);
    delete globalThis.localStorage;
  }
});
