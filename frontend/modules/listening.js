import { bilingualExamples } from "../data/vocabulary.js";
import { byId } from "./common.js";
import { fillDeckSelect } from "./decks.js";
import { dictationDifference, englishWords } from "./english-answer.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { initPronunciation } from "./pronunciation.js";
import { canSpeak, fillEnglishVoices, speakEnglish } from "./speech.js";
import { showVocabularyNotes } from "./vocabulary-notes.js";

export function initListening() {
  const deck = byId("listening-deck");
  const mode = byId("listening-mode");
  const voice = byId("listening-voice");
  const rate = byId("listening-rate");
  const listen = byId("listening-play");
  const input = byId("dictation-input");
  const answer = byId("listening-answer");
  const feedback = byId("dictation-feedback");
  const missing = byId("dictation-missing");
  const extra = byId("dictation-extra");
  const record = byId("shadow-record");
  const playback = byId("shadow-playback");
  const pronunciation = initPronunciation(byId("shadow-pronunciation"), playback);
  const recordingNote = byId("shadow-note");
  const speechNote = byId("listening-speech-note");
  const previous = byId("listening-previous");
  const next = byId("listening-next");
  const canRecord = microphoneAvailable();
  let index = 0;
  let current;
  let take;

  fillDeckSelect(deck, { byTask: false });
  fillEnglishVoices(voice, byId("listening-voice-note"));
  listen.disabled = rate.disabled = !canSpeak();

  function updateRecording() {
    record.disabled = !canRecord || Boolean(take && !take.capture?.recording && !take.url);
    record.textContent = take?.capture?.recording ? "Dừng ghi âm" : take?.url ? "Ghi âm lại" : "Ghi âm giọng của bạn";
  }

  function stopTake(attempt) {
    clearTimeout(attempt.timer);
    attempt.capture?.stop();
    releaseMicrophone(attempt.stream);
  }

  function leave() {
    window.speechSynthesis?.cancel();
    pronunciation.reset();
    const attempt = take;
    take = undefined;
    if (attempt) {
      stopTake(attempt);
      if (attempt.url) {
        playback.pause();
        playback.removeAttribute("src");
        playback.load();
        URL.revokeObjectURL(attempt.url);
      }
    }
    playback.hidden = true;
    recordingNote.textContent = canRecord ? "" : "Để ghi âm, hãy mở trang bằng HTTPS hoặc localhost trên trình duyệt hỗ trợ micro.";
    updateRecording();
  }

  function render() {
    leave();
    const shadowing = mode.value === "shadow";
    const pool = bilingualExamples.filter(item => deck.value === "all" || item.deckId === deck.value);
    current = pool[index];
    pronunciation.setReference(shadowing ? current.example : "");
    byId("listening-count").textContent = `${index + 1} / ${pool.length} câu · ${current.deckLabel}`;
    byId("listening-transcript").textContent = current.example;
    byId("listening-meaning").textContent = current.exampleVi;
    byId("listening-vocabulary").open = false;
    showVocabularyNotes(byId("listening-words"), [current]);
    byId("shadow-controls").hidden = !shadowing;
    byId("dictation-form").hidden = shadowing;
    byId("dictation-details").hidden = true;
    answer.hidden = !shadowing;
    input.value = feedback.textContent = speechNote.textContent = "";
    previous.disabled = index === 0;
    next.disabled = index === pool.length - 1;
  }

  function checkDictation(revealed) {
    if (!revealed && !englishWords(input.value).length) {
      feedback.textContent = "Hãy nhập câu bạn nghe được hoặc chọn xem lời chép.";
      input.focus();
      return;
    }
    answer.hidden = false;
    byId("dictation-details").hidden = revealed;
    if (revealed) {
      feedback.textContent = "Đã hiện lời chép. Hãy nghe lại và đọc theo.";
      return;
    }
    const difference = dictationDifference(input.value, current.example);
    const matches = !difference.missing.length && !difference.extra.length;
    feedback.textContent = matches ? "Khớp với lời chép." : "Hãy nghe lại và đối chiếu các từ sau.";
    byId("dictation-details").hidden = matches;
    missing.textContent = difference.missing.join(" · ");
    extra.textContent = difference.extra.join(" · ");
    missing.parentElement.hidden = !difference.missing.length;
    extra.parentElement.hidden = !difference.extra.length;
  }

  async function toggleRecording() {
    if (take?.capture?.recording) {
      take.capture.stop();
      updateRecording();
      return;
    }
    leave();
    const attempt = {};
    take = attempt;
    recordingNote.textContent = "Đang xin quyền dùng micro…";
    updateRecording();
    try {
      attempt.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (take !== attempt) { releaseMicrophone(attempt.stream); return; }
      attempt.capture = captureAudio(attempt.stream);
      attempt.timer = setTimeout(() => { attempt.capture.stop(); updateRecording(); }, 29000);
      recordingNote.textContent = "Đang ghi âm. Bản ghi tự dừng sau 29 giây.";
      updateRecording();
      const audio = await attempt.capture.result;
      stopTake(attempt);
      if (take !== attempt) return;
      if (!audio.size) throw new Error("Bản ghi trống.");
      attempt.url = URL.createObjectURL(audio);
      playback.src = attempt.url;
      playback.hidden = false;
      recordingNote.textContent = "Nghe lại và so sánh nhịp, trọng âm và cách ngắt câu.";
      pronunciation.analyze(audio);
    } catch (error) {
      if (take !== attempt) return;
      leave();
      recordingNote.textContent = error.name === "NotAllowedError" ? "Hãy cấp quyền micro rồi thử lại." : "Chưa ghi được âm thanh. Hãy kiểm tra micro rồi thử lại.";
    }
    updateRecording();
  }

  listen.onclick = () => {
    if (!playback.hidden) playback.pause();
    speakEnglish(current.example, Number(rate.value), speechNote, voice.value);
  };
  playback.onplay = () => window.speechSynthesis?.cancel();
  record.onclick = toggleRecording;
  byId("dictation-form").onsubmit = event => { event.preventDefault(); checkDictation(false); };
  byId("dictation-reveal").onclick = () => checkDictation(true);
  previous.onclick = () => { index--; render(); };
  next.onclick = () => { index++; render(); };
  deck.onchange = () => { index = 0; render(); };
  mode.onchange = render;
  render();
  return { leave };
}
