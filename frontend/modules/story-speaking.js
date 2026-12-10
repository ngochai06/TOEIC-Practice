import { element, read, save } from "./common.js";
import { attachReview } from "./inline-coach.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { saveAttempt } from "../storage.js";

export function storySpeaking(panel, prompt, previous, narration) {
  const record = element("button", "Ghi âm · 45 giây", "button subtle");
  const player = element("audio");
  player.controls = true;
  player.onplay = narration.stop;
  player.setAttribute("aria-label", "Nghe lại lời đáp");
  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  const tutor = element("div", undefined, "story-tutor");
  panel.append(record, player, status, tutor);
  let attempt = previous;
  let stream, device, timer, url, reviewer, closed = false;
  function preview() {
    if (url) URL.revokeObjectURL(url);
    player.hidden = !attempt?.audio;
    if (attempt?.audio) player.src = url = URL.createObjectURL(attempt.audio);
  }
  function review() {
    reviewer?.dispose();
    const key = "story-transcript." + prompt.id;
    reviewer = attachReview(tutor, { mode: "speaking", prompt, audio: () => attempt?.audio,
      initial: attempt ?? read(key, {}), onBusy: busy => { record.disabled = busy; },
      onReviewed: async result => {
        if (attempt) {
          attempt = { ...attempt, ...result };
          await saveAttempt(attempt);
        } else save(key, result);
      } });
  }
  preview();
  review();
  record.hidden = !microphoneAvailable();
  if (record.hidden) {
    status.textContent = "Bạn có thể tập nói rồi nhập lời đáp bên dưới để nhận xét.";
    tutor.querySelector("details").open = true;
  }
  record.onclick = async () => {
    if (device?.recording) { record.disabled = true; device.stop(); return; }
    record.disabled = true;
    narration.lock(true);
    player.pause();
    window.speechSynthesis?.cancel();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) return;
      device = captureAudio(stream);
      const start = Date.now();
      tutor.inert = true;
      record.textContent = "Dừng ghi âm";
      record.disabled = false;
      status.textContent = "Đang ghi âm…";
      timer = setTimeout(() => { record.disabled = true; device?.stop(); }, 45000);
      const audio = await device.result;
      if (closed) return;
      if (!audio.size) throw new Error("Bản ghi trống. Hãy thử lại.");
      attempt = { mode: "speaking", id: crypto.randomUUID(), prompt, audio,
        duration: Math.max(1, Math.round((Date.now() - start) / 1000)), savedAt: Date.now() };
      preview();
      review();
      await saveAttempt(attempt);
      status.textContent = "Đã lưu bản ghi trên thiết bị. Bạn có thể nghe lại hoặc nhờ gia sư nhận xét.";
    } catch (error) {
      if (!closed) {
        status.textContent = error.name === "NotAllowedError" ? "Micro chưa được cấp quyền. Bạn có thể nhập lời đã nói ở bên dưới." : "Chưa hoàn tất ghi và lưu âm thanh. Bạn có thể thử lại hoặc nhập lời đã nói.";
        tutor.querySelector("details").open = true;
      }
    } finally {
      if (!closed) narration.lock(false);
      clearTimeout(timer);
      releaseMicrophone(stream);
      device = undefined;
      tutor.inert = false;
      record.textContent = attempt?.audio ? "Ghi lại · 45 giây" : "Ghi âm · 45 giây";
      record.disabled = false;
    }
  };
  return () => {
    closed = true;
    clearTimeout(timer);
    device?.stop();
    releaseMicrophone(stream);
    player.pause();
    if (url) URL.revokeObjectURL(url);
    reviewer.dispose();
  };
}
