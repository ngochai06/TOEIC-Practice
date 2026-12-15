import assert from "node:assert/strict";
import { buildExam } from "../frontend/modules/lr-exam-model.js";

export async function checkExams(browser, url) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", d => d.accept());
  page.setDefaultTimeout(7000);
  await page.clock.install();
  await page.addInitScript(() => {
    window.spoken = [];
    speechSynthesis.speak = u => { window.spoken.push(u.text); u.onstart?.(); window.finishLine = () => u.onend?.(); };
  });
  const click = s => page.locator(s).click();
  const visible = s => page.waitForSelector(s);
  try {
    await page.goto(url + "/study.html#lr");
    await click('#lr [href="#lr/exams"]');
    await visible(".exam-list");
    assert.equal(await page.locator(".exam-row").count(), 5);
    await click('[href="#lr/exams/1"]');
    await click("#exam-flexible");
    await click(".exam-start");
    await visible(".lr-blind");
    assert.ok(await page.evaluate(() => window.spoken.length > 0));
    assert.equal(await page.locator(".lr-script,.lr-explain,.lr-player select").count(), 0);
    await click(".exam-flag");
    await page.locator(".lr-choices label").first().click();
    await page.reload();
    await visible(".exam-flag[aria-pressed=true]");
    assert.equal(await page.locator(".lr-choices input:checked").count(), 1);
    await click(".exam-nav summary");
    assert.equal(await page.locator(".exam-cell").count(), 100);
    await click(".exam-cell.marked");
    const answers = buildExam(1).questions.map(q => q.order.indexOf(0));
    for (const offset of [0, 100]) {
      await visible(".lr-question");
      const end = await page.evaluate(({ offset, answers }) => {
        let n = offset;
        do {
          if (document.documentElement.scrollWidth > innerWidth) throw Error("Overflow at " + n);
          for (const field of document.querySelectorAll(".lr-question")) {
            field.querySelectorAll("input")[answers[n++]].click();
          }
          const next = document.querySelector(".exam-next");
          if (!next) break;
          next.click();
        } while (n < offset + 100);
        return n;
      }, { offset, answers });
      assert.equal(end, offset + 100);
      await click(".exam-finish");
    }
    await visible(".exam-intro");
    assert.match(await page.textContent(".exam-intro"), /200\/200/);
    await page.locator(".exam-row").first().click();
    await visible(".lr-script[open]");
    await visible(".lr-explain");
    assert.equal(await page.locator(".lr-choices input:enabled").count(), 0);
    await page.goto(url + "/study.html#lr/exams/2");
    await click(".exam-start");
    await page.waitForSelector(".exam-cue", { state: "attached" });
    assert.equal(await page.isDisabled("#lr-play"), true);
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.finishLine());
      await page.clock.fastForward(550);
    }
    await page.reload();
    await visible(".exam-cue");
    assert.equal(await page.evaluate(() => window.spoken.length), 0);
    await page.clock.fastForward(9200);
    await page.waitForFunction(() => window.spoken.length === 1);
    assert.match(await page.locator(".lr-question legend small").textContent(), /Câu 2/);
    await page.clock.fastForward(45 * 60000 + 1500);
    await visible(".exam-finish");
    assert.match(await page.textContent(".exam-bar"), /Reading/);
    assert.equal(await page.locator(".exam-cell").first().textContent(), "101");
    await page.clock.fastForward(75 * 60000);
    await visible(".exam-intro");
    assert.match(await page.textContent(".exam-intro"), /200 câu bỏ trống/);
    await page.locator(".exam-row").first().click();
    await visible(".lr-explain");
    assert.match(await page.textContent(".lr-explain"), /Bỏ trống/);
    assert.deepEqual(errors, []);
    console.log("PASS LR full 200-question mock, flags, reload, two deadlines and review");
  } finally {
    await context.close();
  }
}
