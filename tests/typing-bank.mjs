import assert from "node:assert/strict";
import { sentenceLessons } from "../frontend/data/sentence-lessons.js";

const rows = sentenceLessons.slice(0, 2).flatMap(lesson => lesson.phrases.map((phrase, i) => {
  const [word, , sentence] = lesson.items.slice(3 * i, 3 * i + 3);
  return [word.en, word.vi, phrase.en, phrase.vi, sentence.en, sentence.vi];
}));
export const example = { sample: rows.map(row => row[4]).join(" "), rows };

export async function checkTypingBank(page, url) {
  let requests = 0, reviews = 0;
  const tasks = [];
  await page.route("**/api/lesson", route => {
    requests++;
    tasks.push(route.request().postDataJSON());
    return route.fulfill({ json: { text: JSON.stringify(example) } });
  });
  await page.route("**/api/status", route => route.fulfill({ json: { configured: true } }));
  await page.route("**/api/review", route => {
    reviews++;
    return route.fulfill({ json: { text: JSON.stringify({ feedback: "Nhận xét thử nghiệm.", practice: null }) } });
  });
  await page.goto(url + "/study.html#typing");
  await page.waitForSelector("#bank-create");
  assert.match(await page.textContent("#bank-total"), /17 chủ đề · 104 đề/);
  for (const filter of ["essay", "speaking", "email"]) {
    await page.click('[data-filter="' + filter + '"]');
    const original = await page.textContent("#bank-task");
    await page.click("#bank-create");
    await page.waitForSelector("#type-answer");
    assert.equal(tasks.at(-1).task, original);
    assert.equal(await page.locator('#course-stages [aria-disabled="true"]').count(), 2);
    await page.reload();
    await page.waitForSelector("#type-answer");
    assert.equal(await page.textContent("#scenario"), original);
    for (const row of rows) {
      for (const en of [row[0], row[2], row[4]]) {
        await page.fill("#type-answer", en);
        await page.press("#type-answer", "Enter");
        assert.match(await page.textContent("#type-status"), /Chính xác/);
        await page.press("#type-answer", "Enter");
      }
    }
    await page.waitForSelector("#output-save");
    assert.equal(await page.textContent("#output-message"), original);
    assert.ok(await page.locator("#course-outline").isHidden());
    assert.ok(!(await page.textContent("#course-work")).includes(example.sample));
    const answer = "Can you confirm the new time for our training session?";
    if (filter === "speaking") {
      await page.click("#course-reviewer summary");
      await page.fill("#course-reviewer textarea", answer);
    } else {
      assert.equal(await page.inputValue("#mail-answer"), "");
      await page.fill("#mail-answer", answer);
      await page.reload();
      assert.equal(await page.inputValue("#mail-answer"), answer);
    }
    await page.click("#output-save");
    await page.waitForSelector(".submitted-answer p");
    assert.equal(await page.textContent(".submitted-answer p"), answer);
    await page.click(".course-sample summary");
    assert.equal(await page.textContent(".course-sample p"), example.sample);
    await page.getByRole("button", { name: "Nhờ Groq nhận xét" }).click();
    await page.getByText("Nhận xét thử nghiệm.").waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.click("#bank-back");
    await page.waitForSelector("#bank-create");
  }
  await page.click('[data-filter="saved"]');
  assert.equal(await page.locator("#bank-list button").count(), 3);
  await page.click("#bank-create");
  await page.waitForSelector(".submitted-answer p");
  assert.equal(requests, 3);
  assert.equal(reviews, 3);
  console.log("PASS topic picker, generated email/essay/speaking, recall, hidden answers, review and cache");
}
