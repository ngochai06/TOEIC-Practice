import { prompts } from "../prompts.js";
import { saveAttempt } from "../storage.js";
import { byId, element, read, save } from "./common.js";
import { attachReview } from "./inline-coach.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { captureWritingMistakes } from "./notebook-data.js";
import { updateLesson } from "./sentence-progress.js";
import { speakEnglish } from "./speech.js";

export function startOutput(lesson, work, mode, next) {
  const speaking = mode === "speaking";
  const seconds = lesson.seconds || 30;
  const clock = left => String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  const prompt = lesson.prompt ?? (speaking ? {
    id: "call-" + lesson.id, title: lesson.title, question: lesson.call, sample: lesson.reply,
    instruction: lesson.situation + " Trả lời cuộc gọi bằng tiếng Anh trong 30 giây."
  } : { ...prompts.writing.find(p => p.id === lesson.email.promptId), sample: lesson.email.sample });
  work.replaceChildren(byId("output-template").content.cloneNode(true));
  const status = byId("output-status");
  const submit = byId("output-save");
  const record = byId("call-record");
  const play = byId("call-play");
  const preview = byId("call-preview");
  const timer = byId("call-timer");
  const mail = byId("mail-answer");
  const reviewer = byId("course-reviewer");
  const draftKey = "sentence-mail." + lesson.id;
  let coach, disposed, busy, saving, requesting, stream, capture, interval, audio, duration, url;

  byId("output-title").textContent = speaking ? "Trả lời cuộc gọi · 30 giây" : "Phản hồi email";
  byId("output-from").textContent = speaking ? "Incoming call" : prompt.subject + " · " + prompt.sender;
  byId("output-message").textContent = speaking ? lesson.call : prompt.message;
  byId("call-controls").hidden = !speaking;
  byId("mail-controls").hidden = speaking;
  work.querySelector(".course-sample p").textContent = prompt.sample;
  submit.textContent = speaking ? "Lưu và viết email" : "Lưu và ôn lại";

  if (lesson.mode) {
    byId("output-title").textContent = speaking ? "Tự trả lời · " + seconds + " giây" :
      lesson.kind === "essay" ? "Tự viết bài luận" : "Tự viết email";
    byId("output-from").textContent = "Your task";
    byId("output-message").textContent = lesson.task;
    byId("mail-checklist").hidden = true;
    if (lesson.kind === "essay") {
      work.querySelector('label[for="mail-answer"]').textContent = "Bài luận của bạn";
      mail.placeholder = "Write your essay here…";
      mail.rows = 13;
    }
    work.querySelector(".course-sample").remove();
    submit.textContent = "Nộp bài và đối chiếu";
    timer.textContent = clock(seconds);
    status.textContent = "Trả lời theo cách của bạn. Sau khi nộp, bạn có thể xem mẫu hoặc nhờ Groq nhận xét.";
  }

  function controls() {
    submit.disabled = busy || saving || requesting || !!capture;
    play.disabled = busy || saving || requesting || !!capture;
    record.disabled = busy || saving || requesting;
    reviewer.hidden = requesting || !!capture;
    mail.readOnly = !!saving;
  }

  function connectCoach() {
    coach?.dispose();
    if (lesson.mode) {
      // Keep all model answers and coaching out of the independent attempt.
      const transcript = element("textarea");
      Object.assign(transcript, { lang: "en", rows: 3, maxLength: 12000 });
      const box = element("details", undefined, "course-sample");
      const label = element("label", "Lời bạn đã nói");
      label.append(transcript);
      box.append(element("summary", "Nhập lời đã nói nếu không dùng mic"), label);
      if (speaking) reviewer.replaceChildren(box);
      coach = {
        refresh() {}, dispose() {},
        snapshot: () => transcript.value.trim() ? { transcript: transcript.value.trim() } : {}
      };
      return;
    }
    coach = attachReview(reviewer, {
      mode, prompt, writing: () => mail.value, audio: () => audio,
      allowRetry: false, onBusy(value) { busy = value; controls(); }
    });
    if (speaking) {
      reviewer.querySelector("summary").textContent = "Nhập hoặc sửa lời đã nói";
      reviewer.querySelector("textarea").setAttribute("aria-describedby", "output-status");
    }
  }
  connectCoach();
  function fallback(message) {
    status.textContent = message + " Bạn có thể nhập lời đã nói bên dưới.";
    reviewer.querySelector("details").open = true;
  }
  function stop() {
    clearInterval(interval);
    capture?.stop();
    releaseMicrophone(stream);
    stream = null;
  }
  function listen() {
    if (!speaking || play.disabled) return false;
    preview.pause();
    speakEnglish(lesson.call || prompt.question, 0.92, status);
    return true;
  }
  play.onclick = listen;
  record.onclick = async () => {
    if (capture) { stop(); return; }
    requesting = true;
    controls();
    window.speechSynthesis?.cancel();
    preview.pause();
    status.textContent = "Đang chờ quyền dùng mic…";
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (disposed) return;
      capture = captureAudio(stream);
      requesting = false;
      controls();
      preview.hidden = true;
      status.textContent = "Đang ghi âm. Bấm dừng khi bạn nói xong.";
      record.textContent = "Dừng ghi";
      timer.textContent = clock(seconds);
      const start = Date.now();
      interval = setInterval(() => {
        const left = Math.max(0, seconds - Math.floor((Date.now() - start) / 1000));
        timer.textContent = clock(left);
        if (!left) stop();
      }, 200);
      const result = await capture.result;
      if (disposed) return;
      if (!result.size) throw new Error("Empty recording");
      audio = result;
      duration = Math.min(seconds, Math.max(1, Math.round((Date.now() - start) / 1000)));
      if (url) URL.revokeObjectURL(url);
      url = preview.src = URL.createObjectURL(audio);
      status.textContent = lesson.mode ? "Nghe lại bản ghi rồi nộp bài để lưu trên thiết bị này." : "Bản ghi chưa lưu. Nhấn “Lưu và viết email” trước khi rời bước này để giữ bản ghi trên máy.";
      connectCoach();
    } catch {
      if (!disposed) fallback("Không thu được âm thanh. Hãy kiểm tra quyền dùng mic.");
    } finally {
      stop();
      capture = null;
      requesting = false;
      if (!disposed) {
        preview.hidden = !audio;
        record.textContent = audio ? "Ghi lại" : "Ghi âm";
        controls();
      }
    }
  };
  if (speaking) {
    record.hidden = !microphoneAvailable();
    if (record.hidden) fallback("Trình duyệt chưa hỗ trợ ghi âm.");
  } else {
    const checklist = byId("mail-checklist");
    const draft = read(draftKey, {});
    const count = byId("mail-count");
    function refresh() {
      count.textContent = (mail.value.trim().match(/\S+/g)?.length ?? 0) + " từ · Tự lưu nháp trên thiết bị";
      coach.refresh();
    }
    function saveDraft() {
      save(draftKey, { text: mail.value, checked: [...checklist.querySelectorAll("input")].map(c => c.checked) });
      refresh();
    }
    lesson.email?.requirements.forEach((line, i) => {
      const label = element("label");
      const check = element("input");
      check.type = "checkbox";
      check.checked = !!draft.checked?.[i];
      check.onchange = saveDraft;
      label.append(check, line);
      checklist.append(label);
    });
    mail.setAttribute("aria-describedby", "mail-count output-status");
    mail.value = draft.text || "";
    mail.oninput = saveDraft;
    refresh();
  }

  submit.onclick = async () => {
    const snapshot = coach.snapshot();
    const text = mail.value.trim();
    if (speaking && !audio && !snapshot.transcript) {
      fallback("Hãy ghi âm trước khi lưu.");
      reviewer.querySelector("textarea").focus();
      return;
    }
    if (!speaking && !text) {
      status.textContent = "Hãy viết câu trả lời trước khi lưu.";
      mail.focus();
      return;
    }
    saving = true;
    controls();
    const savedAt = Date.now();
    const id = crypto.randomUUID();
    try {
      await saveAttempt({ id, mode, prompt, savedAt, ...snapshot,
        ...(speaking ? (audio ? { audio, duration } : {}) : { text }) });
    } catch {
      status.textContent = "Chưa lưu được bài. Kiểm tra dung lượng trình duyệt rồi thử lại.";
      saving = false;
      controls();
      return;
    }
    updateLesson(lesson, { [mode]: savedAt, attemptId: id });
    if (!speaking) {
      captureWritingMistakes(text, prompt.title);
      if (read(draftKey, {}).text?.trim() === text) save(draftKey, {});
    }
    if (!disposed) next();
  };

  return { listen, dispose() {
    disposed = true;
    coach.dispose();
    stop();
    preview.pause();
    if (url) URL.revokeObjectURL(url);
  } };
}
