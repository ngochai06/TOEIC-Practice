import { initLR } from "./lr.js";
import { markSection } from "./navigation.js";
import { initSentenceLesson } from "./sentence-lesson.js";
import { initCards } from "./cards.js";
import { initCloze } from "./cloze.js";
import { provider } from "./coach.js";
import { initGuidedPractice } from "./guided-practice.js";
import { initListening } from "./listening.js";
import { initMiniTest } from "./mini-test.js";
import { initStories } from "./stories.js";
import { initNews } from "./news.js";
import { initRoadmap } from "./roadmap.js";
import { initSpeaking } from "./speaking.js";
import { clickShortcut, initShortcuts } from "./shortcuts.js";
import { initTranslation } from "./translation.js";
import { initTutor } from "./tutor.js";
import { initWordList } from "./word-list.js";
import { dailyVocabularyKey } from "./daily-vocabulary.js";
import { initAccount } from "./account.js";
import { initNotebook } from "./notebook.js";
import { notebookKey } from "./notebook-data.js";
import { recallReviewKey } from "./daily-recall.js";
import { storageKey } from "./common.js";
import { learning, refreshPlan } from "./learning-client.js";

const defaultSection = new URLSearchParams(location.search).has("deck") ? "vocab" : "library";
const engineStatus = provider();
const speaking = initSpeaking(engineStatus);
const panels = { lr: initLR(), typing: initSentenceLesson(), speak: speaking, listen: initListening(), mini: initMiniTest(), stories: initStories(), news: initNews() };
const cards = initCards();
const notebook = initNotebook();
const guided = initGuidedPractice();
const words = initWordList(filters => {
  cards.openLearned(filters);
  location.hash = "vocab";
}, () => {
  cards.openToday();
  location.hash = "vocab";
}, engineStatus);
panels.words = words;
const layout = document.querySelector(".study-layout");
// Keep the current lesson hash when skipping navigation.
document.querySelector(".skip-link").onclick = event => {
  event.preventDefault();
  document.getElementById("main-content").focus();
};
const mobileSelect = document.getElementById("study-mobile-select");
const links = new Map();
for (const group of layout.querySelectorAll(".study-nav-group")) {
  const options = document.createElement("optgroup");
  options.label = group.dataset.label;
  for (const link of group.querySelectorAll("a")) {
    const section = link.hash.slice(1);
    links.set(section, link);
    options.append(new Option(link.querySelector(".nav-label").textContent, section));
  }
  mobileSelect.append(options);
}
mobileSelect.onchange = () => { location.hash = mobileSelect.value; };
const compactLayout = window.matchMedia("(max-width: 760px)");
function updateOptionsVisibility() {
  for (const options of layout.querySelectorAll(".practice-options")) options.open = !compactLayout.matches;
}
compactLayout.addEventListener("change", updateOptionsVisibility);
updateOptionsVisibility();
let activeTab;

function show() {
  const [section, term, branch] = location.hash.slice(1).split("/");
  const tab = links.has(section) ? section : defaultSection;
  const changing = activeTab !== tab;
  if (changing) {
    window.speechSynthesis?.cancel();
    panels[activeTab]?.leave();
  }
  activeTab = tab;
  layout.classList.toggle("study-overview", ["library", "notebook", "stories", "news", "typing", "lr"].includes(tab));
  markSection(["cloze", "vocab"].includes(tab) ? "words" :
    ["stories", "news", "guide-email", "guide-speaking", "speak", "translate"].includes(tab) ? "library" : tab);
  document.title = `${links.get(tab).querySelector(".nav-label").textContent} · TOEIC Practice Room`;
  for (const [id, link] of links) {
    document.getElementById(id).hidden = id !== tab;
    if (id === tab) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
  mobileSelect.value = tab;
  if (tab === "lr") panels.lr.open(term, branch);
  if (tab === "typing") panels.typing.open(term, branch);
  if (tab === "stories") panels.stories.open(term, branch);
  if (tab === "news") panels.news.open(term);
  if (tab === "words" && term === "today") words.openToday();
  else if (tab === "words" && term === "session") words.openBudget();
  else if (tab === "words" && term === "quick") words.openQuick();
  else if (tab === "words") words.openCatalog();
  if (changing && tab === "vocab") cards.refresh();
  if (changing && tab === "cloze") cloze.refresh();
  if (tab === "guide-email") guided.openEmail(term);
  if (tab === "guide-speaking") guided.openSpeaking(term);
  if (tab === "notebook") {
    let entry;
    try { entry = term && decodeURIComponent(term); } catch { /* Fall back to the first entry for an invalid link. */ }
    notebook.refresh(entry);
    if (entry && new URLSearchParams(location.search).has("retry") && document.getElementById("notebook-select").value === entry)
      document.getElementById("notebook-start").click();
  }
  if (tab === "mini" && term) panels.mini.selectSet(term);
  if ((changing || tab === "stories" || tab === "news") && layout.getBoundingClientRect().top < 0) layout.scrollIntoView({ block: "start" });
  if (tab === "speak" && term) {
    try {
      speaking.openTerm(decodeURIComponent(term));
      document.getElementById("speak-heading").focus();
    }
    catch (error) { if (!(error instanceof URIError)) throw error; }
  }
}
const cloze = initCloze();
initTranslation();
initRoadmap();
initTutor(engineStatus);
initAccount();
show();
initShortcuts(() => activeTab, {
  lr: { Control: panels.lr.toggle },
  typing: { Control: panels.typing.listen, Alt: panels.typing.reveal },
  words: { Control: words.replay, Alt: words.reveal },
  vocab: { Enter: cards.enter, Control: () => clickShortcut("card-listen"), Alt: cards.reveal },
  cloze: { Alt: () => clickShortcut("cloze-reveal") },
  listen: { Control: () => clickShortcut("listening-play"), Alt: () => clickShortcut("dictation-reveal") },
  speak: { Enter: () => clickShortcut("speech-next"), Control: speaking.replay },
  translate: { Alt: () => clickShortcut("translate-reveal") }
});
window.addEventListener("hashchange", show);
window.addEventListener("pageshow", event => { if (event.persisted && ["stories", "news", "typing", "lr"].includes(activeTab)) show(); });
window.addEventListener("storage", event => {
  if (activeTab === "notebook" && [null, storageKey(notebookKey), storageKey("cloze.mistakes")].includes(event.key) &&
      document.getElementById("notebook-practice").hidden && !document.getElementById("notebook-add").open) notebook.refresh();
  if (event.key !== null && ![storageKey("cards"), storageKey("learned"), storageKey("roadmap"), storageKey(dailyVocabularyKey), storageKey(recallReviewKey)].includes(event.key)) return;
  if (activeTab === "words") words.refresh();
  if (activeTab === "vocab" && event.key !== storageKey(dailyVocabularyKey)) cards.refresh();
});
window.addEventListener("learning-plan", () => {
  if (activeTab === "words") words.refresh();
  if (activeTab === "vocab") cards.refresh();
});
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) return;
  if (!learning.profile) {
    if (activeTab === "words") words.refreshDate();
    if (activeTab === "vocab") cards.refresh();
    return;
  }
  try { await refreshPlan(); window.dispatchEvent(new Event("learning-plan")); }
  catch { /* Keep the previously loaded plan when temporarily offline. */ }
});
window.addEventListener("pagehide", () => {
  window.speechSynthesis?.cancel();
  panels[activeTab]?.leave(true);
});
