import { activeBudget, budgetWords, budgetPractice, markBudgetTerm } from "./session-budget.js";
import { byId, element } from "./common.js";
import { dailyEmail, initDailyInbox } from "./daily-inbox.js";
import { contrastQuestions, initDailyContrasts } from "./daily-contrasts.js";
import { addRecallRetry, dueRecallWords, quickRecallBatch, recallPool, recallRoundSize, recordRecall } from "./daily-recall.js";
import { initDailyRoleplay } from "./daily-roleplay.js";
import { dailySituation } from "../data/daily-roleplay.js";
import { englishWords, sameEnglishWords } from "./english-answer.js";
import { learning } from "./learning-client.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { recordWordMistake, resolveWordMistake } from "./notebook-data.js";

export function initDailyGames(engine, rememberQuickWord) {
  const panel = byId("daily-game");
  const title = byId("daily-game-title");
  const topic = byId("daily-game-topic");
  const recallForm = byId("daily-recall");
  const inboxPanel = byId("daily-inbox");
  const contrastPanel = byId("daily-contrast");
  const roleplayPanel = byId("daily-roleplay");
  const start = byId("daily-recall-start");
  const quickStart = byId("daily-quick-start");
  const inboxStart = byId("daily-inbox-start");
  const contrastStart = byId("daily-contrast-start");
  const roleplayStart = byId("daily-roleplay-start");
  const dueButton = byId("daily-review-due");
  const answerWrap = byId("daily-recall-answer-wrap");
  const answer = byId("daily-recall-answer");
  const check = byId("daily-recall-check");
  const listenButton = byId("daily-recall-listen");
  const revealButton = byId("daily-recall-reveal");
  const message = byId("daily-recall-message");
  const audioStatus = byId("daily-recall-audio");
  const solution = byId("daily-recall-solution");
  const question = byId("daily-recall-question");
  const count = byId("daily-recall-count");
  const inbox = initDailyInbox(engine, updateDue);
  const contrasts = initDailyContrasts(updateDue);
  const roleplay = initDailyRoleplay(engine, updateDue);
  let daily;
  let identity;
  let due = [];
  let done;
  const quickSeen = new Set();
  let offset = 0;
  let run;
  let opener;
  let questions;
  let situation;

  function nextQuickBatch() {
    return quickRecallBatch({ due, words: daily.words, done, seen: quickSeen, level: daily.level ?? learning.profile?.level });
  }

  function updateDue() {
    due = dueRecallWords(daily);
    dueButton.hidden = !due.length;
    dueButton.textContent = `Ôn ${due.length} từ đã sai`;
    const size = nextQuickBatch().length;
    quickStart.hidden = !size && !quickSeen.size;
    quickStart.disabled = !size;
    quickStart.textContent = size ? `Ôn nhanh ${size} từ` : "Đã ôn hết lượt nhanh";
  }

  function close() {
    if (!panel.hidden) window.speechSynthesis?.cancel();
    panel.hidden = recallForm.hidden = inboxPanel.hidden = contrastPanel.hidden = roleplayPanel.hidden = true;
    inbox.stop();
    contrasts.stop();
    roleplay.stop();
    run = undefined;
  }

  function update(value, doneToday) {
    const email = dailyEmail(value);
    const key = JSON.stringify([learning.user?.id, value.personal, value.date, value.level, value.lesson.label, email?.id,
      value.words.map(word => word.term)]);
    if (identity !== key) {
      identity = key;
      offset = 0;
      quickSeen.clear();
      close();
    }
    daily = { ...value, email };
    done = doneToday;
    start.disabled = !daily.words.length;
    inboxStart.disabled = !email;
    questions = contrastQuestions(daily);
    situation = dailySituation(daily);
    contrastStart.disabled = !questions.length;
    roleplayStart.disabled = !situation;
    updateDue();
  }

  function show(game, heading, description, source) {
    close();
    opener = source;
    title.textContent = heading;
    topic.textContent = description;
    panel.hidden = game.hidden = false;
    title.focus();
  }

  function renderCard() {
    const item = run.queue.shift();
    run.item = item;
    run.checked = false;
    message.textContent = audioStatus.textContent = "";
    answer.value = "";
    solution.replaceChildren();
    solution.hidden = true;
    question.hidden = answerWrap.hidden = revealButton.hidden = byId("daily-recall-keys").hidden = !item;
    listenButton.hidden = !item || !canSpeak();
    answer.disabled = false;
    check.disabled = revealButton.disabled = false;
    if (!item) {
      count.textContent = `Đúng lượt đầu ${run.correct}/${run.total} · ${run.missed} từ đã lên lịch ôn ngày mai`;
      if (run.mode === "budget") check.textContent = "Dùng từ trong bài luyện";
      else if (run.mode === "quick" && nextQuickBatch().length) check.textContent = "Ôn lượt tiếp";
      else check.textContent = run.mode === "game" ? "Chơi thêm" : "Về từ vựng hôm nay";
      return;
    }
    if (!item.retry) run.number++;
    const { word, retry } = item;
    count.textContent = retry ? "Ôn lại từ vừa sai" : `Từ ${run.number} / ${run.total}`;
    byId("daily-recall-meaning").textContent = word.meaning;
    byId("daily-recall-context").textContent = word.exampleVi || word.deckLabel;
    check.textContent = "Kiểm tra";
  }

  function openRecall(mode, batch, heading, description, source) {
    if (!batch.length) return;
    show(recallForm, heading, description, source);
    run = { mode, daily, identity, dueTerms: new Set(due.map(word => word.term)),
      queue: batch.map(word => ({ word, retry: false })), total: batch.length, number: 0, correct: 0, missed: 0 };
    renderCard();
  }

  function startRecall() {
    const pool = recallPool(daily.words);
    if (!pool.length) return;
    const startAt = offset % pool.length;
    const batch = [...pool.slice(startAt), ...pool.slice(0, startAt)].slice(0, recallRoundSize);
    offset += batch.length;
    openRecall("game", batch, "Đua nhớ từ", daily.lesson.label, start);
  }

  function startQuick() {
    openRecall("quick", nextQuickBatch(), "Ôn nhanh", "Nhớ lại cụm tiếng Anh từ nghĩa tiếng Việt.", quickStart);
  }

  function showAnswer(word) {
    const term = element("strong", word.term);
    const example = element("p", word.example);
    term.lang = example.lang = "en";
    solution.replaceChildren(term, element("span", ` /${word.ipa}/`, "word-ipa"), example);
    solution.hidden = false;
  }

  async function saveFirstAnswer(active, word, correct) {
    const wasDue = active.dueTerms.has(word.term);
    if (correct && ["budget", "quick"].includes(active.mode) && !done.has(word.term) &&
        active.daily.words.some(assigned => assigned.term === word.term)) {
      if (wasDue && !active.daily.personal) await recordRecall(active.daily, word, "remembered");
      await rememberQuickWord(active.daily, word.term);
      return true;
    }
    if (wasDue || !correct) await recordRecall(active.daily, word, correct ? "remembered" : "missed");
    return false;
  }

  async function grade(revealed) {
    const active = run;
    const item = active?.item;
    if (!item || active.checked || active.busy) return;
    if (!revealed && !englishWords(answer.value).length) {
      message.textContent = "Nhập cụm tiếng Anh hoặc chọn xem đáp án.";
      answer.focus();
      return;
    }
    const { word, retry } = item;
    const submitted = answer.value.trim();
    const correct = !revealed && sameEnglishWords(submitted, word.term);
    active.busy = answer.disabled = check.disabled = revealButton.disabled = true;
    try {
      const learned = !retry && await saveFirstAnswer(active, word, correct);
      if (!retry && !correct) {
        recordWordMistake("recall", word, { source: active.mode === "quick" ? "Ôn nhanh" : "Ôn từ vựng",
          question: [word.meaning, word.exampleVi].filter(Boolean).join("\n"), lang: "vi", submitted,
          reason: revealed ? "revealed" : "wrong" });
      } else if (!retry && correct && active.dueTerms.has(word.term)) resolveWordMistake("recall", word.term);
      if (!retry && active.mode === "quick" && active.identity === identity) quickSeen.add(word.term);
      if (active.mode === "budget" && !retry) markBudgetTerm(active.daily, word.term);
      if (run !== active) { updateDue(); return; }
      active.checked = true;
      if (!retry) {
        if (correct) active.correct++;
        else {
          active.missed++;
          addRecallRetry(active.queue, word);
        }
        updateDue();
      }
      message.textContent = learned ? "Chính xác. Đã đánh dấu từ này là đã học hôm nay." : correct ? "Chính xác." :
        retry ? "Hãy đối chiếu đáp án. Từ này đã được xếp để ôn ngày mai."
        : `${revealed ? "Đã mở đáp án." : "Cụm từ chưa khớp."} Đã ghi vào Sổ lỗi và hẹn ôn ngày mai.`;
      showAnswer(word);
      check.textContent = active.queue.length ? "Câu tiếp" : "Xem kết quả";
    } catch (error) {
      if (run === active) message.textContent = error.message;
    } finally {
      active.busy = false;
      if (run === active) {
        check.disabled = false;
        answer.disabled = revealButton.disabled = active.checked;
        (active.checked ? check : answer).focus();
      }
    }
  }

  function listen() {
    if (recallForm.hidden || !run?.item || !canSpeak()) return false;
    speakEnglish(run.item.word.term, 1, audioStatus);
    return true;
  }

  function reveal() {
    if (recallForm.hidden || !run?.item || run.checked || run.busy) return false;
    grade(true);
    return true;
  }

  function back() {
    close();
    (opener?.getClientRects().length && !opener.disabled ? opener : byId("daily-title")).focus();
  }

  start.onclick = startRecall;
  quickStart.onclick = startQuick;
  dueButton.onclick = () => openRecall("due", due, "Ôn từ đã sai", "Từ đến hạn từ các lượt trước", dueButton);
  inboxStart.onclick = () => {
    show(inboxPanel, "Hộp thư công sở", daily.lesson.label, inboxStart);
    inbox.open(daily);
  };
  contrastStart.onclick = () => {
    show(contrastPanel, "Phân biệt từ dễ nhầm", daily.lesson.label, contrastStart);
    contrasts.open(daily, questions);
  };
  roleplayStart.onclick = () => {
    show(roleplayPanel, "Nói xử lý tình huống", daily.lesson.label, roleplayStart);
    roleplay.open(daily, situation);
  };
  byId("daily-game-close").onclick = back;
  listenButton.onclick = listen;
  revealButton.onclick = reveal;
  recallForm.onsubmit = event => {
    event.preventDefault();
    if (!run || run.busy) return;
    if (!run.item) {
      if (run.mode === "budget") location.assign(budgetPractice(daily));
      else if (run.mode === "game") startRecall();
      else if (run.mode === "quick" && nextQuickBatch().length) startQuick();
      else back();
    } else if (run.checked) {
      renderCard();
      (run.item ? answer : check).focus();
    } else grade(false);
  };
  function openBudget() {
    const s = activeBudget(daily);
    if (!s) return startQuick();
    const batch = budgetWords(daily, s);
    if (!batch.length) { location.assign(budgetPractice(daily)); return; }
    openRecall("budget", batch, "Ôn từ trong buổi " + s.minutes + " phút", daily.lesson.label, quickStart);
    panel.scrollIntoView({ block: "start" });
    answer.focus();
  }
  return { update, openBudget, listen: () => roleplay.listen() || listen(), reveal, close };
}
