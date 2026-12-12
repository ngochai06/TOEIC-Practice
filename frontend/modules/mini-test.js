import { readAttempts, saveAttempt } from "../storage.js";
import { attachReview } from "./inline-coach.js";
import { miniTests } from "../data/mini-tests.js";
import { withFullTestTiming } from "../data/full-tests.js";
import { formatClock, remainingSeconds } from "./clock.js";
import { byId, element, read, storageKey } from "./common.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { initPronunciation } from "./pronunciation.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { renderExamHistory, storeExamSummary } from "./exam-history.js";

const phaseLabels = {
  opening: "Chuẩn bị vào câu",
  reading: "Đọc thông tin cho sẵn",
  question: "Nghe câu hỏi",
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
  const previous = byId("mini-previous");
  const next = byId("mini-next");
  const timer = byId("mini-timer");
  const note = byId("mini-note");
  const history = byId("mini-exam-history");
  const canRecord = microphoneAvailable();
  let exam;
  let interval;
  const preloadedImages = new Map();
  const entryKey = id => "exam-checkpoint." + id;

  function persistCheckpoint() {
    if (!exam?.set.full) return;
    const { id, round, answers, set, finished, finishedAt, pictureDeadline } = exam;
    const active = !finished && round ? {
      number: round.number, phase: round.phase, deadline: round.deadline,
      text: set.mode === "writing" && round.phase !== "opening" ? answer.value : undefined
    } : null;
    try {
      localStorage.setItem(storageKey(entryKey(set.id)), JSON.stringify({ id, finished, finishedAt, pictureDeadline, active,
        answers: answers.map(a => a && ({ text: a.text, timedOut: a.timedOut, attempted: a.attempted, savedId: a.savedId, savedAt: a.savedAt })) }));
    } catch {
      byId(finished ? "mini-save-status" : "mini-note").textContent = "Trình duyệt chưa lưu được tiến độ đề. Hãy giữ trang đang mở.";
    }
  }

  picker.replaceChildren(...miniTests.map(test => new Option(test.label, test.id)));

  function renderSetup() {
    renderExamHistory(history);
    const set = miniTests.find(test => test.id === picker.value);
    const duration = set.questions.reduce((total, task) => total + (task.prepare ?? 0) + task.respond, 0);
    const speaking = set.mode === "speaking";
    byId("mini-duration").textContent = `${set.questions.length} câu · khoảng ${Math.ceil(duration / 60)} phút làm bài`;
    if (set.full) byId("mini-duration").textContent = set.mode === "writing"
      ? "8 câu · khoảng 60 phút. 5 câu theo ảnh dùng chung 8 phút, mỗi email 10 phút và bài luận 30 phút."
      : "11 câu · mô phỏng phần thi khoảng 20 phút. Đồng hồ đếm riêng thời gian chuẩn bị và trả lời từng câu.";
    byId("mini-record-choice").hidden = !speaking;
    record.disabled = !canRecord;
    const checkpoint = set.full && read(entryKey(set.id), null);
    byId("mini-start").textContent = checkpoint?.finished ? "Xem kết quả đã lưu" : checkpoint ? "Tiếp tục đề đã lưu" : "Bắt đầu làm đề";
    byId("mini-device-note").textContent = speaking && !canRecord ? "Bạn có thể làm đề nói bằng cách tự nói thành tiếng. Ghi âm cần micro và HTTPS hoặc localhost." : "";
    if (byId("mini").hidden) return;
    for (const task of set.questions) {
      if (!task.photo || preloadedImages.has(task.photo.src)) continue;
      const image = new Image();
      image.src = task.photo.src;
      preloadedImages.set(task.photo.src, image);
    }
  }

  function renderRound() {
    const { task, phase, warning, message } = exam.round;
    const speaking = exam.set.mode === "speaking";
    const last = exam.answers.length >= exam.set.questions.length;
    byId("mini-progress").textContent = `Câu ${exam.round.number} / ${exam.set.questions.length}`;
    byId("mini-question-title").textContent = task.title;
    prompt.hidden = phase === "opening";
    byId("mini-phase").textContent = phaseLabels[phase];
    byId("mini-clock").hidden = !["reading", "prepare", "respond"].includes(phase);
    writing.hidden = speaking || phase === "opening";
    answer.disabled = phase !== "respond";
    byId("mini-speak-note").hidden = !speaking || phase !== "respond";
    byId("mini-speak-note").textContent = exam.round.capture?.recording ? "Đang ghi âm. Hãy trả lời thành tiếng." : "Hãy trả lời thành tiếng.";
    byId("mini-detail-question").hidden = !task.question || phase === "reading";
    byId("mini-skip-prep").hidden = phase !== "prepare" || exam.set.full;
    byId("mini-submit").hidden = phase !== "respond";
    previous.hidden = exam.set.id !== "full-writing" || phase !== "respond" || exam.round.number < 2 || exam.round.number > 5;
    next.hidden = phase !== "between";
    next.textContent = last ? "Xem bài mẫu" : "Bắt đầu câu sau";
    byId("mini-finish").hidden = exam.set.full ? phase !== "respond" : phase !== "between" || last;
    byId("mini-finish").textContent = exam.set.full ? "Nộp toàn bộ bài" : "Kết thúc sớm";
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
      if (photo.getAttribute("src") !== task.photo.src) {
        photo.removeAttribute("src");
        photo.src = task.photo.src;
      }
      photo.alt = task.photo.alt;
    }
    answer.value = "";
  }

  function tick() {
    const round = exam?.round;
    if (!round || !["reading", "prepare", "respond"].includes(round.phase)) return;
    const left = remainingSeconds(round.deadline);
    const formatted = formatClock(left);
    if (timer.textContent !== formatted) timer.textContent = formatted;
    if (left > 0) return;
    if (round.phase === "reading") presentQuestion(round);
    else if (round.phase === "prepare") beginResponse(round, round.deadline);
    else finishQuestion("Đã hết giờ. Câu đã được nộp.", true);
  }

  function beginResponse(round, startedAt = Date.now()) {
    round.phase = "respond";
    round.deadline = startedAt + round.task.respond * 1000;
    if (exam.set.id === "full-writing" && round.number <= 5) {
      exam.pictureDeadline ??= round.deadline;
      round.deadline = exam.pictureDeadline;
    }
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
    persistCheckpoint();
    if (exam.set.mode === "writing" && !byId("mini").hidden) answer.focus();
    tick();
  }

  function startPreparation(round) {
    round.phase = "prepare";
    round.deadline = Date.now() + round.task.prepare * 1000;
    renderRound();
    persistCheckpoint();
    tick();
  }

  function presentQuestion(round) {
    if (!round.task.repeat || !canSpeak()) return startPreparation(round);
    round.phase = "question";
    renderRound();
    persistCheckpoint();
    const text = round.task.question ?? round.task.text;
    const spoken = new SpeechSynthesisUtterance(Array(round.task.repeat).fill(text).join(" ... "));
    spoken.lang = "en-US";
    const complete = () => {
      clearTimeout(fallback);
      if (exam?.round === round && round.phase === "question") startPreparation(round);
    };
    const fallback = setTimeout(() => { window.speechSynthesis.cancel(); complete(); }, 25000);
    spoken.onend = spoken.onerror = complete;
    window.speechSynthesis.speak(spoken);
  }

  async function advance(number = exam.answers.length + 1, checkpoint) {
    const round = { task: exam.set.questions[number - 1], number, phase: "opening" };
    exam.round = round;
    renderPrompt(round.task);
    answer.value = checkpoint?.text ?? exam.answers[number - 1]?.text ?? "";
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
    if (checkpoint?.phase === "respond") {
      beginResponse(round, checkpoint.deadline - round.task.respond * 1000);
    } else if ((checkpoint?.phase === "reading" || checkpoint?.phase === "prepare") && Number.isFinite(checkpoint.deadline)) {
      Object.assign(round, { phase: checkpoint.phase, deadline: checkpoint.deadline });
      renderRound();
      tick();
    } else if (round.task.read && checkpoint?.phase !== "question") {
      round.phase = "reading";
      round.deadline = Date.now() + round.task.read * 1000;
      renderRound();
      persistCheckpoint();
      tick();
    } else if (round.task.prepare) presentQuestion(round);
    else beginResponse(round);
  }

  async function saveAnswer(result, a, i) {
    const task = result.set.questions[i];
    a.savedId ??= crypto.randomUUID();
    a.savedAt ??= Date.now();
    await saveAttempt({ id: a.savedId, savedAt: a.savedAt, mode: result.set.mode,
      ...(a.audio ? { audio: a.audio, transcript: a.transcript } : { text: a.text }),
      ...(a.feedback ? { feedback: a.feedback, reviewDetails: a.reviewDetails } : {}),
      prompt: { id: result.set.id + "-" + (i + 1), title: result.set.label + " · Câu " + (i + 1),
        kind: task.kind, text: task.text, question: task.question, photo: task.photo, instruction: task.instruction, sample: task.sample } });
  }

  async function finishQuestion(message, timedOut = false, finishAll = false, nextNumber) {
    const round = exam?.round;
    if (!round || !["opening", "reading", "question", "prepare", "respond"].includes(round.phase)) return;
    const text = round.phase === "respond" && exam.set.mode === "writing" ? answer.value.trim() : "";
    clearInterval(interval);
    round.phase = "finishing";
    renderRound();
    round.capture?.stop();
    releaseMicrophone(round.stream);
    const audio = await round.audio;
    if (exam?.round !== round) return;
    const index = round.number - 1;
    const existing = exam.answers[index];
    const submission = { text, timedOut, attempted: exam.set.mode === "speaking" && !audio?.size ? null : Boolean(text || audio?.size),
      ...(existing?.savedId ? { savedId: existing.savedId, savedAt: existing.savedAt } : {}),
      ...(audio?.size ? { audio, url: URL.createObjectURL(audio) } : {}) };
    exam.answers[index] = submission;
    if (exam.set.full) {
      const pictures = exam.set.id === "full-writing" && round.number <= 5;
      const exitPictures = pictures && (timedOut || finishAll || (nextNumber ?? round.number + 1) === 6);
      if (timedOut && pictures) {
        for (let i = 0; i < 5; i++) exam.answers[i] ??= { text: "", attempted: false, timedOut: true };
      }
      const upcoming = exitPictures ? 6 : nextNumber ?? round.number + 1;
      const finishing = finishAll || upcoming > exam.set.questions.length;
      // Commit the navigation checkpoint before waiting for an attempt write.
      exam.finished = finishing;
      if (!finishing) exam.round = { number: upcoming, phase: "opening" };
      const items = [...(exitPictures ? exam.answers.slice(0, 5).entries() : [[index, pictures ? null : submission]])]
        .filter(([, item]) => item?.text || item?.audio);
      for (const [, item] of items) {
        item.savedId ??= crypto.randomUUID();
        item.savedAt ??= Date.now();
      }
      answer.value = "";
      persistCheckpoint();
      for (const [i, item] of items) {
        try { await saveAnswer(exam, item, i); }
        catch { exam.saveFailed = true; }
      }
      if (finishing) showReview();
      else await advance(upcoming);
      return;
    }
    round.phase = "between";
    round.message = message;
    renderRound();
    if (!byId("mini").hidden) next.focus();
  }

  function showReview() {
    const list = byId("mini-results");
    exam.finished = true;
    exam.finishedAt ??= Date.now();
    byId("mini-run").hidden = true;
    byId("mini-review").hidden = false;
    byId("mini-review-count").textContent = `Đã nộp ${exam.answers.filter(Boolean).length} / ${exam.set.questions.length} câu.`;
    const save = byId("mini-save-writing");
    save.disabled = false;
    const status = byId("mini-save-status");
    status.textContent = exam.saveFailed ? "Một số câu chưa vào Bài đã lưu. Nếu còn nội dung, hãy bấm nút lưu để thử lại." : "";
    if (exam.set.full) {
      try {
        storeExamSummary({ id: exam.id, testId: exam.set.id, finishedAt: exam.finishedAt, results: exam.set.questions.map((_, index) => {
          const answer = exam.answers[index];
          return { state: !answer ? "unsubmitted" : answer.attempted === null ? "unrecorded" : answer.attempted ? "answered" : "blank",
            timedOut: Boolean(answer?.timedOut) };
        }) });
        persistCheckpoint();
      } catch {
        status.textContent = "Chưa lưu được tóm tắt phiên thi trên trình duyệt.";
      }
    }
    const result = exam;
    save.hidden = !exam.answers.some(a => a?.text || a?.audio) || !exam.saveFailed && exam.set.mode === "speaking";
    save.textContent = exam.set.mode === "writing" ? "Lưu các câu Writing" : "Thử lưu lại bản ghi";
    save.onclick = async () => {
      save.disabled = true;
      try {
        for (const [i, a] of result.answers.entries()) {
          if (!a?.text && !a?.audio) continue;
          await saveAnswer(result, a, i);
        }
        persistCheckpoint();
        if (exam === result) status.textContent = "Đã chuyển các câu trả lời vào Bài đã lưu.";
      } catch {
        if (exam === result) { save.disabled = false; status.textContent = "Chưa lưu hết các câu. Bấm lưu để thử lại."; }
      }
    };
    const unanswered = [];
    const timeouts = [];
    const unrecorded = [];
    const weak = new Map();
    exam.set.questions.forEach((task, i) => {
      const a = exam.answers[i];
      if (!a || a.attempted === false) unanswered.push(i + 1);
      if (a?.timedOut) timeouts.push(i + 1);
      if (a?.attempted === null) unrecorded.push(i + 1);
      if (!a || a.attempted === false || a.timedOut && exam.set.mode === "writing") weak.set(task.title, (weak.get(task.title) || 0) + 1);
    });
    const first = [...weak].sort((a,b) => b[1] - a[1])[0]?.[0];
    byId("mini-review-advice").textContent = [
      "Câu bỏ trống: " + (unanswered.join(", ") || "0"),
      "Câu hết giờ: " + (timeouts.join(", ") || "0"),
      unrecorded.length ? "Tự nói, chưa có bản ghi: " + unrecorded.join(", ") : "",
      first ? "Ưu tiên luyện lại: " + first + "." : "Đối chiếu bài mẫu và các tiêu chí dưới mỗi câu."
    ].filter(Boolean).join(" · ");
    list.replaceChildren(...exam.set.questions.map((task, index) => {
      const submission = exam.answers[index];
      const details = element("details");
      details.open = first ? task.title === first && !exam.set.questions.slice(0, index).some(q => q.title === first) : index === 0;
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
      if (submission?.text || submission?.audio) {
        const panel = element("section", undefined, "coach-panel");
        details.append(panel);
        submission.coach = attachReview(panel, { mode: result.set.mode, prompt: task,
          writing: () => submission.text, audio: () => submission.audio, initial: { ...submission, id: submission.savedId },
          async onReviewed(notes) {
            Object.assign(submission, notes);
            if (submission.savedId) await saveAnswer(result, submission, index);
          }
        });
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
  byId("mini-start").onclick = async () => {
    if (exam) return;
    const set = withFullTestTiming(miniTests.find(test => test.id === picker.value));
    const stored = set.full ? read(entryKey(set.id), null) : null;
    const checkpoint = Array.isArray(stored?.answers) && stored.answers.length <= set.questions.length &&
      (stored.finished || Number.isInteger(stored.active?.number) && stored.active.number >= 1 && stored.active.number <= set.questions.length) ? stored : null;
    exam = { id: checkpoint?.id ?? crypto.randomUUID(), set, answers: checkpoint?.answers ?? [],
      finishedAt: checkpoint?.finishedAt, pictureDeadline: checkpoint?.pictureDeadline,
      useMic: set.mode === "speaking" && canRecord && record.checked };
    byId("mini-setup").hidden = true;
    byId("mini-run").hidden = false;
    if (checkpoint?.answers.some(item => item?.savedId)) {
      const active = exam;
      const saved = await readAttempts().catch(() => []);
      if (exam !== active) return;
      for (const a of exam.answers) {
        const item = a?.savedId && saved.find(item => item.id === a.savedId);
        if (item?.audio?.size) Object.assign(a, { audio: item.audio, url: URL.createObjectURL(item.audio) });
        if (item?.audioDeleted) a.audioDeleted = true;
        if (item?.feedback) Object.assign(a, { feedback: item.feedback, reviewDetails: item.reviewDetails, transcript: item.transcript });
        if (a?.savedId && !item) exam.saveFailed = true;
      }
    }
    if (checkpoint?.finished) showReview();
    else advance(checkpoint?.active?.number ?? exam.answers.length + 1, checkpoint?.active);
  };
  answer.addEventListener("input", persistCheckpoint);
  previous.onclick = () => finishQuestion("", false, false, exam.round.number - 1);
  byId("mini-skip-prep").onclick = () => { if (exam.round.phase === "prepare") beginResponse(exam.round); };
  byId("mini-submit").onclick = () => finishQuestion("Đã nộp câu.");
  next.onclick = () => {
    if (exam.round.phase !== "between") return;
    if (exam.answers.length === exam.set.questions.length) showReview();
    else advance();
  };
  byId("mini-finish").onclick = () => {
    if (!exam.set.full) return showReview();
    if (window.confirm("Nộp bài ngay và xem kết quả các câu đã làm?")) finishQuestion("Đã nộp bài.", false, true);
  };
  byId("mini-restart").onclick = () => {
    stopPlayback();
    byId("mini-results").replaceChildren();
    exam.answers.filter(Boolean).forEach(submission => {
      submission.pronunciation?.reset();
      submission.coach?.dispose();
      if (submission.url) URL.revokeObjectURL(submission.url);
    });
    if (exam.set.full) {
      try { localStorage.removeItem(storageKey(entryKey(exam.set.id))); } catch { /* The saved attempts remain in history. */ }
    }
    exam = undefined;
    byId("mini-review").hidden = true;
    byId("mini-setup").hidden = false;
    renderSetup();
    picker.focus();
  };
  document.addEventListener("visibilitychange", tick);
  window.addEventListener("learning-synced", () => renderExamHistory(history));
  renderSetup();
  return {
    selectSet(id) {
      if (!miniTests.some(test => test.id === id)) return;
      if (exam?.finished && exam.set.id !== id) byId("mini-restart").click();
      if (exam) return;
      picker.value = id;
      renderSetup();
    },
    leave(pageClosing = false) {
      stopPlayback();
      if (pageClosing && exam?.set.full) { persistCheckpoint(); return; }
      if (exam && !exam.finished) finishQuestion("Đã nộp câu khi bạn rời mục đề mini.", false, exam.set.full);
    }
  };
}
