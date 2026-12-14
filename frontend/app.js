import { markSection } from "./modules/navigation.js";
import { attachHint, attachReview } from "./modules/inline-coach.js";
import { activeBudget } from "./modules/session-budget.js";
import { dailyVocabulary } from "./modules/daily-vocabulary.js";
import { practiceFormats, promptKind, prompts } from "./prompts.js";
import { skillDecks, vocabulary } from "./data/vocabulary.js";
import { suggestedVocabulary } from "./modules/daily-vocabulary.js";
import { deleteRecordings, readAttempts, saveAttempt } from "./storage.js";
import { formatClock, remainingSeconds } from "./modules/clock.js";
import { initPronunciation } from "./modules/pronunciation.js";
import { showVocabularyNotes } from "./modules/vocabulary-notes.js";
import { readWritingDraft, removeWritingDraft, writeWritingDraft } from "./modules/writing-drafts.js";
import { comparisonPanel, sameExercise } from "./modules/attempt-comparison.js";
import { captureWritingMistakes } from "./modules/notebook-data.js";
import { essayGuide } from "./modules/essay-guide.js";
import { captureAudio, microphoneAvailable } from "./modules/microphone.js";

const incoming = new URLSearchParams(location.search);
const budget = incoming.has("session") ? activeBudget(dailyVocabulary()) : null;
function budgetForPrompt() {
  return budget && Number(incoming.get("session")) === budget.minutes && incoming.get("prompt") === selectedPrompt.id ? budget : null;
}
const $ = selector => document.querySelector(selector);
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const select = $("#prompt-select");
const taskSelect = $("#task-select");
const randomPrompt = $("#random-prompt");
const writing = $("#writing-response");
const guide = essayGuide(writing);
const draftStatus = $("#writing-draft-status");
const preparationMode = $("#preparation-mode");
const preview = $("#recording-preview");
const pronunciation = initPronunciation($("#speaking-pronunciation"), preview);
const speakers = new Map();
const modeLabels = { speaking: "Speaking", writing: "Writing" };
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
let historyNeedsRender = false;
let draft = null;
let draftProblem = false;
let releaseHint, reviewer;
let reviewing = false;
let revising = false;
let approvedNavigation = false;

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
  if (prompt.photo) {
    const photo = node("img", undefined, "mini-photo");
    Object.assign(photo, { src: prompt.photo.src, alt: prompt.photo.alt, width: 960, height: 640 });
    container.append(photo);
  }
  if (prompt.text) container.append(node("p", prompt.text, "saved-writing"));
  if (prompt.question) {
    container.append(node("p", prompt.question, "prompt-question"));
  } else if (prompt.subject) {
    const mail = node("div", undefined, "mail");
    mail.append(node("strong", prompt.subject), node("p", "From: " + prompt.sender), node("p", prompt.message));
    container.append(mail);
  }
  container.append(node("p", prompt.instruction));
}

function modelNotes(prompt) {
  if (!prompt.sample && !prompt.outline?.length) return null;
  const details = node("details", undefined, "translation-hint");
  details.append(node("summary", prompt.sample ? "Xem bài mẫu" : "Xem dàn ý gợi ý"));
  if (prompt.sample) {
    const sample = node("p", prompt.sample, "saved-writing");
    sample.lang = "en";
    details.append(sample);
  } else {
    const list = node("ol");
    list.append(...prompt.outline.map(point => node("li", point)));
    details.append(list);
  }
  return details;
}

function phaseDuration(state) {
  const format = practiceFormats[mode][promptKind(mode, selectedPrompt)];
  const session = budgetForPrompt();
  if (state === "writing" && session) return Math.min(format.respond, { 5: 120, 15: 480, 30: 1200 }[session.minutes]);
  return state === "preparation" ? format.prepare : format.respond;
}

function updatePracticeRoute({ resume = false, view } = {}) {
  markSection(view === "history" ? "history" : mode);
  const url = new URL(location.href);
  url.searchParams.set("prompt", selectedPrompt.id);
  for (const key of ["mode", "start", "resume", "view"]) url.searchParams.delete(key);
  if (resume) url.searchParams.set("resume", "1");
  if (view) url.searchParams.set("view", view);
  window.history.replaceState(null, "", url);
}

