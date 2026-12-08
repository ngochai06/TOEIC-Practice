import { miniTests } from "../data/mini-tests.js";
import { formatClock, remainingSeconds } from "./clock.js";
import { byId, element } from "./common.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { initPronunciation } from "./pronunciation.js";
import { canSpeak, speakEnglish } from "./speech.js";

const phaseLabels = {
  opening: "Chuẩn bị vào câu",
  prepare: "Thời gian chuẩn bị",
  respond: "Thời gian trả lời",
  finishing: "Đang nộp câu",
  between: "Đã nộp câu"
};

export function initMiniTest() {
  const picker = byId("mini-set");
  const record = byId("mini-record");
  const prompt = byId("mini-prompt");
  const writing = byId("mini-writing");
  const answer = byId("mini-answer");
  const next = byId("mini-next");
  const timer = byId("mini-timer");
  const note = byId("mini-note");
  const canRecord = microphoneAvailable();
  let exam;
  let interval;

  picker.replaceChildren(...miniTests.map(test => new Option(test.label, test.id)));

  function renderSetup() {
    const set = miniTests.find(test => test.id === picker.value);
    const duration = set.questions.reduce((total, task) => total + (task.prepare ?? 0) + task.respond, 0);
    const speaking = set.mode === "speaking";
    byId("mini-duration").textContent = `${set.questions.length} câu · khoảng ${Math.ceil(duration / 60)} phút làm bài`;
    byId("mini-record-choice").hidden = !speaking;
    record.disabled = !canRecord;
    byId("mini-device-note").textContent = speaking && !canRecord ? "Bạn có thể làm đề nói bằng cách tự nói thành tiếng. Ghi âm cần micro và HTTPS hoặc localhost." : "";
  }

  function renderRound() {
    const { task, phase, warning, message } = exam.round;
    const speaking = exam.set.mode === "speaking";
    const last = exam.answers.length >= exam.set.questions.length;
    byId("mini-progress").textContent = `Câu ${exam.round.number} / ${exam.set.questions.length}`;
    byId("mini-question-title").textContent = task.title;
    prompt.hidden = phase === "opening";
    byId("mini-phase").textContent = phaseLabels[phase];
    byId("mini-clock").hidden = !["prepare", "respond"].includes(phase);
    writing.hidden = speaking || phase === "opening";
    answer.disabled = phase !== "respond";
    byId("mini-speak-note").hidden = !speaking || phase !== "respond";
    byId("mini-speak-note").textContent = exam.round.capture?.recording ? "Đang ghi âm. Hãy trả lời thành tiếng." : "Hãy trả lời thành tiếng.";
    byId("mini-skip-prep").hidden = phase !== "prepare";
    byId("mini-submit").hidden = phase !== "respond";
    next.hidden = phase !== "between";
    next.textContent = last ? "Xem bài mẫu" : "Bắt đầu câu sau";
    byId("mini-finish").hidden = phase !== "between" || last;
    note.textContent = [message, warning].filter(Boolean).join(" ");
  }

  function renderPrompt(task) {
    byId("mini-instruction").textContent = task.instruction;
    byId("mini-stimulus").textContent = task.text ?? "";
    byId("mini-detail-question").textContent = task.question || "";
    byId("mini-detail-question").hidden = !task.question;
    const photo = byId("mini-photo");
    photo.hidden = !task.photo;
    if (task.photo) {
      photo.src = task.photo.src;
      photo.alt = task.photo.alt;
    }
    answer.value = "";
  }

  function tick() {
    const round = exam?.round;
    if (!round || !["prepare", "respond"].includes(round.phase)) return;
    const left = remainingSeconds(round.deadline);
    const formatted = formatClock(left);
    if (timer.textContent !== formatted) timer.textContent = formatted;
    if (left > 0) return;
    if (round.phase === "prepare") beginResponse(round, round.deadline);
    else finishQuestion("Đã hết giờ. Câu đã được nộp.");
  }

  function beginResponse(round, startedAt = Date.now()) {
    round.phase = "respond";
    round.deadline = startedAt + round.task.respond * 1000;
    if (round.stream && remainingSeconds(round.deadline) > 0) {
      try {
        round.capture = captureAudio(round.stream);
        round.audio = round.capture.result.catch(() => {
          releaseMicrophone(round.stream);
          round.warning = "Bản ghi bị gián đoạn.";
          if (exam?.round === round) renderRound();
        });
      } catch {
        releaseMicrophone(round.stream);
        round.warning = "Không thể bắt đầu ghi âm. Bạn vẫn có thể tự nói thành tiếng.";
      }
    }
    renderRound();
    if (exam.set.mode === "writing") answer.focus();
    tick();
  }

  async function advance() {
    const number = exam.answers.length + 1;
    const round = { task: exam.set.questions[number - 1], number, phase: "opening" };
    exam.round = round;
    renderPrompt(round.task);
    renderRound();
    if (exam.useMic) {
      note.textContent = "Đang xin quyền dùng micro…";
      try {
        round.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        round.warning = "Không mở được micro. Bạn vẫn có thể tự nói thành tiếng.";
      }
      if (exam?.round !== round || round.phase !== "opening") {
        releaseMicrophone(round.stream);
        return;
      }
    }
    interval = setInterval(tick, 100);
    if (round.task.prepare) {
      round.phase = "prepare";
      round.deadline = Date.now() + round.task.prepare * 1000;
      renderRound();
      tick();
    } else beginResponse(round);
  }

  async function finishQuestion(message) {
    const round = exam?.round;
    if (!round || !["opening", "prepare", "respond"].includes(round.phase)) return;
    const text = round.phase === "respond" && exam.set.mode === "writing" ? answer.value.trim() : "";
    clearInterval(interval);
    round.phase = "finishing";
    renderRound();
    round.capture?.stop();
    releaseMicrophone(round.stream);
    const audio = await round.audio;
    if (exam?.round !== round) return;
    exam.answers.push(audio?.size ? { text, audio, url: URL.createObjectURL(audio) } : { text });
    round.phase = "between";
    round.message = message;
    renderRound();
    if (!byId("mini").hidden) next.focus();
  }

  function showReview() {
    const list = byId("mini-results");
    exam.finished = true;
    byId("mini-run").hidden = true;
    byId("mini-review").hidden = false;
    byId("mini-review-count").textContent = `Đã nộp ${exam.answers.length} / ${exam.set.questions.length} câu.`;
    list.replaceChildren(...exam.set.questions.map((task, index) => {
      const submission = exam.answers[index];
      const details = element("details");
      details.open = index === 0;
      details.append(element("summary", `${index + 1}. ${task.title}`));
      const instruction = element("p", task.instruction);
      instruction.lang = "en";
      details.append(instruction);
      if (task.photo) {
        const image = element("img");
        Object.assign(image, task.photo, { className: "mini-photo", width: 960, height: 640, loading: "lazy" });
        details.append(image);
      }
      if (task.text) {
        const stimulus = element("p", [task.text, task.question].filter(Boolean).join("\n\n"));
        stimulus.lang = "en";
        stimulus.className = "mini-copy";
        details.append(stimulus);
      }
      if (submission?.text) {
        const writing = element("p", submission.text);
        writing.className = "mini-copy";
        writing.lang = "en";
        details.append(element("h4", "Bài viết của bạn"), writing);
      }
      if (submission?.url) {
        const player = element("audio");
        player.controls = true;
        player.className = "speech-playback";
        player.src = submission.url;
        player.setAttribute("aria-label", `Nghe bài nói câu ${index + 1}`);
        player.onplay = () => window.speechSynthesis?.cancel();
        const feedback = element("div", undefined, "pronunciation");
        submission.pronunciation = initPronunciation(feedback, player);
        submission.pronunciation.setReference(task.kind === "aloud" ? task.text : "");
        const reviewVoice = () => submission.pronunciation.analyze(submission.audio);
        if (details.open) reviewVoice();
        else details.addEventListener("toggle", function analyzeWhenOpened() {
          if (!details.open) return;
          details.removeEventListener("toggle", analyzeWhenOpened);
          reviewVoice();
        });
        details.append(element("h4", "Bài nói của bạn"), player, feedback);
      }
      const sample = element("p", task.sample);
      sample.className = "mini-copy";
      sample.lang = "en";
      details.append(element("h4", "Bài mẫu"), sample);
      if (exam.set.mode === "speaking" && canSpeak()) {
        const listen = element("button", "Nghe bài mẫu");
        const feedback = element("p");
        feedback.className = "practice-note";
        feedback.setAttribute("role", "status");
        listen.className = "button subtle";
        listen.onclick = () => {
          list.querySelectorAll("audio").forEach(audio => audio.pause());
          speakEnglish(task.sample, 1, feedback);
        };
        details.append(listen, feedback);
      }
      const checks = element("ul");
      checks.append(...task.checks.map(check => element("li", check)));
      details.append(element("h4", "Tự kiểm tra"), checks);
      return details;
    }));
    byId("mini-review-heading").focus();
  }

  function stopPlayback() {
    byId("mini-results").querySelectorAll("audio").forEach(audio => audio.pause());
    window.speechSynthesis?.cancel();
  }

  picker.onchange = renderSetup;
  byId("mini-start").onclick = () => {
    if (exam) return;
    const set = miniTests.find(test => test.id === picker.value);
    exam = { set, answers: [], useMic: set.mode === "speaking" && canRecord && record.checked };
    byId("mini-setup").hidden = true;
    byId("mini-run").hidden = false;
    advance();
  };
  byId("mini-skip-prep").onclick = () => { if (exam.round.phase === "prepare") beginResponse(exam.round); };
  byId("mini-submit").onclick = () => finishQuestion("Đã nộp câu.");
  next.onclick = () => {
    if (exam.round.phase !== "between") return;
    if (exam.answers.length === exam.set.questions.length) showReview();
    else advance();
  };
  byId("mini-finish").onclick = showReview;
  byId("mini-restart").onclick = () => {
    stopPlayback();
    byId("mini-results").replaceChildren();
    exam.answers.forEach(submission => {
      submission.pronunciation?.reset();
      if (submission.url) URL.revokeObjectURL(submission.url);
    });
    exam = undefined;
    byId("mini-review").hidden = true;
    byId("mini-setup").hidden = false;
    picker.focus();
  };
  document.addEventListener("visibilitychange", tick);
  renderSetup();
  return {
    selectSet(id) {
      if (exam || !miniTests.some(test => test.id === id)) return;
      picker.value = id;
      renderSetup();
    },
    leave() {
      stopPlayback();
      finishQuestion("Đã nộp câu khi bạn rời mục đề mini.");
    }
  };
}
