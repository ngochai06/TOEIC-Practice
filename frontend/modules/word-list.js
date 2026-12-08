import { byId, element, read, save } from "./common.js";
import { groups, subjectDecks } from "../data/vocabulary.js";
import { dailySession } from "../data/guided-lessons.js";
import { dictionaryUrl, levels } from "../data/levels.js";
import { fillDeckSelect } from "./decks.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { filterVocabulary, learnedTerms, setLearned } from "./vocabulary-progress.js";
import { learning, refreshPlan, updateDailyWord } from "./learning-client.js";

const deckOrder = new Map([...subjectDecks, ...groups].map((deck, index) => [deck.id, index]));
export const dailyVocabularyKey = "daily-vocabulary";

export function initWordList(openFlashcards, openDailyFlashcards) {
  const deck = byId("word-list-deck");
  const search = byId("word-list-search");
  const level = byId("word-list-level");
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
  level.replaceChildren(new Option("Tất cả cấp độ", "all"), ...levels.map(band => new Option(band, band)));

  function loadToday() {
    if (daily.personal) return new Set((learning.plan?.assignments ?? []).filter(word => word.done).map(word => word.term));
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
    dailyOpen.textContent = daily.words.length ? `Học ${daily.words.length} mục hôm nay` : "Tải lại kế hoạch hôm nay";
    byId("daily-topic").textContent = daily.lesson.label;
    byId("daily-count").textContent = `${doneToday.size} / ${daily.words.length} cụm đã học hôm nay`;
    const mixed = byId("daily-mix");
    const topic = daily.words.filter(item => item.inTheme).length;
    const reviewCount = daily.words.filter(item => item.review).length;
    mixed.hidden = !daily.personal || !daily.words.length;
    mixed.textContent = `${topic} mục theo chủ đề · ${daily.words.length - topic} mục bổ trợ · ${reviewCount} mục ôn lại`;
    Object.assign(dailyProgress, { max: daily.words.length || 1, value: doneToday.size });
    dailyNext.hidden = !daily.words.length || doneToday.size !== daily.words.length;
    byId("daily-personalize").textContent = learning.profile ? "Xem lộ trình đến ngày thi" : "Đặt mục tiêu đến ngày thi";
    const writing = byId("daily-writing");
    const speaking = byId("daily-speaking");
    writing.href = daily.personal && learning.plan ? `./?prompt=${learning.plan.writing.id}` : "#guide-email";
    speaking.href = daily.personal && learning.plan ? `./?prompt=${learning.plan.speaking.id}` : "#guide-speaking";
    writing.textContent = daily.personal ? "Luyện đề email" : "Học viết email";
    speaking.textContent = daily.personal ? "Luyện đề Speaking" : "Học Speaking";
    if (learning.plan?.focus === "speaking") writing.before(speaking);
    else speaking.before(writing);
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
    const todayMode = mode.value === "today";
    const status = item.review ? "Ôn lại" : daily.personal ? "Từ mới" : "Từ hôm nay";
    const label = element("small", todayMode ? `${item.level} · ${status}` : item.level);
    label.className = "word-list-level";
    if (item.referenceLevel) label.title = `Mức tham chiếu CEFR-J ${item.referenceLevel}`;
    if (todayMode) {
      const dictionary = element("a", "Tra Cambridge");
      Object.assign(dictionary, { href: dictionaryUrl(item.term), target: "_blank", rel: "noopener" });
      exampleLink(word, label, dictionary);
    } else word.append(label);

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
    updateLabel(mark, (todayMode ? doneToday : known).has(item.term), todayMode);
    mark.onclick = async () => {
      if (todayMode) {
        if (daily.personal) {
          const learned = !doneToday.has(item.term);
          const date = daily.date;
          mark.disabled = true;
          try {
            await updateDailyWord({ term: item.term, date, done: learned });
            if (!mark.isConnected) return;
            doneToday = loadToday();
            known = learnedTerms();
            updateLabel(mark, doneToday.has(item.term), true);
            updateSummary();
            note.textContent = "";
          } catch (error) { note.textContent = error.message; }
          finally { mark.disabled = false; }
          return;
        }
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
    const plan = learning.plan;
    daily = learning.profile ? {
      personal: true, date: plan?.date, lesson: { id: "personal", label: plan ? `${plan.theme} · ${plan.phase}` : "Chưa tải được kế hoạch" },
      words: plan?.assignments ?? []
    } : dailySession();
    doneToday = loadToday();
    known = learnedTerms();
    const todayMode = mode.value === "today";
    deck.disabled = search.disabled = level.disabled = todayMode;
    matching = todayMode ? daily.words : filterVocabulary(deck.value, search.value, level.value).sort((a, b) => deckOrder.get(a.deckId) - deckOrder.get(b.deckId));
    const items = matching.filter(item => todayMode || mode.value === "all" || known.has(item.term) === (mode.value === "learned"));
    const groups = new Map();
    items.forEach((item, index) => {
      const supplementary = todayMode && daily.personal && item.inTheme === false;
      const groupId = todayMode ? (supplementary ? "supplementary" : daily.lesson.id) : item.deckId;
      if (!groups.has(groupId)) {
        const group = element("section");
        group.className = "word-list-group";
        const heading = element("h3", todayMode ? (supplementary ? "Mục bổ trợ và ôn xen kẽ" : "Từ vựng theo chủ đề") : item.deckLabel);
        if (todayMode) heading.tabIndex = -1;
        group.append(heading, element("ul"));
        groups.set(groupId, group);
      }
      groups.get(groupId).lastElementChild.append(createRow(item, index));
    });
    list.replaceChildren(...groups.values());
    updateSummary();
    note.textContent = todayMode && !daily.words.length ? "Hãy tải lại kế hoạch hôm nay từ mục Từ vựng hôm nay." : items.length ? "" : mode.value === "learned" && matching.length
      ? "Chưa có từ nào được đánh dấu đã học trong kết quả này."
      : "Không có từ phù hợp với bộ lọc hiện tại.";
  }

  deck.onchange = level.onchange = mode.onchange = search.oninput = render;
  function openToday() {
    mode.value = "today";
    render();
    list.querySelector("h3")?.focus();
  }
  dailyOpen.onclick = async () => {
    if (learning.profile && !learning.plan) {
      dailyOpen.disabled = true;
      try { await refreshPlan(); }
      catch (error) { note.textContent = error.message; return; }
      finally { dailyOpen.disabled = false; }
    }
    openToday();
  };
  review.onclick = () => openFlashcards({ deck: deck.value, search: search.value, level: level.value });
  byId("daily-flashcards").onclick = openDailyFlashcards;

  return {
    refresh: render,
    openToday,
    refreshDate() { if (!daily?.personal && daily && daily.date !== dailySession().date) render(); },
    replay: () => listen(lastSpoken)
  };
}

function exampleLink(container, label, link) {
  const metadata = element("div");
  metadata.className = "word-list-source";
  metadata.append(label, link);
  container.append(metadata);
}
