import { prompts } from "./prompts.js";
import { readAttempts, saveAttempt } from "./storage.js";

const $ = selector => document.querySelector(selector);
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const select = $("#prompt-select");
const writing = $("#writing-response");
const preview = $("#recording-preview");
const speakers = new Map();
const limits = { preparation: 45, speaking: 60, writing: 600 };
const modeLabels = { speaking: "Speaking", writing: "Writing" };
const tasks = { speaking: "Express an opinion", writing: "Respond to a written request" };
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

let mode = "speaking";
let selectedPrompt = prompts.speaking[0];
let phase = "idle";
let deadline = 0;
let interval;
let secondsLeft;
let recordingStartedAt = 0;
let stream;
let recorder;
let recordedAudio;
let previewUrl;
let history = [];
let historyFilter = "all";
let historyRequest = 0;

const states = {
  idle: ["Sẵn sàng", "Bắt đầu", "Đồng hồ bắt đầu khi bạn sẵn sàng."],
  permission: ["Đang chờ micro", "Đang kết nối…", "Cho phép trình duyệt dùng micro để tiếp tục."],
  preparation: ["Chuẩn bị", "Bắt đầu nói ngay", "Ghi âm tự bắt đầu khi hết thời gian chuẩn bị."],
  speaking: ["Đang ghi âm", "Kết thúc ghi âm", "Hết giờ, bản ghi sẽ tự dừng."],
  finishing: ["Đang hoàn tất", "Đang xử lý…", "Đợi bản ghi âm sẵn sàng."],
  writing: ["Đang viết", "Nộp bài", "Hết giờ, ô viết sẽ khóa và bạn có thể lưu bài."],
  review: ["Xem lại bài", "Lưu bài", "Bài được lưu trong trình duyệt này."],
  saving: ["Đang lưu", "Đang lưu…", "Đợi ứng dụng lưu bài vào lịch sử."]
};

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function fillPrompt(container, prompt) {
  container.replaceChildren();
  if (prompt.question) {
    container.append(node("p", prompt.question, "prompt-question"));
  } else {
    const mail = node("div", undefined, "mail");
    mail.append(node("strong", prompt.subject), node("p", "From: " + prompt.sender), node("p", prompt.message));
    container.append(mail);
  }
  container.append(node("p", prompt.instruction));
}

function renderPrompt() {
  $("#hint-link").href = "./study.html?hint=" + encodeURIComponent(selectedPrompt.id) + "#tutor";
  $("#task-name").textContent = modeLabels[mode] + " · " + tasks[mode];
  $("#prompt-title").textContent = selectedPrompt.title;
  fillPrompt($("#prompt-body"), selectedPrompt);
  $("#speaking-area").hidden = mode !== "speaking";
  $("#writing-area").hidden = mode !== "writing";
}

function setMode(nextMode) {
  mode = nextMode;
  selectedPrompt = prompts[mode][0];
  select.replaceChildren(...prompts[mode].map((prompt, index) => new Option("Đề " + (index + 1), prompt.id)));
  for (const button of modeButtons) button.setAttribute("aria-pressed", button.dataset.mode === mode);
  renderPrompt();
  resetAttempt();
}

function notify(message = "", isError = false) {
  const output = $("#practice-message");
  output.textContent = message;
  output.dataset.error = isError;
}

function updateControls() {
  const [label, action, hint] = states[phase];
  $("#phase-label").textContent = label;
  $("#timer-hint").textContent = hint;
  $("#main-action").textContent = phase === "idle" ? action + " " + modeLabels[mode] : action;
  const busy = ["permission", "finishing", "saving"].includes(phase);
  $("#main-action").disabled = busy || (phase === "review" && mode === "writing" && !writing.value.trim());
  $("#reset-action").hidden = phase === "idle";
  $("#reset-action").disabled = busy;
  $("#open-history").disabled = busy;
  select.disabled = phase !== "idle";
  for (const button of modeButtons) button.disabled = phase !== "idle";
  writing.disabled = phase !== "writing";
  if (mode === "speaking") {
    $("#speaking-note").textContent = phase === "review" || phase === "saving"
      ? "Nghe lại bản ghi bên dưới trước khi lưu."
      : "Micro chỉ ghi âm trong phần trả lời.";
  }
}

function showClock(seconds, duration) {
  secondsLeft = seconds;
  const minutesPart = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secondsPart = String(seconds % 60).padStart(2, "0");
  $("#timer").textContent = minutesPart + ":" + secondsPart;
  $("#timer-progress").max = duration;
  $("#timer-progress").value = seconds;
}

function stopClock() {
  clearInterval(interval);
  interval = undefined;
  deadline = 0;
}

function tick() {
  if (!deadline) return;
  const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (left !== secondsLeft) showClock(left, limits[phase]);
  if (left > 0) return;
  if (phase === "preparation") startRecording();
  else if (phase === "speaking") finishRecording();
  else if (phase === "writing") finishWriting();
}

