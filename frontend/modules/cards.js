import { byId, read, save } from "./common.js";
import { fillDeckSelect } from "./decks.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { filterVocabulary, learnedTerms, setLearned } from "./vocabulary-progress.js";
import { dailySession } from "../data/guided-lessons.js";
import { levels } from "../data/levels.js";
import { learning, updateDailyWord } from "./learning-client.js";

const reviewDays = [1, 3, 7, 14];
const dayMs = 86400000;

export function initCards() {
  const deck = byId("deck");
  const direction = byId("card-direction");
  const mode = byId("card-mode");
  const scope = byId("card-scope");
  const level = byId("card-level");
  const search = byId("card-search");
  const note = byId("due-note");
  const flip = byId("reveal");
  const answer = byId("card-answer");
  const remember = byId("remember");
  const again = byId("again");
  const previous = byId("card-previous");
  const next = byId("card-next");
  const skip = byId("card-skip");
  const listen = byId("card-listen");
  const practice = byId("card-speak");
  const browseMatches = byId("card-browse-matches");
  let records = read("cards", {});
  let card;
  let index = 0;
  let timer;
  let browsing = false;
  let poolSize = 0;
  let rating = false;
  let ratedToday = new Set();

  fillDeckSelect(deck);
  level.replaceChildren(new Option("Tất cả cấp độ", "all"), ...levels.map(band => new Option(band, band)));

  function setFlipped(flipped) {
    answer.hidden = !flipped;
    again.hidden = remember.hidden = !flipped || browsing;
    skip.hidden = !flipped || browsing || poolSize < 2;
    listen.hidden = !canSpeak() || (!flipped && direction.value === "vi-en");
    practice.hidden = !flipped;
    flip.setAttribute("aria-expanded", String(flipped));
    flip.classList.toggle("primary", !flipped || browsing);
    flip.classList.toggle("subtle", flipped && !browsing);
    flip.textContent = flipped ? "Ẩn đáp án" : "Lật thẻ";
  }

  function render() {
    clearTimeout(timer);
    const now = Date.now();
    records = read("cards", records);
    const known = scope.value === "learned" ? learnedTerms() : null;
    const today = scope.value === "today";
    const assigned = learning.profile ? learning.plan?.assignments ?? [] : dailySession().words;
    const matching = today ? assigned : filterVocabulary(deck.value, search.value, level.value).filter(item => !known || known.has(item.term));
    deck.disabled = search.disabled = level.disabled = today;
    const due = matching.filter(item => today ? !ratedToday.has(item.term) : (records[item.term]?.due ?? 0) <= now);
    const pool = mode.value === "all" ? matching : due;
    poolSize = pool.length;
    browsing = mode.value === "all";
    index = Math.min(index, Math.max(0, pool.length - 1));
    card = pool[index];
    byId("card-count").textContent = browsing
      ? `${pool.length ? index + 1 : 0} / ${pool.length} thẻ · ${due.length} đến lượt`
      : `${due.length} / ${matching.length} thẻ đến lượt`;
    byId("card-face").hidden = !card;
    byId("card-actions").hidden = !card;
    byId("card-pagination").hidden = !browsing || !card;
    browseMatches.hidden = Boolean(card) || !matching.length;
    previous.disabled = index === 0;
    next.disabled = index >= pool.length - 1;
    note.textContent = "";
    if (card) {
      const reverse = direction.value === "vi-en";
      byId("group-label").textContent = card.deckLabel;
      Object.assign(byId("term"), { textContent: reverse ? card.meaning : card.term, lang: reverse ? "vi" : "en" });
      Object.assign(byId("card-answer-text"), { textContent: reverse ? card.term : card.meaning, lang: reverse ? "en" : "vi" });
      const phonetics = `/${card.ipa}/`;
      Object.assign(byId("card-ipa"), { textContent: phonetics, hidden: reverse });
      Object.assign(byId("card-answer-ipa"), { textContent: phonetics, hidden: !reverse });
      byId("example").textContent = card.example;
      byId("card-example-vi").textContent = card.exampleVi || "";
      byId("card-example-vi").hidden = !card.exampleVi;
      practice.href = "#speak/" + encodeURIComponent(card.term);
      setFlipped(false);
    } else if (today) {
      note.textContent = matching.length ? "Đã ôn hết nhóm hôm nay." : "Chưa có nhóm từ hôm nay. Hãy mở danh sách từ để tải lại.";
    } else if (matching.length) {
      const nextDue = Math.min(...matching.map(item => records[item.term].due));
      note.textContent = "Đã ôn hết thẻ đến lượt. Lượt tiếp theo lúc " + new Date(nextDue).toLocaleString("vi-VN") + ".";
      timer = setTimeout(render, Math.min(nextDue - now + 100, dayMs));
    } else {
      note.textContent = known ? "Chưa có từ đã học khớp với bộ lọc. Bạn có thể đánh dấu từ trong Danh sách từ hoặc đổi phạm vi ôn." :
        "Không tìm thấy thẻ phù hợp. Hãy đổi từ khóa hoặc bộ thẻ.";
    }
  }

  async function rate(remembered) {
    if (!card || browsing || rating) return;
    const { term } = card;
    const today = scope.value === "today";
    if (today && learning.plan) {
      rating = again.disabled = remember.disabled = true;
      try { await updateDailyWord({ term, date: learning.plan.date, remembered }); }
      catch (error) { note.textContent = error.message; return; }
      finally { rating = again.disabled = remember.disabled = false; }
    }
    if (today) ratedToday.add(term);
    const stage = remembered ? Math.min(reviewDays.length, (records[term]?.stage || 0) + 1) : 0;
    const delay = remembered ? reviewDays[stage - 1] * dayMs : 600000;
    records[term] = { stage, due: Date.now() + delay };
    save("cards", records);
    setLearned(term, true);
    render();
    if (card) flip.focus();
    else mode.focus();
  }

  function changePool() {
    index = 0;
    render();
  }

  function advance() {
    if (poolSize < 2 || (browsing && index === poolSize - 1)) return false;
    index = (index + 1) % poolSize;
    render();
    return true;
  }

  flip.onclick = () => setFlipped(answer.hidden);
  listen.onclick = () => speakEnglish(card.term, 1, note);
  again.onclick = () => rate(false);
  remember.onclick = () => rate(true);
  browseMatches.onclick = () => { mode.value = "all"; changePool(); flip.focus(); };
  previous.onclick = () => { index--; render(); };
  next.onclick = advance;
  skip.onclick = () => { if (advance()) flip.focus(); };
  deck.onchange = level.onchange = mode.onchange = scope.onchange = search.oninput = changePool;
  direction.onchange = render;
  render();

  return {
    refresh: render,
    openToday() {
      ratedToday = new Set();
      scope.value = "today";
      mode.value = "due";
      changePool();
    },
    openLearned(filters) {
      deck.value = filters.deck;
      search.value = filters.search;
      level.value = filters.level ?? "all";
      scope.value = "learned";
      mode.value = "due";
      changePool();
    },
    enter() {
      if (!card) return false;
      if (!answer.hidden) return advance();
      setFlipped(true);
      return true;
    },
    reveal() {
      if (!card || !answer.hidden) return false;
      setFlipped(true);
      return true;
    }
  };
}
