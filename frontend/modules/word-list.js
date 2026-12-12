import { practiceUrl, scheduledTask } from "./today-session.js";
import { activeBudget, budgetPractice } from "./session-budget.js";
import { byId, element, read, save } from "./common.js";
import { groups, subjectDecks } from "../data/vocabulary.js";
import { dailySession } from "../data/guided-lessons.js";
import { completedDailyTerms, dailyVocabulary, dailyVocabularyKey } from "./daily-vocabulary.js";
import { dictionaryUrl, levels } from "../data/levels.js";
import { fillDeckSelect } from "./decks.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { filterVocabulary, learnedTerms, saveCardRating, scheduleFirstReview, setLearned } from "./vocabulary-progress.js";
import { learning, refreshPlan, updateDailyWord } from "./learning-client.js";
import { initDailyGames } from "./daily-games.js";
import { vocabularyUsage } from "../data/vocabulary-usage.js";

const deckOrder = new Map([...subjectDecks, ...groups].map((deck, index) => [deck.id, index]));
const reasons = { missed: "Ôn từ từng làm sai", due: "Đến hạn ôn", new: "Từ mới" };
const reviewDate = new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC", dateStyle: "medium" });
const deviceDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });

export function initWordList(openFlashcards, openDailyFlashcards, engine) {
  const deck = byId("word-list-deck");
  const search = byId("word-list-search");
  const level = byId("word-list-level");
  const mode = byId("word-list-mode");
  const list = byId("word-list-items");
  const note = byId("word-list-note");
  const review = byId("word-list-review");
  const dailyOpen = byId("daily-open");
  const dailyNext = byId("daily-next");
  const dailyGame = byId("daily-game");
  const dailyProgress = byId("daily-progress");
  const games = initDailyGames(engine, rememberQuickWord);
  let known;
  let matching;
  let daily;
  let doneToday;
  let lastSpoken;
  let deviceReviews;

  fillDeckSelect(deck);
  level.replaceChildren(new Option("Tất cả cấp độ", "all"), ...levels.map(band => new Option(band, band)));

  function loadToday() {
    return completedDailyTerms(daily);
  }

  function updateSummary() {
    const todayMode = mode.value === "today";
    const marked = matching.filter(item => known.has(item.term)).length;
    const displayed = mode.value === "learned" ? marked : mode.value === "new" ? matching.length - marked : matching.length;
    byId("word-list-count").textContent = `${displayed} mục hiển thị · ${marked} / ${matching.length} đã học`;
    byId("word-list-count").parentElement.hidden = todayMode;
    review.disabled = !marked;
    const needsPlan = daily.personal && !learning.plan;
    const earlier = daily.earlier?.length ?? 0;
    const total = daily.words.length + earlier;
    dailyOpen.hidden = !needsPlan && (todayMode || !total);
    dailyOpen.textContent = needsPlan ? "Tải lại kế hoạch hôm nay" : `Xem ${total} từ hôm nay`;
    byId("daily-topic").textContent = [daily.lesson.label, daily.level, daily.vocabTime && `${daily.vocabTime} phút ôn từ`].filter(Boolean).join(" · ");
    byId("daily-count").textContent = total ? `${doneToday.size} / ${total} mục đã học hôm nay` :
      needsPlan ? "Kế hoạch hôm nay chưa tải được." : "Bạn đã học hết từ phù hợp và hiện chưa có từ đến hạn ôn.";
    const mixed = byId("daily-mix");
    const reviewCount = daily.words.filter(item => item.review).length;
    const missed = daily.words.filter(item => item.reason === "missed").length;
    mixed.hidden = !daily.target || !total;
    mixed.textContent = `${daily.words.length - reviewCount} từ mới · ${reviewCount} từ ôn lại` +
      (missed ? ` (gồm ${missed} từ từng làm sai)` : "") + (earlier ? ` · ${earlier} từ đã học trước khi đổi trình độ` : "");
    Object.assign(dailyProgress, { max: total || 1, value: doneToday.size });
    dailyNext.hidden = !total || doneToday.size !== total;
    const task = scheduledTask(daily);
    const nextLink = byId("daily-primary-next");
    nextLink.href = activeBudget(daily) ? budgetPractice(daily) : task ? practiceUrl(task.prompt.id) : "./";
    nextLink.textContent = task ? "Tiếp tục · " + task.label : "Xem buổi học hôm nay";
    byId("daily-flashcards").hidden = !daily.words.length;
    const personalize = byId("daily-personalize");
    personalize.href = learning.user ? "#account" : "#plan";
    personalize.textContent = learning.profile ? "Xem lộ trình đến ngày thi" : learning.user ? "Đặt mục tiêu đến ngày thi" :
      daily.vocabTime ? "Xem lịch học theo tuần" : "Chọn trình độ và lịch học";
    const writing = byId("daily-writing");
    const speaking = byId("daily-speaking");
    writing.href = daily.email?.id ? `./practice.html?prompt=${daily.email.id}&start=1` : "#guide-email";
    speaking.href = daily.speaking?.id ? `./practice.html?prompt=${daily.speaking.id}` : "#guide-speaking";
    writing.textContent = daily.email?.id ? "Luyện đề email" : "Học viết email";
    speaking.textContent = daily.speaking?.id ? "Luyện đề Speaking" : "Học Speaking";
    if (daily.focus === "speaking") writing.before(speaking);
    else speaking.before(writing);
    const slot = byId(todayMode ? "daily-next-bottom" : "daily-next-top");
    if (dailyNext.parentElement !== slot) slot.append(dailyNext, dailyGame);
    games.update(daily, doneToday);
  }

  function updateLabel(button, learned, todayMode) {
    button.setAttribute("aria-pressed", String(learned));
    button.textContent = todayMode ? (learned ? "Đã học hôm nay" : "Học xong cụm này") :
      (learned ? "Đã học" : "Đánh dấu đã học");
  }

  async function rememberQuickWord(session, term) {
    if (session.personal) {
      await updateDailyWord({ date: session.date, term, done: true, remembered: true });
    } else {
      if (session.date !== dailySession().date) throw new Error("Đã sang ngày mới. Hãy mở lại mục Từ vựng hôm nay.");
      const completed = loadToday();
      completed.add(term);
      save(dailyVocabularyKey, { date: session.date, terms: [...completed] });
      if (!loadToday().has(term)) throw new Error("Trình duyệt chưa lưu được tiến độ. Hãy thử lại.");
    }
    saveCardRating(term, true);
    render();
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
    const scheduled = learning.reviewSchedule.get(item.term);
    const device = deviceReviews[item.term];
    const next = scheduled?.nextReview ? Date.parse(scheduled.nextReview + "T00:00:00Z") : device?.due;
    if (Number.isFinite(next)) {
      const format = scheduled ? reviewDate : deviceDate;
      word.append(element("small", `Bậc ôn ${scheduled?.stage ?? device?.stage ?? 0}/4 · Ôn lại ${format.format(next)}`, "practice-note"));
    }
    const todayMode = mode.value === "today";
    const status = reasons[item.reason] ?? (item.review ? "Ôn lại" : "Từ hôm nay");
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
    const usage = vocabularyUsage.get(item.term);
    if (usage) {
      const [role, definition, phrases, caution] = usage;
      const details = element("details", undefined, "translation-hint");
      const english = element("p", definition);
      const collocations = element("p", phrases.join(" · "));
      english.lang = collocations.lang = "en";
      details.append(element("summary", "Cách dùng"), element("small", role, "practice-note"), english, collocations, element("p", caution));
      example.append(details);
    }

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
    mark.dataset.term = item.term;
    updateLabel(mark, (todayMode ? doneToday : known).has(item.term), todayMode);
    mark.onclick = async () => {
      if (todayMode) {
        if (daily.personal) {
          const learned = !doneToday.has(item.term);
          const date = daily.date;
          mark.disabled = true;
          try {
            await updateDailyWord({ term: item.term, date, done: learned });
            const restoreFocus = mark.isConnected && !byId("words").hidden && (document.activeElement === mark || document.activeElement === document.body);
            render();
            if (restoreFocus) (list.querySelector(`[data-term="${CSS.escape(item.term)}"]`) ?? byId("daily-title")).focus();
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
          scheduleFirstReview(item.term);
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
    daily = dailyVocabulary();
    deviceReviews = read("cards", {}) ?? {};
    doneToday = loadToday();
    known = learnedTerms();
    const todayMode = mode.value === "today";
    deck.disabled = search.disabled = level.disabled = todayMode;
    matching = todayMode ? daily.words.concat(daily.earlier ?? []) : filterVocabulary(deck.value, search.value, level.value).sort((a, b) => deckOrder.get(a.deckId) - deckOrder.get(b.deckId));
    const items = matching.filter(item => todayMode || mode.value === "all" || known.has(item.term) === (mode.value === "learned"));
    const groups = new Map();
    items.forEach((item, index) => {
      let headingText = item.deckLabel;
      if (todayMode) {
        if (daily.earlier?.includes(item)) headingText = "Đã học trước khi đổi trình độ";
        else headingText = item.inTheme === false ? "Mục bổ trợ và ôn xen kẽ" : "Từ vựng theo chủ đề";
      }
      const groupId = todayMode ? headingText : item.deckId;
      if (!groups.has(groupId)) {
        const group = element("section");
        group.className = "word-list-group";
        const heading = element("h3", headingText);
        if (todayMode) heading.tabIndex = -1;
        group.append(heading, element("ul"));
        groups.set(groupId, group);
      }
      groups.get(groupId).lastElementChild.append(createRow(item, index));
    });
    list.replaceChildren(...groups.values());
    updateSummary();
    note.textContent = todayMode || items.length ? "" : mode.value === "learned" && matching.length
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
    if (location.hash === "#words/today") openToday();
    else location.hash = "words/today";
  };
  review.onclick = () => openFlashcards({ deck: deck.value, search: search.value, level: level.value });
  byId("daily-flashcards").onclick = openDailyFlashcards;

  return {
    refresh: render,
    openToday,
    openCatalog() {
      if (mode.value === "today") {
        games.close();
        mode.value = "all";
      }
      render();
    },
    openBudget() { openToday(); games.openBudget(); },
    openQuick() {
      openToday();
      const quick = byId("daily-quick-start");
      if (!quick.hidden && !quick.disabled) quick.click();
    },
    refreshDate() { if (!daily?.personal && daily && daily.date !== dailySession().date) render(); },
    replay: () => games.listen() || listen(lastSpoken),
    reveal: games.reveal,
    leave: games.close
  };
}

function exampleLink(container, label, link) {
  const metadata = element("div");
  metadata.className = "word-list-source";
  metadata.append(label, link);
  container.append(metadata);
}