function startClock(nextPhase) {
  stopClock();
  phase = nextPhase;
  const duration = limits[phase];
  deadline = Date.now() + duration * 1000;
  showClock(duration, duration);
  updateControls();
  interval = setInterval(tick, 100);
}

function releaseMicrophone() {
  for (const track of stream?.getTracks() || []) track.stop();
  stream = undefined;
}

function removePreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
  preview.hidden = true;
  preview.removeAttribute("src");
  preview.load();
}

function resetAttempt() {
  stopClock();
  const previousRecorder = recorder;
  recorder = undefined;
  if (previousRecorder && previousRecorder.state !== "inactive") previousRecorder.stop();
  releaseMicrophone();
  removePreview();
  recordedAudio = undefined;
  recordingStartedAt = 0;
  writing.value = "";
  updateWordCount();
  phase = "idle";
  showClock(mode === "speaking" ? limits.preparation : limits.writing, mode === "speaking" ? limits.preparation : limits.writing);
  notify();
  updateControls();
}

function audioError(message) {
  resetAttempt();
  notify(message, true);
}

async function prepareMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    notify("Trình duyệt hiện không hỗ trợ ghi âm ở địa chỉ này. Hãy mở bằng HTTPS hoặc localhost.", true);
    return;
  }
  phase = "permission";
  notify();
  updateControls();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    startClock("preparation");
    stream.getAudioTracks()[0]?.addEventListener("ended", () => {
      if (phase === "preparation") audioError("Micro đã ngắt kết nối. Kết nối lại rồi bắt đầu.");
      if (phase === "speaking") finishRecording();
    }, { once: true });
  } catch (error) {
    audioError(error.name === "NotAllowedError"
      ? "Bạn cần cấp quyền micro trong trình duyệt rồi thử lại."
      : "Không mở được micro. Kiểm tra thiết bị đầu vào rồi thử lại.");
  }
}

function startRecording() {
  stopClock();
  try {
    const device = new MediaRecorder(stream);
    const chunks = [];
    recorder = device;
    device.ondataavailable = event => {
      if (event.data.size) chunks.push(event.data);
    };
    device.onerror = () => {
      if (recorder === device) audioError("Ghi âm bị gián đoạn. Hãy thử làm lại bài.");
    };
    device.onstop = () => {
      if (recorder !== device) return;
      stopClock();
      releaseMicrophone();
      recorder = undefined;
      const blob = new Blob(chunks, { type: device.mimeType || chunks[0]?.type });
      if (!blob.size) {
        audioError("Chưa nhận được âm thanh. Hãy thử ghi âm lại.");
        return;
      }
      recordedAudio = {
        blob,
        duration: Math.min(limits.speaking, Math.round((Date.now() - recordingStartedAt) / 1000))
      };
      previewUrl = URL.createObjectURL(blob);
      preview.src = previewUrl;
      preview.hidden = false;
      phase = "review";
      updateControls();
    };
    device.start();
    recordingStartedAt = Date.now();
    startClock("speaking");
  } catch {
    audioError("Không bắt đầu được ghi âm. Kiểm tra micro rồi thử lại.");
  }
}

function finishRecording() {
  stopClock();
  phase = "finishing";
  updateControls();
  try {
    if (recorder?.state === "recording") recorder.stop();
  } catch {
    audioError("Không hoàn tất được bản ghi. Hãy thử ghi âm lại.");
  }
}

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function updateWordCount() {
  $("#word-count").textContent = wordCount(writing.value) + " từ";
}

function finishWriting() {
  stopClock();
  phase = "review";
  updateControls();
  if (!writing.value.trim()) notify("Bài viết đang trống. Chọn Làm lại để thử một lần mới.", true);
}

async function saveCurrent() {
  if ((mode === "speaking" && !recordedAudio) || (mode === "writing" && !writing.value.trim())) return;
  phase = "saving";
  notify();
  updateControls();
  const answer = mode === "speaking"
    ? { audio: recordedAudio.blob, duration: recordedAudio.duration }
    : { text: writing.value.trim() };
  try {
    await saveAttempt({ id: crypto.randomUUID(), mode, prompt: selectedPrompt, savedAt: Date.now(), ...answer });
  } catch {
    phase = "review";
    updateControls();
    notify("Không lưu được bài vào trình duyệt. Bài làm vẫn ở đây để thử lưu lại.", true);
    return;
  }
  resetAttempt();
  notify("Đã lưu bài. Mở Bài đã lưu để xem lại.");
  refreshHistory();
}

function hasUnsavedAttempt() {
  return phase !== "idle" && (mode === "speaking" || writing.value.trim().length > 0);
}

function okToDiscard() {
  return !hasUnsavedAttempt() || window.confirm("Bạn muốn bỏ bài chưa lưu này?");
}

function clearHistoryPlayers() {
  for (const url of speakers.values()) URL.revokeObjectURL(url);
  speakers.clear();
}

