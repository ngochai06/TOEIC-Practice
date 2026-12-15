import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { once } from "node:events";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";

const customModule = process.env.TOEIC_PLAYWRIGHT_MODULE;
const { chromium } = await import(customModule ? pathToFileURL(customModule).href : "playwright");
const baseUrl = process.env.TOEIC_TEST_URL ? new URL(process.env.TOEIC_TEST_URL) : null;
if (baseUrl && (baseUrl.protocol !== "http:" || baseUrl.hostname !== "127.0.0.1" || !baseUrl.port)) {
  throw new Error("TOEIC_TEST_URL must be an isolated HTTP server on 127.0.0.1 with an explicit port");
}
const server = !baseUrl && spawn(process.execPath, ["backend/server.mjs"], { env: { ...process.env,
  DATABASE_PATH: ":memory:", HOST: "127.0.0.1", PORT: "0", PUBLIC_ORIGIN: "", GROQ_API_KEY: "", AZURE_SPEECH_KEY: "" },
  stdio: ["ignore", "pipe", "inherit"] });
let browser;
try {
  const url = baseUrl?.origin ?? await new Promise((resolve, reject) => {
    let stdout = "";
    const timeout = setTimeout(() => reject(new Error("Local server did not start")), 10000);
    server.on("error", reject);
    server.on("exit", code => reject(new Error(`Server exited ${code}`)));
    server.stdout.on("data", chunk => {
      stdout += chunk;
      const address = stdout.match(/http:\/\/127\.0\.0\.1:\d+(?=\s)/)?.[0];
      if (address) { clearTimeout(timeout); resolve(address); }
    });
  });
  assert.deepEqual(await (await fetch(url + "/api/health")).json(), { status: "ok" });
  browser = await chromium.launch({ executablePath: process.env.TOEIC_CHROMIUM, headless: true,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 }, timezoneId: "Asia/Ho_Chi_Minh", permissions: ["microphone"] });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  const screenshotFolder = process.env.TOEIC_SCREENSHOTS;
  if (screenshotFolder) await mkdir(screenshotFolder, { recursive: true });
  const screenshot = (name, target = page) => screenshotFolder ? target.screenshot({ path: join(screenshotFolder, name + ".jpg"), quality: 86 }) : null;
  const open = pathname => page.goto(url + pathname);
  const visible = selector => page.locator(selector).waitFor({ state: "visible" });
  const checkText = (selector, substring) => page.waitForFunction(([s, text]) => document.querySelector(s)?.textContent.includes(text), [selector, substring]);
  const fill = (selector, value) => page.locator(selector).fill(value);
  const click = selector => page.locator(selector).click();
  const credentials = { email: `learner-${randomUUID().slice(0, 8)}@example.test`, password: "Disposable browser test 2026!" };

  await open("/study.html#account");
  async function authenticate(action) {
    await visible("#account-auth");
    await fill("#account-email", credentials.email);
    await fill("#account-password", credentials.password);
    await click(`#account-auth button[value='${action}']`);
    await visible("#account-profile");
  }
  await authenticate("register");
  await page.locator("#account-level").selectOption("B1");
  await fill("#account-exam", new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10));
  await page.locator("#account-focus").selectOption("writing");
  await fill("#account-speaking-target", "130");
  await fill("#account-writing-target", "150");
  await page.locator("#account-daily-minutes").selectOption("5");
  await click("#account-profile button[type=submit]");
  await checkText("#account-message", "Đã lưu lộ trình");
  await open("/");
  await checkText("#today-agenda-title", "5 phút");
  for (const minutes of [15, 30, 5]) {
    await click(`[data-budget='${minutes}']`);
    await checkText("#today-agenda-title", `${minutes} phút`);
  }
  await screenshot("toeic-dashboard-desktop");
  await open("/study.html#words/today");
  const mark = page.locator(".word-list-mark").first();
  await mark.waitFor();
  const term = await mark.getAttribute("data-term");
  await mark.click();
  const plan = await page.request.get(url + "/api/learning/today").then(response => response.json());
  assert.equal(plan.plan.assignments.find(item => item.term === term)?.done, true);
  assert.equal(plan.reviewSchedule.find(item => item.term === term)?.stage, 0);
  await open("/study.html#words");
  await fill("#word-list-search", "invoice");
  const invoice = page.locator(".word-list-row").filter({ has: page.getByText("invoice", { exact: true }) });
  await invoice.getByText("Cách dùng", { exact: true }).click();
  assert.match(await invoice.innerText(), /issue an invoice/);
  console.log("PASS account, goals, lessons and vocabulary progress");

  await open("/practice.html?prompt=w1&start=1");
  const writing = "Dear Ms. Brooks,\n\nPlease confirmation the date. I can attend on Friday afternoon.\n\nBest,\nSam";
  await fill("#writing-response", writing);
  await page.reload();
  await checkText("#phase-label", "Đang viết");
  assert.equal(await page.locator("#writing-response").inputValue(), writing);
  await click("#main-action");
  await checkText("#main-action", "Lưu bài");
  await click("#main-action");
  await checkText("#practice-message", "Đã lưu bài");
  await open("/study.html#notebook");
  await visible("#notebook-start");
  await page.locator("#notebook-category").selectOption("word-form");
  await checkText("#notebook-detail", "Dạng từ");
  await screenshot("toeic-notebook-categories");
  await click("#notebook-start");
  await fill("#notebook-answer", "confirmation");
  await click("#notebook-practice button[type=submit]");
  await checkText("#notebook-feedback", "Chính xác");
  console.log("PASS writing recovery, history and personalized mistake review");

  await open("/practice.html?mode=writing");
  await page.locator("#task-select").selectOption("essay");
  const blankSynced = Promise.withResolvers();
  const releaseAcknowledgment = Promise.withResolvers();
  let intercepted = false;
  const syncRoute = "**/api/learning/records*";
  async function delayBlankAcknowledgment(route) {
    const item = route.request().method() === "PUT" ? route.request().postDataJSON() : null;
    if (intercepted || item?.kind !== "draft" || item.payload?.text !== "") return route.continue();
    intercepted = true;
    try {
      const first = await route.fetch();
      assert.equal(first.status(), 200);
      blankSynced.resolve();
      await releaseAcknowledgment.promise;
      await route.fulfill({ response: first }).catch(() => {});
    } catch (error) { blankSynced.reject(error); }
  }
  await page.route(syncRoute, delayBlankAcknowledgment);
  await click("#main-action");
  await Promise.race([blankSynced.promise, new Promise((_, reject) => {
    setTimeout(() => reject(new Error("The initial blank draft did not arrive at the server")), 10000).unref();
  })]);
  await click("#essay-guide summary");
  await page.getByLabel("Thân bài 2", { exact: false }).fill("Training also helps coworkers share what they learn.");
  await page.reload();
  releaseAcknowledgment.resolve();
  await page.unroute(syncRoute, delayBlankAcknowledgment);
  await checkText("#phase-label", "Đang viết");
  assert.equal(await page.getByLabel("Thân bài 2", { exact: false }).inputValue(), "Training also helps coworkers share what they learn.");
  assert.equal(await page.locator("#writing-response").inputValue(), "Training also helps coworkers share what they learn.");
  console.log("PASS guided essay paragraph and canonical draft recovery");

  await open("/study.html#mini/full-writing");
  await click("#mini-start");
  const first = "A man is opening a box while his colleague checks a clipboard.";
  await fill("#mini-answer", first);
  await click("#mini-submit");
  await checkText("#mini-progress", "2 / 8");
  const second = "The headphones are next to the notebook.";
  await fill("#mini-answer", second);
  await page.reload();
  await checkText("#mini-start", "Tiếp tục");
  await click("#mini-start");
  await checkText("#mini-progress", "2 / 8");
  assert.equal(await page.locator("#mini-answer").inputValue(), second);
  await click("#mini-previous");
  assert.equal(await page.locator("#mini-answer").inputValue(), first);
  await page.setViewportSize({ width: 810, height: 1080 });
  await page.locator("#mini-photo").evaluate(async image => {
    await image.decode();
    if (!image.currentSrc.endsWith("/office-supply-room.jpg")) throw new Error("Wrong photo for the first Writing task");
  });
  await screenshot("toeic-exam-tablet");
  await click("#mini-finish");
  await visible("#mini-review");
  await page.reload();
  await click("#mini-start");
  await checkText("#mini-results", second);
  console.log("PASS full Writing checkpoint, shared picture section and result recovery");

  await page.route("**/api/status", route => route.fulfill({ json: { configured: true } }));
  await page.route("**/api/transcribe", route => route.fulfill({ json: { text: "Two coworkers are standing by a counter." } }));
  await page.route("**/api/review", route => route.fulfill({ json: { text: JSON.stringify({
    feedback: "Fixture: your opening sentence establishes the setting.", practice: null
  }) } }));
  await open("/practice.html?prompt=s-picture-supply");
  await visible("#prompt-body img");
  await page.locator("#preparation-mode").selectOption("flexible");
  await click("#main-action");
  await checkText("#main-action", "Bắt đầu nói ngay");
  assert.equal(await page.locator("#timer-progress").isHidden(), true);
  await click("#main-action");
  await checkText("#phase-label", "Đang ghi âm");
  await new Promise(resolve => setTimeout(resolve, 650));
  await click("#main-action");
  await visible("#recording-preview");
  await click("#answer-review .translation-hint summary");
  await fill("#answer-review textarea", "Well, I think I think um we are ready.");
  await checkText("#answer-review .voice-flow", "i think");
  assert.deepEqual(await page.locator("#answer-review .flow-grid strong").allTextContents(), ["9", "—", "2", "1"]);
  await fill("#answer-review textarea", "");
  await page.getByRole("button", { name: "Nhận xét bài nói", exact: true }).click();
  await checkText("#answer-review", "Fixture: your opening sentence");
  await page.getByRole("button", { name: "Thử lại sau góp ý" }).click();
  const retake = page.locator(".retry-answer:not([hidden])");
  await retake.waitFor();
  await retake.getByRole("button", { name: "Ghi âm lần hai" }).click();
  const stop = retake.getByRole("button", { name: "Dừng ghi âm" });
  await stop.waitFor();
  await new Promise(resolve => setTimeout(resolve, 650));
  await stop.click();
  await retake.getByRole("button", { name: "Nhận xét bài nói", exact: true }).click();
  await checkText(".retry-answer:not([hidden])", "Đã lưu lần thử lại");
  await click("#main-action");
  await checkText("#practice-message", "Đã lưu bài");
  await click("#open-history");
  const recording = page.locator(".history-item").filter({ hasText: "Office supply room" }).first();
  await recording.locator("summary").first().click();
  await recording.getByRole("button", { name: "Xóa bản ghi âm" }).click();
  await checkText("#history-message", "Đã xóa bản ghi âm");
  await click("#erase-recordings");
  await checkText("#history-message", "Đã xóa mọi bản ghi âm");
  console.log("PASS Speaking synthetic microphone, feedback/retake UI with provider fixtures, and recording deletion");

  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/study.html#library", "/study.html#news", "/study.html#stories", "/practice.html?prompt=w-picture-supply"]) {
    await open(path);
    await page.locator(".account-menu").waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, path);
  }
  await visible("#prompt-body img");
  await screenshot("toeic-writing-mobile");

  await click(".account-chip");
  await click("#account-logout");
  await page.locator(".account-menu").waitFor({ state: "detached" });
  await visible("#account-link");
  await open("/practice.html?view=history");
  await visible("#history-view");
  assert.equal(await page.locator(".history-item").count(), 0);
  await open("/study.html#account");
  await authenticate("login");
  assert.equal(await page.locator("#account-writing-target").inputValue(), "150");
  await open("/practice.html?view=history");
  await checkText("#history-list", "A training workshop");
  const secondDevice = await browser.newContext({ timezoneId: "Asia/Ho_Chi_Minh" });
  const signedIn = await secondDevice.request.post(url + "/api/learning/login", { data: credentials });
  assert.equal(signedIn.status(), 200);
  const remote = await secondDevice.newPage();
  await remote.goto(url + "/practice.html?view=history");
  await remote.locator(".history-item").filter({ hasText: "A training workshop" }).waitFor();
  assert.equal(await remote.locator(".history-item").filter({ hasText: "Office supply room" }).count(), 0);
  await remote.goto(url + "/study.html#mini/full-writing");
  const examHistory = remote.locator("#mini-exam-history summary").filter({ hasText: "Writing" });
  await examHistory.click();
  await screenshot("toeic-synced-exam-history", remote);
  const oldUser = await page.request.get(url + "/api/learning/session").then(response => response.json()).then(session => session.user);
  await open("/study.html#account");
  await click("#account-data-controls summary");
  await fill("#account-clear-learning input", credentials.password);
  await click("#account-clear-learning button");
  await checkText("#account-message", "Đã xóa dữ liệu học");
  const account = await page.request.get(url + "/api/learning/session").then(response => response.json());
  assert.equal(account.user.id, oldUser.id);
  assert.equal(account.user.generation, 1);
  assert.equal(account.profile, null);
  assert.equal((await secondDevice.request.get(url + "/api/learning/today")).status(), 401);
  assert.equal((await page.request.get(url + "/api/learning/today")).status(), 409);
  assert.equal(await page.evaluate(id => Object.keys(localStorage).some(key => key.startsWith(`toeic.account.${id}.`)), oldUser.id), false);
  assert.equal(await page.evaluate(async id => (await indexedDB.databases()).some(db => db.name === `toeic-practice-room-${id}`), oldUser.id), false);
  await open("/practice.html?view=history");
  await checkText("#history-list", "Chưa có bài đã lưu");
  await secondDevice.close();
  const storageDevice = await browser.newContext();
  const storagePage = await storageDevice.newPage();
  await storagePage.goto(url + "/api/health");
  await storagePage.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open("toeic-practice-room", 4);
    open.onupgradeneeded = () => open.result.createObjectStore("attempts", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("attempts", "readwrite");
      tx.objectStore("attempts").put({ id: "legacy", savedAt: Date.now(), mode: "writing", text: "An older saved answer." });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  await storagePage.goto(url);
  await storagePage.waitForFunction(() => document.getElementById("weekly-count").textContent.includes("1 bài viết"));
  assert.equal(await storagePage.locator("#today-history-status").isHidden(), true);
  await storageDevice.close();

  const examDevice = await browser.newContext();
  const examPage = await examDevice.newPage();
  await examPage.addInitScript(() => {
    window.testSpokenQuestions = [];
    if (window.speechSynthesis) window.speechSynthesis.speak = utterance => {
      window.testSpokenQuestions.push(utterance.text);
      setTimeout(() => utterance.onend?.(), 100);
    };
  });
  await examPage.clock.install();
  const examText = (selector, text) => examPage.waitForFunction(([s, value]) => document.querySelector(s)?.textContent.includes(value), [selector, text]);
  const timer = async (phase, seconds) => {
    await examText("#mini-phase", phase);
    await examPage.clock.fastForward(seconds * 1000 + 200);
  };
  await examPage.goto(url + "/study.html#mini/full-speaking");
  await examPage.locator("#mini-record").uncheck();
  await examPage.locator("#mini-start").click();
  const prepare = [45, 45, 45, 45, 3, 3, 3, 3, 3, 3, 45];
  const speak = [45, 45, 30, 30, 15, 15, 30, 15, 15, 30, 60];
  for (let index = 0; index < speak.length; index++) {
    await examText("#mini-progress", `${index + 1} / 11`);
    assert.equal(await examPage.locator("#mini-review").isHidden(), true);
    assert.equal(await examPage.locator("#mini-skip-prep").isHidden(), true);
    if (index === 7) {
      await examText("#mini-phase", "Đọc thông tin cho sẵn");
      assert.equal(await examPage.locator("#mini-detail-question").isHidden(), true);
      await timer("Đọc thông tin cho sẵn", 45);
    }
    await timer("Thời gian chuẩn bị", prepare[index]);
    await timer("Thời gian trả lời", speak[index]);
  }
  await examText("#mini-review-count", "11 / 11");
  const spoken = await examPage.evaluate(() => window.testSpokenQuestions);
  assert.equal(spoken.length, 6);
  assert.equal(spoken.at(-1).split(" ... ").length, 2);

  await examPage.goto(url + "/study.html?exam=writing#mini/full-writing");
  await examPage.locator("#mini-start").click();
  for (let number = 1; number <= 8; number++) {
    await examText("#mini-progress", `${number} / 8`);
    assert.equal(await examPage.locator("#mini-review").isHidden(), true);
    await examPage.locator("#mini-answer").fill(`Fixture answer for question ${number}.`);
    if (number < 5) await examPage.locator("#mini-submit").click();
    else await timer("Thời gian trả lời", { 5: 480, 6: 600, 7: 600, 8: 1800 }[number]);
  }
  await examText("#mini-review-count", "8 / 8");
  await examText("#mini-review-advice", "5, 6, 7, 8");
  await examText("#mini-results", "Fixture answer for question 8.");
  await examDevice.close();

  const courseDevice = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["microphone"] });
  const course = await courseDevice.newPage();
  course.setDefaultTimeout(7000);
  course.on("pageerror", error => errors.push(error.message));
  const courseText = (selector, text) => course.waitForFunction(([s, value]) =>
    document.querySelector(s)?.textContent.includes(value), [selector, text]);
  await course.addInitScript(() => {
    window.spokenModels = [];
    window.speechSynthesis.speak = utterance => {
      window.spokenModels.push(utterance.text);
      window.lastRate = utterance.rate;
      window.lastLanguage = utterance.lang;
      if (window.spokenModels.length === 1 && performance.getEntriesByType("navigation")[0]?.type === "reload") {
        utterance.onerror({ error: "not-allowed" });
      }
    };
  });
  await course.goto(url + "/");
  await courseText("#course-percent", "0%");
  await course.click("#course-start");
  await courseText("#type-meaning", "việc đào tạo");
  assert.equal(await course.inputValue("#type-mode"), "translate");
  assert.equal(await course.textContent("#type-model"), "___");
  assert.deepEqual(await course.evaluate(() => window.spokenModels), ["training"]);
  await course.fill("#type-answer", "train");
  await course.press("#type-answer", "Enter");
  await courseText("#type-status", "thứ 1");
  await course.keyboard.press("Alt");
  await courseText("#type-model", "training");
  assert.deepEqual(await course.evaluate(() => window.spokenModels), ["training"]);
  const { sentenceLessons } = await import("../frontend/data/sentence-lessons.js");
  for (let i = 0; i < 9; i++) {
    await courseText("#type-counter", (i + 1) + " / 9");
    const { en: model, vi } = sentenceLessons[0].items[i];
    await courseText("#type-meaning", vi);
    if (i > 0) assert.ok(!(await course.textContent("#type-model")).includes(model));
    if (i === 1) {
      await courseText("#type-voice", "Chạm vào ô trả lời");
      await course.click("#type-answer");
      assert.deepEqual(await course.evaluate(() => window.spokenModels), [model, model]);
    }
    const spoken = await course.evaluate(() => window.spokenModels);
    assert.equal(spoken.at(-1), model);
    assert.match(await course.evaluate(() => window.lastLanguage), /^en\b/i);
    assert.equal(spoken.length, i + 1);
    await course.fill("#type-answer", model);
    await course.press("#type-answer", "Enter");
    await courseText("#type-status", "Chính xác");
    assert.deepEqual(await course.evaluate(() => window.spokenModels), spoken);
    await course.press("#type-answer", "Enter");
    if (i === 0) await course.reload();
  }
  await course.click("#call-record");
  await courseText("#call-record", "Dừng");
  await courseText("#call-timer", "00:29");
  await course.click("#call-record");
  await course.waitForSelector("#call-preview");
  await course.locator("#call-preview").evaluate(audio => audio.play());
  await course.click("#output-save");
  const reply = "Our team has a training session. Can we move the delivery to Friday?";
  await course.fill("#mail-answer", reply);
  await course.locator("#mail-checklist input").first().check();
  await course.reload();
  assert.equal(await course.inputValue("#mail-answer"), reply);
  assert.ok(await course.locator("#mail-checklist input").first().isChecked());
  await course.click("#output-save");
  await courseText("#course-work", "Đã hoàn thành chủ đề");
  await course.click("#course-work button");
  await course.click("#type-slow");
  assert.ok(Math.abs(await course.evaluate(() => window.lastRate) - 0.65) < 1e-6);
  await course.keyboard.press("Control");
  assert.equal(await course.evaluate(() => window.lastRate), 1);
  await course.fill("#type-answer", "training");
  await course.press("#type-answer", "Enter");
  await course.press("#type-answer", "Enter");
  await courseText("#course-work", "Đã hoàn thành chủ đề");
  assert.equal(await course.locator("#course-work button").count(), 0);
  await course.goto(url + "/");
  await courseText("#lesson-catalog a", "100%");
  await courseText("#streak", "1");
  assert.equal(await course.locator("#lesson-catalog a").count(), 4);
  assert.ok((await course.getAttribute("#course-start", "href")).includes("customers"));
  await course.goto(url + "/practice.html?view=history");
  await courseText("#history-list", "An office equipment delivery");
  await courseText("#history-list", "Đổi lịch giao hàng");
  await course.goto(url + "/study.html#typing/customers/speaking");
  await course.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new Error("Denied"); }; });
  await course.click("#call-record");
  await course.fill("#course-reviewer textarea", "We can send a replacement.");
  await course.click("#output-save");
  await courseText("#output-message", "742");
  const { checkTypingBank } = await import("./typing-bank.mjs");
  await checkTypingBank(course, url);
  await courseDevice.close();
  const { checkLR } = await import("./lr-browser.mjs");
  await checkLR(browser, url);
  const { checkExams } = await import("./lr-exams-browser.mjs");
  await checkExams(browser, url);
  console.log("PASS typing, recall, microphone playback, email drafts, review, streak, history and denied microphone");
  assert.deepEqual(errors, []);
  console.log("PASS mobile routes, logout, guest isolation, login and Writing sync in a fresh browser context");
  console.log("PASS account learning-data reset, stale device revocation, local storage purge and empty history");
  console.log("PASS real IndexedDB v4 and a legacy Writing attempt on the dashboard");
  console.log("PASS full Speaking 11/11 and Writing 8/8 with an accelerated browser clock");
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
}
