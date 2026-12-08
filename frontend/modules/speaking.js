import { vocabulary } from "../data/vocabulary.js";
import { ask } from "./coach.js";
import { byId } from "./common.js";
import { fillDeckSelect } from "./decks.js";
import { englishWords } from "./english-answer.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { initPronunciation } from "./pronunciation.js";
import { canSpeak, speakEnglish } from "./speech.js";

export function transcriptIncludes(transcript, term) {
  return (` ${englishWords(transcript).join(" ")} `).includes(` ${englishWords(term).join(" ")} `);
}

export function initSpeaking(engine) {
  const deck = byId("speaking-deck");
  const rate = byId("speech-rate");
  const target = byId("speech-target");
  const listen = byId("speech-listen");
  const listenExample = byId("speech-listen-example");
  const record = byId("speech-record");
  const speechNote = byId("speech-note");
  const note = byId("recording-note");
  const result = byId("speech-result");
  const playback = byId("speech-playback");
  const pronunciation = initPronunciation(byId("speech-pronunciation"), playback);
  const transcribe = byId("speech-transcribe");
  const transcript = byId("speech-transcript");
  const comparison = byId("speech-comparison");
  const previous = byId("speech-previous");
  const next = byId("speech-next");
  const recorderAvailable = microphoneAvailable();
  let pool;
  let index = 0;
  let session;
  let serverAvailable = false;
  let lastWasExample = false;

  fillDeckSelect(deck);
  engine.then(provider => {
    serverAvailable = provider === "server";
    transcribe.hidden = !serverAvailable;
  });

  function updateControls() {
    const recording = session?.capture?.recording;
    const busy = Boolean(session && !session.audio);
    listen.disabled = listenExample.disabled = !canSpeak() || busy;
    rate.disabled = !canSpeak();
    record.disabled = !recorderAvailable || (busy && !recording);
    record.textContent = recording ? "Dừng ghi âm" : session?.audio ? "Ghi âm lại" : "Bắt đầu ghi âm";
    transcribe.disabled = Boolean(session?.request);
  }

  function releaseDevice(attempt) {
    clearTimeout(attempt.timer);
    releaseMicrophone(attempt.stream);
  }

  function discardRecording() {
    pronunciation.reset();
    const attempt = session;
    session = undefined;
    if (attempt) {
      attempt.request?.abort();
      attempt.capture?.stop();
      releaseDevice(attempt);
      if (attempt.url) {
        playback.pause();
        playback.removeAttribute("src");
        playback.load();
        URL.revokeObjectURL(attempt.url);
      }
    }
    result.hidden = transcript.hidden = true;
    transcript.textContent = comparison.textContent = "";
    note.textContent = recorderAvailable ? "" : "Ghi âm cần trình duyệt hỗ trợ micro và địa chỉ HTTPS hoặc localhost.";
    updateControls();
  }

  function readingText() {
    return target.value === "example" ? pool[index].example : pool[index].term;
  }

  function renderWord() {
    discardRecording();
    window.speechSynthesis?.cancel();
    lastWasExample = false;
    const item = pool[index];
    pronunciation.setReference(readingText());
    byId("speaking-count").textContent = `${index + 1} / ${pool.length} từ và cụm từ`;
    byId("speech-topic").textContent = item.deckLabel;
    byId("speech-term").textContent = item.term;
    byId("speech-ipa").textContent = `/${item.ipa}/`;
    byId("speech-meaning").textContent = item.meaning;
    byId("speech-example").textContent = item.example;
    speechNote.textContent = canSpeak() ? "" : "Trình duyệt này chưa hỗ trợ phát giọng mẫu.";
    previous.disabled = index === 0;
    next.disabled = index === pool.length - 1;
  }

  function selectPool() {
    pool = vocabulary.filter(item => deck.value === "all" || item.deckId === deck.value);
  }

  function failRecording(message) {
    discardRecording();
    note.textContent = message;
  }

  async function startRecording() {
    discardRecording();
    window.speechSynthesis?.cancel();
    const attempt = { reference: readingText() };
    session = attempt;
    note.textContent = "Đang xin quyền dùng micro…";
    updateControls();
    try {
      attempt.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session !== attempt) { releaseDevice(attempt); return; }
      attempt.capture = captureAudio(attempt.stream);
      note.textContent = "Đang ghi âm. Bản ghi tự dừng sau 20 giây.";
      attempt.timer = setTimeout(() => stopRecording(attempt), 20000);
      updateControls();
      const audio = await attempt.capture.result;
      releaseDevice(attempt);
      if (session !== attempt) return;
      if (!audio.size) { failRecording("Chưa thu được âm thanh. Hãy thử ghi lại."); return; }
      attempt.audio = audio;
      attempt.url = URL.createObjectURL(audio);
      playback.src = attempt.url;
      result.hidden = false;
      note.textContent = "Đã ghi xong. Bạn có thể nghe lại bên dưới.";
      updateControls();
      pronunciation.analyze(audio);
    } catch (error) {
      if (session !== attempt) return;
      if (attempt.capture) failRecording("Bản ghi bị gián đoạn. Hãy thử ghi lại.");
      else failRecording(error.name === "NotAllowedError" ? "Hãy cấp quyền micro cho trang rồi thử lại." : "Không mở được micro. Hãy kiểm tra thiết bị rồi thử lại.");
    }
  }

  function stopRecording(attempt) {
    if (session !== attempt || !attempt.capture?.recording) return;
    attempt.capture.stop();
    updateControls();
  }

  function playSample(example) {
    if (listen.disabled) return false;
    lastWasExample = example;
    playback.pause();
    speakEnglish(example ? pool[index].example : pool[index].term, Number(rate.value), speechNote);
    return true;
  }

  listen.onclick = () => playSample(false);
  listenExample.onclick = () => playSample(true);
  playback.onplay = () => window.speechSynthesis?.cancel();
  record.onclick = () => {
    if (session?.capture?.recording) stopRecording(session);
    else startRecording();
  };
  transcribe.onclick = async () => {
    const attempt = session;
    if (!attempt?.audio || attempt.request || !serverAvailable) return;
    attempt.request = new AbortController();
    updateControls();
    transcript.hidden = true;
    comparison.textContent = "Đang chép lời…";
    try {
      const spoken = await ask("server", "transcribe", attempt.audio, { signal: attempt.request.signal });
      if (session !== attempt) return;
      transcript.textContent = spoken;
      transcript.hidden = false;
      comparison.textContent = transcriptIncludes(spoken, attempt.reference)
        ? "Bản chép lời có nội dung đang luyện."
        : "Bản chép lời khác nội dung đang luyện. Hãy nghe lại để đối chiếu.";
    } catch (error) {
      if (session === attempt) comparison.textContent = error.message || "Chưa chép được lời. Hãy thử lại.";
    } finally {
      if (session === attempt) {
        attempt.request = undefined;
        updateControls();
      }
    }
  };
  deck.onchange = () => { index = 0; selectPool(); renderWord(); };
  target.onchange = renderWord;
  previous.onclick = () => { index--; renderWord(); };
  next.onclick = () => { index++; renderWord(); };
  selectPool();
  renderWord();

  return {
    openTerm(term) {
      const target = vocabulary.find(item => item.term === term);
      if (!target) return;
      if (!pool.includes(target)) {
        deck.value = target.deckId;
        selectPool();
      }
      index = pool.indexOf(target);
      renderWord();
    },
    leave: discardRecording,
    replay: () => playSample(lastWasExample)
  };
}