function makeHistoryItem(attempt) {
  const panel = node("details", undefined, "card history-item");
  panel.append(node("summary", modeLabels[attempt.mode] + " · " + attempt.prompt.title));
  const amount = attempt.mode === "speaking" ? attempt.duration + " giây ghi âm" : wordCount(attempt.text) + " từ";
  panel.append(node("p", dateFormat.format(new Date(attempt.savedAt)) + " · " + amount, "history-meta"));

  if (attempt.mode === "speaking") {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "metadata";
    audio.setAttribute("aria-label", "Nghe lại bài nói");
    panel.append(audio);
    panel.addEventListener("toggle", () => {
      if (panel.open && panel.isConnected && !speakers.has(audio)) {
        const url = URL.createObjectURL(attempt.audio);
        speakers.set(audio, url);
        audio.src = url;
      } else if (!panel.open) {
        audio.pause();
      }
    });
  } else {
    const text = node("p", attempt.text, "saved-writing");
    text.lang = "en";
    panel.append(text);
  }

  const savedPrompt = node("details", undefined, "saved-prompt");
  const body = node("div", undefined, "prompt-body");
  body.lang = "en";
  fillPrompt(body, attempt.prompt);
  savedPrompt.append(node("summary", "Xem đề bài"), body);
  const review = node("a", "Mở bài với gia sư AI");
  review.href = "./study.html?attempt=" + encodeURIComponent(attempt.id) + "#tutor";
  panel.append(savedPrompt, review);
  return panel;
}

function renderHistory() {
  clearHistoryPlayers();
  const items = history.filter(attempt => historyFilter === "all" || attempt.mode === historyFilter);
  const children = items.length
    ? items.map(makeHistoryItem)
    : [node("p", "Chưa có bài đã lưu trong mục này.", "card empty")];
  $("#history-list").replaceChildren(...children);
}

async function refreshHistory() {
  const currentRequest = ++historyRequest;
  try {
    const items = await readAttempts();
    if (currentRequest !== historyRequest) return;
    history = items;
    $("#history-message").textContent = "";
    $("#history-count").textContent = history.length;
    $("#history-count").hidden = !history.length;
    if (!$("#history-view").hidden) renderHistory();
  } catch {
    if (currentRequest !== historyRequest) return;
    $("#history-message").textContent = "Không mở được lịch sử. Hãy kiểm tra quyền lưu trữ của trình duyệt rồi mở lại mục này.";
  }
}

function openHistory() {
  if (!$("#history-view").hidden || !okToDiscard()) return;
  if (phase !== "idle") resetAttempt();
  $("#practice-view").hidden = true;
  $("#history-view").hidden = false;
  $("#history-heading").focus();
  renderHistory();
  refreshHistory();
}

function openPractice() {
  if ($("#practice-view").hidden) {
    $("#history-list").replaceChildren();
    clearHistoryPlayers();
    $("#history-view").hidden = true;
    $("#practice-view").hidden = false;
    $("#practice-heading").focus();
  }
}

$("#main-action").addEventListener("click", () => {
  if (phase === "idle" && mode === "speaking") prepareMicrophone();
  else if (phase === "idle") {
    notify();
    startClock("writing");
    writing.focus();
  } else if (phase === "preparation") startRecording();
  else if (phase === "speaking") finishRecording();
  else if (phase === "writing") finishWriting();
  else if (phase === "review") saveCurrent();
});
$("#reset-action").addEventListener("click", () => {
  if (okToDiscard()) resetAttempt();
});
$("#open-history").addEventListener("click", openHistory);
$("#open-practice").addEventListener("click", openPractice);
$(".brand").addEventListener("click", event => {
  event.preventDefault();
  openPractice();
});
select.addEventListener("change", () => {
  selectedPrompt = prompts[mode].find(prompt => prompt.id === select.value);
  notify();
  renderPrompt();
});
writing.addEventListener("input", updateWordCount);
document.addEventListener("visibilitychange", tick);
for (const button of modeButtons) button.addEventListener("click", () => setMode(button.dataset.mode));
for (const button of filterButtons) {
  button.addEventListener("click", () => {
    historyFilter = button.dataset.filter;
    for (const filter of filterButtons) filter.setAttribute("aria-pressed", filter === button);
    renderHistory();
  });
}

$("#study-nav").addEventListener("click", event => {
  if (["saving", "finishing", "permission"].includes(phase) || !okToDiscard()) event.preventDefault();
});
const params = new URLSearchParams(location.search);
const requested = params.get("prompt");
const initialMode = prompts.writing.some(item => item.id === requested) ? "writing" : "speaking";
setMode(initialMode);
if (prompts[initialMode].some(item => item.id === requested)) {
  select.value = requested;
  select.dispatchEvent(new Event("change"));
}
if (params.get("view") === "history") openHistory();
refreshHistory();