function renderPrompt() {
  releaseHint?.();
  releaseHint = attachHint($("#hint-link"), $("#hint-panel"), mode, selectedPrompt);
  const kind = promptKind(mode, selectedPrompt);
  pronunciation.setReference(mode === "speaking" && kind === "aloud" ? selectedPrompt.question : "");
  const format = practiceFormats[mode][kind];
  const guideLink = $("#practice-guide-link");
  guideLink.hidden = mode === "writing" && kind !== "email";
  guideLink.href = mode === "speaking" ? `./study.html#guide-speaking/${kind}` : `./study.html#guide-email/${selectedPrompt.id}`;
  $("#task-name").textContent = modeLabels[mode] + " · " + format.label;
  $("#prompt-title").textContent = selectedPrompt.title;
  fillPrompt($("#prompt-body"), selectedPrompt);
  const session = budgetForPrompt();
  const cue = $("#budget-instruction");
  cue.hidden = !session;
  if (session) {
    const task = mode === "writing" && session.minutes === 5 ? "Viết 1–2 câu đáp ứng yêu cầu chính." : "Hoàn thành bài luyện dưới đây.";
    cue.textContent = task + (session.terms.length ? " Thử dùng một trong các cụm: " + session.terms.slice(0, 3).join(", ") + "." : "");
  }
  const targetWord = incoming.get("prompt") === selectedPrompt.id && vocabulary.find(word =>
    word.term === incoming.get("term") && skillDecks.some(set => set.id === word.deckId && set.promptId === selectedPrompt.id));
  $("#prompt-vocabulary").open = Boolean(targetWord);
  const suggestions = targetWord ? [{ ...targetWord, usage: "Thử diễn đạt ý của bạn như trong ví dụ dưới đây.", usageExample: targetWord.example }] : suggestedVocabulary(selectedPrompt);
  $("#prompt-vocabulary").hidden = !suggestions.length;
  showVocabularyNotes($("#prompt-words"), suggestions);
  const notes = modelNotes(selectedPrompt);
  $("#prompt-model").replaceChildren(...(notes ? [notes] : []));
  $("#speaking-area").hidden = mode !== "speaking";
  $("#writing-area").hidden = mode !== "writing";
}

function setTask(kind, requestedId) {
  const choices = prompts[mode].filter(prompt => promptKind(mode, prompt) === kind);
  selectedPrompt = choices.find(prompt => prompt.id === requestedId) ?? choices[0];
  taskSelect.value = kind;
  select.replaceChildren(...choices.map(prompt => new Option(prompt.title, prompt.id)));
  select.value = selectedPrompt.id;
  renderPrompt();
  resetAttempt();
  loadDraft();
  updatePracticeRoute();
}

function setMode(nextMode, requestedId) {
  mode = nextMode;
  const kinds = Object.entries(practiceFormats[mode]);
  taskSelect.replaceChildren(...kinds.map(([id, format]) => new Option(format.label, id)));
  for (const button of modeButtons) button.setAttribute("aria-pressed", button.dataset.mode === mode);
  const initial = prompts[mode].find(prompt => prompt.id === requestedId) ?? prompts[mode][0];
  setTask(promptKind(mode, initial), initial.id);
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
  if (phase === "idle" && draft) {
    $("#phase-label").textContent = "Bản nháp đã lưu";
    $("#main-action").textContent = draft.phase === "review" ? "Xem lại bản nháp" : "Tiếp tục viết";
    $("#timer-hint").textContent = "Mở lại bài ở thời gian còn lại của lần viết trước.";
  }
  const busy = ["permission", "finishing", "saving"].includes(phase);
  $("#main-action").disabled = busy || (phase === "review" && mode === "writing" && !writing.value.trim());
  $("#reset-action").hidden = phase === "idle";
  $("#reset-action").disabled = busy;
  $("#open-history").disabled = busy;
  taskSelect.disabled = select.disabled = phase !== "idle";
  randomPrompt.disabled = phase !== "idle" || select.options.length < 2;
  for (const button of modeButtons) button.disabled = phase !== "idle";
  if (reviewing && phase === "review") $("#main-action").disabled = true;
  writing.disabled = phase !== "writing" && !(phase === "review" && revising);
  guide.display(mode === "writing" && promptKind(mode, selectedPrompt) === "essay", !writing.disabled);
  $("#revise-writing").hidden = mode !== "writing" || phase !== "review" || revising;
  $("#answer-review").hidden = !["writing", "review", "saving"].includes(phase);
  reviewer?.refresh();
  const model = $("#prompt-model");
  model.hidden = !model.childElementCount || !["review", "saving"].includes(phase);
  if (mode === "speaking") {
    $("#preparation-choice").hidden = phase !== "idle" || Boolean(budgetForPrompt());
    if (phase === "preparation" && !deadline) $("#timer-hint").textContent = "Chọn Bắt đầu nói ngay khi bạn đã sẵn sàng.";
    $("#speaking-note").textContent = phase === "review" || phase === "saving"
      ? "Nghe lại bản ghi bên dưới trước khi lưu."
      : "Micro chỉ ghi âm trong phần trả lời.";
  }
}

