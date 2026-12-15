import assert from "node:assert/strict";

export async function checkLR(browser, url) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(7000);
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    window.lines = [];
    speechSynthesis.speak = u => {
      window.lines.push({ text: u.text, rate: u.rate });
      u.onstart?.();
      setTimeout(() => u.onend?.(), 10);
    };
  });
  const click = selector => page.locator(selector).click();
  const visible = selector => page.waitForSelector(selector);
  const pick = async (mode, wrong = false) => {
    const answers = await page.evaluate(mode => {
      const run = JSON.parse(localStorage.getItem("toeic.study.lr-run." + mode));
      return run.blocks[run.index].items.map(i => i.order);
    }, mode);
    for (const [i, order] of answers.entries()) {
      await page.locator(".lr-question").nth(i).locator("label").nth(order.indexOf(wrong && !i ? 1 : 0)).click();
    }
  };
  try {
    await page.goto(url + "/");
    await click("#lr-today");
    await visible(".lr-banner");
    assert.equal(await page.locator(".lr-part").count(), 7);
    await click('.lr-part[href="#lr/2"]');
    await visible(".lr-blind");
    assert.equal(await page.locator(".lr-blind label").count(), 3);
    assert.ok(await page.isDisabled(".lr-footer button"));
    await page.waitForFunction(() => window.lines.length === 4);
    await page.selectOption(".lr-player select", "0.75");
    await page.waitForFunction(() => window.lines.at(-1).rate === .75);
    await click(".lr-script summary");
    await page.waitForFunction(() => document.querySelector(".lr-message").textContent.includes("gợi ý"));
    await pick("2");
    await page.reload();
    await visible(".lr-quiz");
    assert.equal(await page.locator(".lr-choices input:checked").count(), 1);
    assert.ok(await page.locator(".lr-script").evaluate(d => d.open));
    await click(".lr-footer button");
    await visible(".lr-explain");
    assert.match(await page.textContent(".lr-explain"), /Có gợi ý/);
    await click(".lr-back");
    await click('.lr-progress a[href="#lr/retry"]');
    await visible(".lr-blind");
    await pick("retry");
    await click(".lr-footer button");
    await click(".lr-footer button");
    await visible(".lr-summary");
    assert.match(await page.textContent(".lr-summary h1"), /1 \/ 1/);
    await click(".lr-summary a");
    await click('.lr-part[href="#lr/6"]');
    await visible(".lr-doc");
    assert.equal(await page.locator(".lr-question").count(), 4);
    await pick("6", true);
    await click(".lr-footer button");
    assert.equal(await page.locator(".lr-wrong").count(), 1);
    assert.ok(!(await page.textContent(".lr-doc")).includes("____"));
    await click(".lr-back");
    await click('.lr-progress a[href="#lr/retry"]');
    await visible(".lr-doc");
    assert.equal(await page.locator(".lr-question").count(), 1);
    assert.equal((await page.textContent(".lr-doc")).match(/____/g).length, 1);
    await click(".lr-back");
    await click(".lr-feature a");
    await visible(".lr-photo");
    for (let i = 0; i < 10; i++) {
      await pick("daily");
      await click(".lr-footer button");
      await visible(".lr-explain");
      assert.equal(await page.locator(".lr-wrong").count(), 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const last = await page.textContent(".lr-footer button") === "Xem kết quả";
      await click(".lr-footer button");
      if (last) break;
    }
    await visible(".lr-summary");
    assert.match(await page.textContent(".lr-summary h1"), /10 \/ 10/);
    await page.goto(url + "/");
    await page.waitForFunction(() => document.querySelector("#streak").textContent === "1");
    await page.clock.install();
    await click("#lr-today");
    await click(".lr-race");
    await visible(".lr-time");
    await page.locator(".lr-sprint .lr-choices button").first().click();
    await page.clock.fastForward(61000);
    await visible(".lr-sprint details");
    assert.match(await page.textContent(".lr-sprint"), /Đã trả lời 1 câu/);
    await click(".lr-sprint .button");
    await visible(".lr-time");
    await click(".lr-back");
    await page.clock.fastForward(62000);
    assert.equal(await page.locator(".lr-sprint").count(), 0);
    await visible(".lr-banner");
    assert.deepEqual(errors, []);
    console.log("PASS LR audio, hints, reload, per-question retry, full daily challenge and streak");
  } finally { await context.close(); }
}
