import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { series, stories } from "../frontend/data/story-series.js";
import { storyCues } from "../frontend/data/story-cues.js";
import { storyTask } from "../frontend/data/travel-stories.js";
import { practiceUrl } from "../frontend/modules/today-session.js";

test("every story has matching narration cues, media, role and resumable branches", async () => {
  assert.equal(new Set(stories.map(story => story.id)).size, stories.length);
  for (const book of series) for (const story of book.episodes) {
    const assets = new URL("../frontend/assets/", import.meta.url);
    const sound = await readFile(new URL("narration/" + story.id + ".m4a", assets));
    assert.equal(sound.toString("ascii", 4, 8), "ftyp");
    const image = await readFile(new URL((story.art ?? book.art) + ".jpg", assets));
    assert.equal(image.readUInt16BE(0), 0xffd8);
    const lines = [...story.lines, ...story.paths.flatMap(p => [p.opening, p.follow, p.turn, p.ending])];
    const cue = storyCues[story.id];
    assert.equal(cue[0], 0);
    assert.equal(cue.length, lines.length + 1);
    for (const [i, pair] of lines.entries()) {
      assert.ok(cue[i + 1] > cue[i] && pair.length === 2 && pair.every(Boolean));
    }
    for (const path of story.paths) {
      const task = storyTask(story, path, "writing");
      assert.equal(task.sender, story.hero ?? "Linh");
      assert.ok(storyTask(story, path, "speaking").instruction.includes(task.sender));
      assert.equal(practiceUrl(task.id), "./study.html#stories/" + story.id + "/" + path.id);
    }
    for (const [term, meaning, example] of story.words) {
      assert.ok(meaning && example.toLowerCase().includes(term.toLowerCase()));
      assert.ok(story.lines.some(([en]) => en.toLowerCase().includes(term.toLowerCase())));
    }
  }
});