function showClock(seconds, duration) {
  secondsLeft = seconds;
  $("#timer-progress").hidden = false;
  $("#timer").textContent = formatClock(seconds);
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
  const left = remainingSeconds(deadline);
  if (left !== secondsLeft) showClock(left, phaseDuration(phase));
  if (left > 0) return;
  if (phase === "preparation") startRecording();
  else if (phase === "speaking") finishRecording();
  else if (phase === "writing") finishWriting();
}

function startClock(nextPhase, remaining = phaseDuration(nextPhase)) {
  stopClock();
  phase = nextPhase;
  const duration = phaseDuration(phase);
  deadline = Date.now() + remaining * 1000;
  showClock(remaining, duration);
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

function resetReview(initial = {}) {
  reviewer?.dispose();
  reviewing = revising = false;
  reviewer = attachReview($("#answer-review"), {
    mode, prompt: selectedPrompt, initial, writing: () => writing.value, audio: () => recordedAudio?.blob,
    onReviewed() { if (mode === "writing") persistDraft(); },
    onBusy(value) { reviewing = value; updateControls(); }
  });
}

function resetAttempt() {
  stopClock();
  const previousRecorder = recorder;
  recorder = undefined;
  previousRecorder?.stop();
  releaseMicrophone();
  removePreview();
  pronunciation.reset();
  recordedAudio = undefined;
  recordingStartedAt = 0;
  draft = null;
  draftProblem = false;
  draftStatus.textContent = "";
  writing.value = "";
  guide.restore();
  resetReview();
  updateWordCount();
  phase = "idle";
  const time = phaseDuration(mode === "speaking" ? "preparation" : "writing");
  showClock(time, time);
  notify();
  updateControls();
}

function loadDraft() {
  draft = mode === "writing" ? readWritingDraft(selectedPrompt.id) : null;
  if (!draft) return;
  writing.value = draft.text;
  guide.restore(draft.sections);
  resetReview(draft);
  updateWordCount();
  showClock(Math.min(draft.remaining, phaseDuration("writing")), phaseDuration("writing"));
  draftStatus.textContent = "Đã tìm thấy bản nháp của đề này trên trình duyệt.";
  updateControls();
}

function persistDraft() {
  if (mode !== "writing" || !["writing", "review"].includes(phase)) return true;
  const remaining = deadline ? remainingSeconds(deadline) : secondsLeft;
  try {
    const { feedback, reviewDetails } = reviewer.snapshot();
    draft = writeWritingDraft(draft, { promptId: selectedPrompt.id, title: selectedPrompt.title,
      text: writing.value, remaining, phase, feedback, reviewDetails, sections: guide.snapshot() });
    if (draftStatus.textContent !== "Đã lưu nháp trên trình duyệt.") draftStatus.textContent = "Đã lưu nháp trên trình duyệt.";
    draftProblem = false;
    return true;
  } catch (error) {
    draftProblem = true;
    draftStatus.textContent = error.name === "Error" ? error.message : "Trình duyệt chưa lưu được bản nháp. Hãy giữ bài đang mở hoặc sao chép nội dung.";
    return false;
  }
}

function beginWriting() {
  notify();
  updatePracticeRoute({ resume: true });
  const duration = phaseDuration("writing");
  const remaining = Math.min(draft?.remaining ?? duration, duration);
  if (draft?.phase === "review" || remaining === 0) {
    phase = "review";
    showClock(remaining, duration);
    updateControls();
    $("#main-action").focus();
    return;
  }
  startClock("writing", remaining);
  persistDraft();
  writing.focus();
}

function audioError(message) {
  resetAttempt();
  notify(message, true);
}

async function prepareMicrophone() {
  if (!microphoneAvailable()) {
    notify("Trình duyệt hiện không hỗ trợ ghi âm ở địa chỉ này. Hãy mở bằng HTTPS hoặc localhost.", true);
    return;
  }
  phase = "permission";
  notify();
  updateControls();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (preparationMode.value === "flexible" && !budgetForPrompt()) {
      phase = "preparation";
      $("#timer").textContent = "—";
      $("#timer-progress").hidden = true;
      updateControls();
    } else startClock("preparation");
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
    const device = recorder = captureAudio(stream);
    device.result.then(blob => {
      if (recorder !== device) return;
      stopClock();
      releaseMicrophone();
      recorder = undefined;
      if (!blob.size) {
        audioError("Chưa nhận được âm thanh. Hãy thử ghi âm lại.");
        return;
      }
      recordedAudio = {
        blob,
        duration: Math.min(phaseDuration("speaking"), Math.round((Date.now() - recordingStartedAt) / 1000))
      };
      previewUrl = URL.createObjectURL(blob);
      preview.src = previewUrl;
      preview.hidden = false;
      phase = "review";
      updateControls();
      pronunciation.analyze(blob);
    }).catch(() => {
      if (recorder === device) audioError("Ghi âm bị gián đoạn. Hãy thử làm lại bài.");
    });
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
  recorder?.stop();
}

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function updateWordCount() {
  const target = mode === "writing" && promptKind(mode, selectedPrompt) === "essay" ? " · Mục tiêu 300 từ" : "";
  $("#word-count").textContent = wordCount(writing.value) + " từ" + target;
}

function finishWriting() {
  if (deadline) showClock(remainingSeconds(deadline), phaseDuration("writing"));
  stopClock();
  phase = "review";
  updateControls();
  persistDraft();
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
    const id = mode === "writing" && draft && !draftProblem ? draft.id : crypto.randomUUID();
    await saveAttempt({ id, mode, prompt: selectedPrompt, savedAt: Date.now(), ...answer, ...reviewer.snapshot() });
  } catch {
    phase = "review";
    updateControls();
    notify("Không lưu được bài vào trình duyệt. Bài làm vẫn ở đây để thử lưu lại.", true);
    return;
  }
  if (mode === "writing") {
    try { removeWritingDraft(draft); } catch { /* The final attempt is already saved. */ }
    try { captureWritingMistakes(answer.text, selectedPrompt.title); } catch { /* The final attempt is already saved. */ }
  }
  resetAttempt();
  updatePracticeRoute();
  notify("Đã lưu bài. Mở Bài đã lưu để xem lại.");
  refreshHistory();
}

