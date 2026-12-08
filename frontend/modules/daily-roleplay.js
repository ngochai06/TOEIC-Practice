import { ask } from "./coach.js";
import { byId, element } from "./common.js";
import { recallPool, recordRecall } from "./daily-recall.js";
import { captureAudio, microphoneAvailable, releaseMicrophone } from "./microphone.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { showVocabularyNotes } from "./vocabulary-notes.js";

export function initDailyRoleplay(engine, onSaved) {
  const form = byId("daily-roleplay-form");
  const listenButton = byId("daily-roleplay-listen");
  const record = byId("daily-roleplay-record");
  const transcribe = byId("daily-roleplay-transcribe");
  const answer = byId("daily-roleplay-answer");
  const submit = byId("daily-roleplay-submit");
  const player = byId("daily-roleplay-audio");
  const status = byId("daily-roleplay-status");
  const feedback = byId("daily-roleplay-feedback");
  const saveAgain = byId("daily-roleplay-save");
  const savedNote = byId("daily-roleplay-saved");
  const next = byId("daily-roleplay-next");
  const mic = microphoneAvailable();
  let session;
  let server = false;
  engine.then(value => { server = value === "server"; if (session) controls(); });

  function controls() {
    const recording = session.take?.capture?.recording;
    const busy = Boolean(session.request || (session.take && !session.take.blob));
    record.disabled = !mic || (busy && !recording);
    record.textContent = recording ? "Dừng ghi âm" : session.take?.blob ? "Ghi âm lại" : server ? "Ghi âm và chép lời" : "Ghi âm để nghe lại";
    transcribe.hidden = !server || !session.take?.blob || session.take.transcribed;
    transcribe.disabled = busy;
    submit.disabled = answer.disabled = busy;
    submit.textContent = server ? "Gửi câu trả lời tới Groq" : "Xong lượt này";
    listenButton.disabled = !canSpeak() || Boolean(session.take && !session.take.blob);
    byId("daily-roleplay-privacy").textContent = server
      ? "Khi dừng mic, bản ghi được gửi tới Groq để chép lời. Kiểm tra lời chép trước khi gửi cho AI nhận xét."
      : "Máy chủ chưa bật Groq. Bạn có thể tự ghi âm, nghe lại và luyện với câu hỏi soạn sẵn.";
  }

  function releaseTake(take) {
    if (!take) return;
    clearTimeout(take.timer);
    take.capture?.stop();
    releaseMicrophone(take.stream);
    take.stream = undefined;
  }

  function discardTake(state) {
    const take = state.take;
    state.take = undefined;
    releaseTake(take);
    if (take?.url) {
      player.pause();
      player.removeAttribute("src");
      player.load();
      URL.revokeObjectURL(take.url);
    }
    player.hidden = true;
  }

  function stop() {
    const previous = session;
    session = undefined;
    if (!previous) return;
    previous.request?.abort();
    discardTake(previous);
  }

  function renderTurn() {
    byId("daily-roleplay-turn").textContent = `Lượt ${session.turns.length + 1}/2 · ${session.scenario.role}`;
    byId("daily-roleplay-question").textContent = session.question;
    form.hidden = false;
    feedback.hidden = true;
    status.textContent = "";
    answer.value = "";
    controls();
  }

  function open(daily, scenario) {
    stop();
    session = { daily, scenario, question: scenario.question, turns: [], words: new Map(daily.words.map(word => [word.term, word])) };
    byId("daily-roleplay-goal").textContent = scenario.goal;
    byId("daily-roleplay-hints").open = false;
    showVocabularyNotes(byId("daily-roleplay-words"), recallPool(daily.words).slice(0, 6));
    renderTurn();
  }

  function listen() {
    if (!session || listenButton.disabled || !listenButton.getClientRects().length) return false;
    player.pause();
    speakEnglish(session.question, 1, status);
    return true;
  }
  listenButton.onclick = listen;
  player.onplay = () => window.speechSynthesis?.cancel();

  async function transcribeTake(state, take) {
    if (!server || !take?.blob || state.request) return;
    const request = state.request = new AbortController();
    status.textContent = "Đang chép lời…";
    controls();
    try {
      const text = await ask("server", "transcribe", take.blob, { signal: request.signal });
      if (session !== state) return;
      answer.value = text.slice(0, answer.maxLength);
      take.transcribed = true;
      status.textContent = "Hãy sửa những chỗ máy nghe nhầm trước khi gửi câu trả lời.";
    } catch (error) {
      if (session === state) status.textContent = error.message;
    } finally {
      if (session === state) {
        state.request = undefined;
        controls();
        if (take.transcribed) answer.focus();
      }
    }
  }

  async function recordTake() {
    const state = session;
    if (!state) return;
    if (state.take?.capture?.recording) {
      state.take.capture.stop();
      controls();
      return;
    }
    discardTake(state);
    window.speechSynthesis?.cancel();
    const take = state.take = {};
    controls();
    status.textContent = "Đang xin quyền dùng micro…";
    try {
      take.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session !== state) { releaseTake(take); return; }
      take.capture = captureAudio(take.stream);
      take.timer = setTimeout(() => { take.capture.stop(); controls(); }, 30000);
      status.textContent = "Đang ghi âm. Micro tự dừng sau 30 giây.";
      controls();
      const blob = await take.capture.result;
      releaseTake(take);
      if (session !== state) return;
      if (!blob.size) throw new Error("Chưa thu được tiếng. Hãy thử lại.");
      take.blob = blob;
      take.url = URL.createObjectURL(blob);
      player.src = take.url;
      player.hidden = false;
      status.textContent = "Đã ghi âm. Bạn có thể nghe lại.";
      controls();
      await transcribeTake(state, take);
    } catch (error) {
      if (session !== state) return;
      discardTake(state);
      status.textContent = error.name === "NotAllowedError" ? "Hãy cấp quyền dùng micro, hoặc nhập câu trả lời." : "Chưa ghi được âm thanh. Hãy kiểm tra micro và thử lại.";
      controls();
    }
  }

  async function saveMistakes(state) {
    if (!state.pending.length) return;
    saveAgain.hidden = true;
    next.disabled = true;
    savedNote.textContent = "Đang lưu từ cần ôn…";
    const batch = state.pending;
    const results = await Promise.allSettled(batch.map(word => recordRecall(state.daily, word, "missed")));
    if (session !== state) return;
    state.pending = batch.filter((_word, index) => results[index].status === "rejected");
    state.saved += batch.length - state.pending.length;
    savedNote.textContent = [
      state.saved ? `Đã lưu ${state.saved} từ để ôn ngày mai.` : "",
      state.pending.length ? `Còn ${state.pending.length} từ chưa lưu được. Hãy thử lưu lại.` : ""
    ].filter(Boolean).join(" ");
    saveAgain.hidden = !state.pending.length;
    next.disabled = Boolean(state.pending.length);
    (state.pending.length ? saveAgain : next).focus();
    onSaved();
  }

  function showFeedback(state, result) {
    form.hidden = true;
    feedback.hidden = false;
    byId("daily-roleplay-strength").textContent = result.strength ? `Điểm làm tốt · ${result.strength}` : "";
    byId("daily-roleplay-improvement").textContent = result.improvement;
    byId("daily-roleplay-model").textContent = result.modelAnswer;
    byId("daily-roleplay-example").hidden = !result.modelAnswer;
    byId("daily-roleplay-mistakes").replaceChildren(...result.mistakes.map(item => {
      const entry = element("li");
      const correction = element("strong", `${item.quote} → ${item.correction}`);
      correction.lang = "en";
      entry.append(correction, element("p", item.reason));
      return entry;
    }));
    savedNote.textContent = "";
    saveAgain.hidden = true;
    next.textContent = result.followUp ? "Câu hỏi tiếp" : "Chơi lại";
    next.disabled = false;
    state.followUp = result.followUp;
    state.pending = [...new Set(result.mistakes.map(item => item.term))].map(term => state.words.get(term)).filter(Boolean);
    state.saved = 0;
    if (state.pending.length) saveMistakes(state);
    else next.focus();
  }

  form.onsubmit = async event => {
    event.preventDefault();
    const state = session;
    if (!state || state.request || (state.take && !state.take.blob)) return;
    const response = answer.value.trim();
    if (!/[a-z]/i.test(response)) {
      status.textContent = "Hãy ghi âm hoặc nhập câu trả lời bằng tiếng Anh.";
      answer.focus();
      return;
    }
    const turns = [...state.turns, { question: state.question, answer: response }];
    const request = state.request = new AbortController();
    if (server) status.textContent = "AI đang nhận xét câu trả lời…";
    controls();
    try {
      const result = server ? await ask("server", "roleplay", {
        scenario: `Topic: ${state.daily.lesson.label}. Role: ${state.scenario.role}. Learner goal: ${state.scenario.goal}`,
        turns, terms: [...state.words.keys()]
      }, { signal: request.signal }) : {
        strength: "", improvement: `Tự kiểm tra xem bạn đã trả lời đúng câu hỏi và nêu chi tiết cần thiết chưa. Mục tiêu của tình huống: ${state.scenario.goal}`,
        modelAnswer: "", followUp: turns.length === 1 ? state.scenario.followUp : "", mistakes: []
      };
      if (session !== state) return;
      state.turns = turns;
      status.textContent = "";
      showFeedback(state, result);
    } catch (error) {
      if (session === state) status.textContent = error.message;
    } finally {
      if (session === state) {
        state.request = undefined;
        controls();
      }
    }
  };

  record.onclick = recordTake;
  transcribe.onclick = () => transcribeTake(session, session.take);
  saveAgain.onclick = () => saveMistakes(session);
  next.onclick = () => {
    if (!session.followUp) { open(session.daily, session.scenario); return; }
    discardTake(session);
    session.question = session.followUp;
    renderTurn();
    listen();
    answer.focus();
  };
  return { open, stop, listen };
}
