import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { articles } from "../frontend/data/news.js";
import { newsCues } from "../frontend/data/news-cues.js";
import { practiceUrl } from "../frontend/modules/today-session.js";

test("news articles have aligned narration, paired translations, reusable phrases and a working resume route", async () => {
  const assets = new URL("../frontend/assets/", import.meta.url);
  for (const article of articles) {
    const cues = newsCues[article.id];
    assert.equal(cues[0], 0);
    assert.equal(cues.length, article.lines.length + 1);
    for (const [index, pair] of article.lines.entries()) {
      assert.ok(cues[index] < cues[index + 1] && pair.length === 2 && pair.every(Boolean));
    }
    for (const [term, meaning, example] of article.words) {
      assert.ok(meaning && example.toLowerCase().includes(term.toLowerCase()));
      assert.ok(article.lines.some(([en]) => en.toLowerCase().includes(term.toLowerCase())));
    }
    assert.equal(new URL(article.source[1]).protocol, "https:");
    assert.equal(practiceUrl("news-" + article.id, "resume"), "./study.html#news/" + article.id);
    const audio = await readFile(new URL("narration/" + article.id + ".m4a", assets));
    assert.equal(audio.toString("ascii", 4, 8), "ftyp");
    const image = await readFile(new URL("news-" + article.id + ".jpg", assets));
    assert.equal(image.readUInt16BE(0), 0xffd8);
  }
});