function hasUnsavedAttempt() {
  return phase !== "idle" && (mode === "speaking" || draftProblem);
}

function okToDiscard() {
  return !hasUnsavedAttempt() || window.confirm("Bạn muốn bỏ bài chưa lưu này?");
}

const historyReviews = new Set();
function clearHistoryPlayers() {
  for (const review of historyReviews) review.dispose();
  historyReviews.clear();
  for (const player of speakers.keys()) player.pause();
  for (const url of speakers.values()) URL.revokeObjectURL(url);
  speakers.clear();
}

function makeHistoryItem(attempt) {
  const panel = node("details", undefined, "card history-item");
  panel.append(node("summary", modeLabels[attempt.mode] + " · " + attempt.prompt.title));
  panel.addEventListener("toggle", () => {
    if (panel.isConnected && !panel.open && historyNeedsRender && !$("#history-list").querySelector(".history-item[open]")) renderHistory();
  });
  const amount = attempt.mode === "speaking" ? (attempt.audio?.size && attempt.duration ? attempt.duration + " giây ghi âm" :
    attempt.audioDeleted ? "Đã xóa bản ghi âm" : attempt.transcript ? "Bản chép lời" : "Bài nói đã lưu") : wordCount(attempt.text) + " từ";
  panel.append(node("p", dateFormat.format(new Date(attempt.savedAt)) + " · " + amount, "history-meta"));

  if (attempt.mode === "speaking" && attempt.audio instanceof Blob && attempt.audio.size) {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "metadata";
    audio.setAttribute("aria-label", "Nghe lại bài nói");
    const remove = node("button", "Xóa bản ghi âm", "button subtle");
    remove.type = "button";
    remove.onclick = async () => {
      if (!window.confirm("Xóa bản ghi âm trên thiết bị này? Bản chép lời và nhận xét đã lưu vẫn được giữ.")) return;
      remove.disabled = true;
      try {
        await deleteRecordings(attempt.id);
        panel.open = false;
        await refreshHistory();
        $("#history-message").textContent = "Đã xóa bản ghi âm.";
        $("#history-heading").focus();
      } catch {
        $("#history-message").textContent = "Chưa xóa được bản ghi âm. Hãy thử lại.";
        remove.disabled = false;
      }
    };
    panel.append(audio, remove);
    panel.addEventListener("toggle", () => {
      if (panel.open && panel.isConnected && !speakers.has(audio)) {
        const url = URL.createObjectURL(attempt.audio);
        speakers.set(audio, url);
        audio.src = url;
      } else if (!panel.open) for (const player of panel.querySelectorAll("audio")) player.pause();
    });
  } else if (attempt.mode === "writing") {
    const text = node("p", attempt.text, "saved-writing");
    text.lang = "en";
    panel.append(text);
  }

  const savedPrompt = node("details", undefined, "saved-prompt");
  const body = node("div", undefined, "prompt-body");
  body.lang = "en";
  fillPrompt(body, attempt.prompt);
  savedPrompt.append(node("summary", "Xem đề bài"), body);
  const review = node("section", undefined, "coach-panel");
  review.setAttribute("aria-label", "Nhận xét bài đã lưu");
  panel.append(savedPrompt);
  const notes = modelNotes(attempt.prompt);
  if (notes) panel.append(notes);
  panel.append(review);
  const current = prompts[attempt.mode]?.find(prompt => sameExercise(attempt, { mode: attempt.mode, prompt }));
  if (current) {
    const repeat = node("a", "Làm lại cùng đề", "button subtle");
    repeat.href = "./practice.html?prompt=" + encodeURIComponent(current.id);
    panel.append(repeat);
  }
  panel.addEventListener("toggle", function addComparison() {
    if (!panel.open) return;
    panel.removeEventListener("toggle", addComparison);
    historyReviews.add(attachReview(review, {
      mode: attempt.mode, prompt: attempt.prompt, writing: () => attempt.text, audio: () => attempt.audio,
      initial: attempt, async onReviewed(result) {
        await saveAttempt({ ...attempt, ...result });
        Object.assign(attempt, result);
      }
    }));
    const index = history.findIndex(item => item.id === attempt.id);
    const previous = history.slice(index + 1).filter(item => sameExercise(attempt, item));
    if (attempt.retryOriginal) {
      const original = history.find(item => item.id === attempt.retryOriginal.id) ?? attempt.retryOriginal;
      if (!previous.some(item => item.id && item.id === original.id)) previous.unshift(original);
    }
    if (previous.length) panel.append(comparisonPanel(attempt, previous, time => dateFormat.format(new Date(time)), speakers));
  });
  return panel;
}

