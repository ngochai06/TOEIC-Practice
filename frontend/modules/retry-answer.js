import { element } from "./common.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { comparisonPanel } from "./attempt-comparison.js";
import { saveAttempt } from "../storage.js";

export function retryAnswer(root, mode, prompt, original, attachReview) {
  const speaking = mode === "speaking";
  const text = element("textarea");
  Object.assign(text, { value: original.text || "", lang: "en", rows: 6, maxLength: 12000 });
  const label = element("label", "Email lần hai");
  label.append(text);
  const record = element("button", "Ghi âm lần hai", "button subtle");
  record.type = "button";
  const player = element("audio");
  player.controls = true;
  player.hidden = true;
  const tutor = element("div");
  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  const comparison = element("div");
  root.replaceChildren(element("h3", speaking ? "Nói lại theo góp ý" : "Viết lại theo góp ý"));
  if (speaking) root.append(record, player);
  else root.append(label);
  root.append(tutor, status, comparison);
  const players = new Map();
  const id = crypto.randomUUID();
  let closed = false, reviewer, device, stream, timer, audio, url, duration;
  const discardComparison = () => {
    comparison.replaceChildren();
    for (const [sound, src] of players) { sound.pause(); URL.revokeObjectURL(src); }
    players.clear();
  };
  function review() {
    reviewer?.dispose();
    reviewer = attachReview(tutor, { mode, prompt, allowRetry: false, audio: () => audio, writing: () => text.value,
      onBusy(busy) { record.disabled = text.readOnly = busy; },
      async onReviewed(result) {
        const { audio: originalAudio, ...originalDetails } = original;
        const attempt = { id, mode, prompt, savedAt: Date.now(), retryOriginal: original.id ? originalDetails : original, ...result,
          ...(speaking ? { audio, duration } : { text: text.value }) };
        await saveAttempt(attempt);
        if (closed) return;
        discardComparison();
        const panel = comparisonPanel(attempt, [original], t => new Date(t).toLocaleString("vi-VN"), players);
        comparison.append(panel);
        panel.open = true;
        status.textContent = "Đã lưu lần thử lại vào Bài đã lưu.";
      } });
    if (speaking && !audio) tutor.querySelector("details").open = true;
  }
  review();
  text.oninput = () => { reviewer.refresh(); discardComparison(); status.textContent = ""; };
  if (speaking) {
    record.hidden = !microphoneAvailable();
    record.onclick = async () => {
      if (device?.recording) { record.disabled = true; device.stop(); return; }
      record.disabled = tutor.inert = true;
      status.textContent = "Đang mở micro…";
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (closed) return;
        player.pause();
        window.speechSynthesis?.cancel();
        device = captureAudio(stream);
        const start = Date.now();
        record.textContent = "Dừng ghi âm";
        record.disabled = false;
        status.textContent = "Đang ghi âm lần hai…";
        timer = setTimeout(() => device?.stop(), 60000);
        const blob = await device.result;
        if (closed) return;
        if (!blob.size) throw new Error();
        audio = blob;
        duration = Math.max(1, Math.round((Date.now() - start) / 1000));
        if (url) URL.revokeObjectURL(url);
        player.src = url = URL.createObjectURL(audio);
        player.hidden = false;
        discardComparison();
        review();
        status.textContent = "Nghe lại bản ghi rồi chọn nhận xét bài nói.";
      } catch {
        if (!closed) {
          status.textContent = "Chưa ghi được âm thanh. Bạn có thể nhập lời vừa nói để nhận góp ý.";
          tutor.querySelector("details").open = true;
        }
      } finally {
        clearTimeout(timer);
        releaseMicrophone(stream);
        device = undefined;
        record.disabled = tutor.inert = false;
        record.textContent = "Ghi âm lần hai";
      }
    };
  }
  (speaking ? (record.hidden ? tutor.querySelector("textarea") : record) : text).focus();
  function stopRecording() {
    clearTimeout(timer);
    device?.stop();
    releaseMicrophone(stream);
  }
  function dispose() {
    closed = true;
    reviewer.dispose();
    stopRecording();
    player.pause();
    if (url) URL.revokeObjectURL(url);
    discardComparison();
    window.removeEventListener("pagehide", stopRecording);
  }
  window.addEventListener("pagehide", stopRecording);
  return dispose;
}
