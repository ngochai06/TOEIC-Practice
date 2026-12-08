import { byId, element, read, save } from "./common.js";
import { groups, subjectDecks } from "../data/vocabulary.js";
import { dailySession } from "../data/guided-lessons.js";
import { fillDeckSelect } from "./decks.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { filterVocabulary, learnedTerms, setLearned } from "./vocabulary-progress.js";

const deckOrder = new Map([...subjectDecks, ...groups].map((deck, index) => [deck.id, index]));
export const dailyVocabularyKey = "daily-vocabulary";

export function initWordList(openFlashcards) {
  const deck = byId("word-list-deck");
  const search = byId("word-list-search");
  const mode = byId("word-list-mode");
  const list = byId("word-list-items");
  const note = byId("word-list-note");
  const review = byId("word-list-review");
  const dailyOpen = byId("daily-open");
  const dailyNext = byId("daily-next");
  const dailyProgress = byId("daily-progress");
  let known;
  let matching;
  let daily;
  let doneToday;
  let lastSpoken;

  fillDeckSelect(deck);

  function loadToday() {
    const entry = read(dailyVocabularyKey, null);
    if (entry?.date !== daily.date || !Array.isArray(entry.terms)) return new Set();
    return new Set(daily.words.map(item => item.term).filter(term => entry.terms.includes(term)));
  }

  function updateSummary() {
    const todayMode = mode.value === "today";
    const marked = matching.filter(item => known.has(item.term)).length;
    const displayed = mode.value === "learned" ? marked : mode.value === "new" ? matching.length - marked : matching.length;
    byId("word-list-count").textContent = `${displayed} mục hiển thị · ${marked} / ${matching.length} đã học`;
    byId("word-list-count").parentElement.hidden = todayMode;
    review.disabled = !marked;
    dailyOpen.hidden = todayMode;
    dailyOpen.textContent = `Học ${daily.words.length} cụm hôm nay`;
    byId("daily-topic").textContent = daily.lesson.label;
    byId("daily-count").textContent = `${doneToday.size} / ${daily.words.length} cụm đã học hôm nay`;
    Object.assign(dailyProgress, { max: daily.words.length, value: doneToday.size });
    dailyNext.hidden = doneToday.size !== daily.words.length;
    const slot = byId(todayMode ? "daily-next-bottom" : "daily-next-top");
    if (dailyNext.parentElement !== slot) slot.append(dailyNext);
  }

  function updateLabel(button, learned, todayMode) {
    button.setAttribute("aria-pressed", String(learned));
    button.textContent = todayMode ? (learned ? "Đã học hôm nay" : "Học xong cụm này") :
      (learned ? "Đã học" : "Đánh dấu đã học");
  }

  function listen(item) {
    if (!item || !canSpeak()) return false;
    lastSpoken = item;
    speakEnglish(item.term, 1, note);
    return true;
  }

  function createRow(item, index) {
    const row = element("li");
    row.className = "word-list-row";
    const word = element("div");
    const term = element("strong", item.term);
    term.lang = "en";
    const ipa = element("span", `/${item.ipa}/`);
    ipa.className = "word-ipa";
    word.append(term, ipa, element("p", item.meaning));

    const example = element("div");
    const sentence = element("p", item.example);
    sentence.lang = "en";
    example.append(sentence);
    if (item.exampleVi) example.append(element("p", item.exampleVi));
    example.className = "word-list-example";

    const actions = element("div");
    actions.className = "actions word-list-actions";
    if (canSpeak()) {
      const audio = element("button", "Nghe");
      audio.type = "button";
      audio.className = "button subtle";
      audio.setAttribute("aria-label", `Nghe cách đọc ${item.term}`);
      audio.onclick = () => listen(item);
      actions.append(audio);
    }
    const mark = element("button");
    mark.type = "button";
    mark.className = "button subtle word-list-mark";
    const todayMode = mode.value === "today";
    updateLabel(mark, (todayMode ? doneToday : known).has(item.term), todayMode);
    mark.onclick = () => {
      if (todayMode) {
        if (daily.date !== dailySession().date) { render(); return; }
        doneToday = loadToday();
        const learned = !doneToday.has(item.term);
        if (learned) {
          doneToday.add(item.term);
          setLearned(item.term, true);
          known.add(item.term);
        } else doneToday.delete(item.term);
        save(dailyVocabularyKey, { date: daily.date, terms: [...doneToday] });
        updateLabel(mark, learned, true);
        updateSummary();
        return;
      }
      const learned = !known.has(item.term);
      setLearned(item.term, learned);
      if (learned) known.add(item.term);
      else known.delete(item.term);
      if (mode.value === "all") {
        updateLabel(mark, learned, false);
        updateSummary();
      } else {
        render();
        const marks = list.querySelectorAll(".word-list-mark");
        (marks[Math.min(index, marks.length - 1)] ?? mode).focus();
      }
    };
    actions.append(mark);
    row.append(word, example, actions);
    return row;
  }

  function render() {
    daily = dailySession();
    doneToday = loadToday();
    known = learnedTerms();
    const todayMode = mode.value === "today";
    deck.disabled = search.disabled = todayMode;
    matching = todayMode ? daily.words : filterVocabulary(deck.value, search.value).sort((a, b) => deckOrder.get(a.deckId) - deckOrder.get(b.deckId));
    const items = matching.filter(item => todayMode || mode.value === "all" || known.has(item.term) === (mode.value === "learned"));
    const groups = new Map();
    items.forEach((item, index) => {
      const groupId = todayMode ? daily.lesson.id : item.deckId;
      if (!groups.has(groupId)) {
        const group = element("section");
        group.className = "word-list-group";
        const heading = element("h3", todayMode ? "Các cụm cần học" : item.deckLabel);
        if (todayMode) heading.tabIndex = -1;
        group.append(heading, element("ul"));
        groups.set(groupId, group);
      }
      groups.get(groupId).lastElementChild.append(createRow(item, index));
    });
    list.replaceChildren(...groups.values());
    updateSummary();
    note.textContent = items.length ? "" : mode.value === "learned" && matching.length
      ? "Chưa có từ nào được đánh dấu đã học trong kết quả này."
      : "Không có từ phù hợp với bộ lọc hiện tại.";
  }

  deck.onchange = mode.onchange = search.oninput = render;
  dailyOpen.onclick = () => {
    mode.value = "today";
    render();
    list.querySelector("h3")?.focus();
  };
  review.onclick = () => openFlashcards({ deck: deck.value, search: search.value });

  return {
    refresh: render,
    refreshDate() { if (daily && daily.date !== dailySession().date) render(); },
    replay: () => listen(lastSpoken)
  };
}