function renderHistory() {
  historyNeedsRender = false;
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
    const items = (await readAttempts()).filter(item => item && ["speaking", "writing"].includes(item.mode) &&
      Number.isFinite(item.savedAt) && Math.abs(item.savedAt) <= 8640000000000000).map(item => ({ ...item,
      prompt: item.prompt ?? { title: "Bài luyện đã lưu" }, ...(item.mode === "writing" && typeof item.text !== "string" ? { text: "" } : {}) }));
    if (currentRequest !== historyRequest) return;
    const changed = items.length !== history.length || items.some((item, i) => {
      const old = history[i];
      return old.id !== item.id || old.savedAt !== item.savedAt || old.feedback !== item.feedback || old.audioDeleted !== item.audioDeleted ||
        old.transcript !== item.transcript || old.text !== item.text || Boolean(old.retryOriginal?.audio) !== Boolean(item.retryOriginal?.audio);
    });
    if (changed) history = items;
    $("#history-message").textContent = "";
    $("#history-count").textContent = history.length;
    $("#history-count").hidden = !history.length;
    $("#erase-recordings").hidden = !history.some(item => item.audio?.size || item.retryOriginal?.audio?.size);
    if (changed && !$("#history-view").hidden) {
      if ($("#history-list").querySelector(".history-item[open]")) historyNeedsRender = true;
      else renderHistory();
    }
  } catch {
    if (currentRequest !== historyRequest) return;
    $("#history-message").textContent = "Không mở được lịch sử. Hãy kiểm tra quyền lưu trữ của trình duyệt rồi mở lại mục này.";
  }
}

$("#erase-recordings").onclick = async event => {
  const control = event.currentTarget;
  if (!window.confirm("Xóa mọi bản ghi âm của hồ sơ này trên trình duyệt? Bản chép lời và nhận xét đã lưu vẫn được giữ.")) return;
  control.disabled = true;
  try {
    await deleteRecordings();
    for (const item of $("#history-list").querySelectorAll(".history-item[open]")) item.open = false;
    await refreshHistory();
    $("#history-message").textContent = "Đã xóa mọi bản ghi âm của hồ sơ này trên trình duyệt.";
    $("#history-heading").focus();
  } catch { $("#history-message").textContent = "Chưa xóa được các bản ghi âm. Hãy thử lại."; }
  finally { control.disabled = false; }
};

function openHistory() {
  if (!$("#history-view").hidden) return;
  persistDraft();
  if (!okToDiscard()) return;
  if (phase !== "idle") { resetAttempt(); loadDraft(); }
  $("#practice-view").hidden = true;
  $("#history-view").hidden = false;
  updatePracticeRoute({ view: "history" });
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
    updatePracticeRoute();
    $("#practice-heading").focus();
  }
}

$("#main-action").addEventListener("click", () => {
  if (phase === "idle" && mode === "speaking") prepareMicrophone();
  else if (phase === "idle") beginWriting();
  else if (phase === "preparation") startRecording();
  else if (phase === "speaking") finishRecording();
  else if (phase === "writing") finishWriting();
  else if (phase === "review") saveCurrent();
});
$("#reset-action").addEventListener("click", () => {
  if (mode === "writing") {
    if (writing.value.trim() && !window.confirm("Xóa bản nháp của lần này và làm lại đề?")) return;
    try { removeWritingDraft(draft); }
    catch { notify("Chưa xóa được bản nháp. Hãy thử lại.", true); return; }
  } else if (!okToDiscard()) return;
  resetAttempt();
  updatePracticeRoute();
});
$("#open-history").addEventListener("click", openHistory);
$("#open-practice").addEventListener("click", openPractice);
taskSelect.addEventListener("change", () => setTask(taskSelect.value));
select.addEventListener("change", () => setTask(taskSelect.value, select.value));
randomPrompt.addEventListener("click", () => {
  const choices = Array.from(select.options).filter(option => option.value !== selectedPrompt.id);
  const choice = choices[Math.floor(Math.random() * choices.length)];
  if (choice) setTask(taskSelect.value, choice.value);
});
$("#revise-writing").onclick = () => {
  revising = true;
  updateControls();
  writing.focus();
};
writing.addEventListener("input", () => { updateWordCount(); persistDraft(); updateControls(); });
document.addEventListener("visibilitychange", () => { tick(); if (document.hidden) persistDraft(); });
window.addEventListener("pagehide", () => {
  persistDraft();
  if (phase === "writing") stopClock();
  clearHistoryPlayers();
});
window.addEventListener("pageshow", event => {
  approvedNavigation = false;
  if (!event.persisted) return;
  if (!$("#history-view").hidden) { renderHistory(); refreshHistory(); return; }
  if (mode === "writing" && !draftProblem) {
    const resume = phase === "writing" || phase === "review";
    resetAttempt();
    loadDraft();
    if (draft && resume) beginWriting();
  } else if (phase === "writing") startClock("writing", secondsLeft);
});
window.addEventListener("beforeunload", event => {
  if (!approvedNavigation && hasUnsavedAttempt()) {
    event.preventDefault();
    event.returnValue = true;
  }
});
document.addEventListener("play", event => {
  if (event.target.tagName === "AUDIO") for (const player of document.querySelectorAll("audio")) {
    if (player !== event.target && !player.paused) player.pause();
  }
}, true);
for (const button of modeButtons) button.addEventListener("click", () => setMode(button.dataset.mode));
for (const button of filterButtons) {
  button.addEventListener("click", () => {
    historyFilter = button.dataset.filter;
    for (const filter of filterButtons) filter.setAttribute("aria-pressed", filter === button);
    renderHistory();
  });
}

document.addEventListener("click", event => {
  const control = event.target.closest("a[href], #account-logout");
  if (!control || control.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  persistDraft();
  if (["saving", "finishing", "permission"].includes(phase) || !okToDiscard()) {
    event.preventDefault();
    event.stopPropagation();
  } else if (hasUnsavedAttempt()) approvedNavigation = true;
}, true);
window.addEventListener("learning-synced", () => { if (phase === "idle") loadDraft(); refreshHistory(); });
const params = new URLSearchParams(location.search);
const requested = params.get("prompt");
const initialMode = prompts.writing.some(item => item.id === requested) || (!requested && params.get("mode") === "writing") ? "writing" : "speaking";
setMode(initialMode, requested);
if (params.get("view") === "history") openHistory();
else if (mode === "writing" && (params.has("resume") || params.has("start"))) beginWriting();
refreshHistory();
