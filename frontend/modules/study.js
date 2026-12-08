import { initCards } from "./cards.js";
import { initCloze } from "./cloze.js";
import { provider } from "./coach.js";
import { initGuidedPractice } from "./guided-practice.js";
import { initListening } from "./listening.js";
import { initMiniTest } from "./mini-test.js";
import { initRoadmap } from "./roadmap.js";
import { initSpeaking } from "./speaking.js";
import { clickShortcut, initShortcuts } from "./shortcuts.js";
import { initTranslation } from "./translation.js";
import { initTutor } from "./tutor.js";
import { dailyVocabularyKey, initWordList } from "./word-list.js";
import { initAccount } from "./account.js";
import { storageKey } from "./common.js";
import { learning, refreshPlan } from "./learning-client.js";

const defaultSection = new URLSearchParams(location.search).has("deck") ? "vocab" : "words";
const engineStatus = provider();
const speaking = initSpeaking(engineStatus);
const panels = { speak: speaking, listen: initListening(), mini: initMiniTest() };
const cards = initCards();
const guided = initGuidedPractice();
const words = initWordList(filters => {
  cards.openLearned(filters);
  location.hash = "vocab";
}, () => {
  cards.openToday();
  location.hash = "vocab";
});
const layout = document.querySelector(".study-layout");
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
  const [section, term] = location.hash.slice(1).split("/");
  const tab = links.has(section) ? section : defaultSection;
  const changing = activeTab !== tab;
  if (changing) {
    window.speechSynthesis?.cancel();
    panels[activeTab]?.leave();
  }
  activeTab = tab;
  for (const [id, link] of links) {
    document.getElementById(id).hidden = id !== tab;
    if (id === tab) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
  mobileSelect.value = tab;
  if (tab === "words" && term === "today") words.openToday();
  else if (changing && tab === "words") words.refresh();
  if (changing && tab === "vocab") cards.refresh();
  if (tab === "guide-email") guided.openEmail(term);
  if (tab === "guide-speaking") guided.openSpeaking(term);
  if (tab === "mini" && term) panels.mini.selectSet(term);
  if (changing && layout.getBoundingClientRect().top < 0) layout.scrollIntoView({ block: "start" });
  if (tab === "speak" && term) {
    try {
      speaking.openTerm(decodeURIComponent(term));
      document.getElementById("speak-heading").focus();
    }
    catch (error) { if (!(error instanceof URIError)) throw error; }
  }
}
initCloze();
initTranslation();
initRoadmap();
initTutor(engineStatus);
initAccount();
show();
initShortcuts(() => activeTab, {
  words: { Control: words.replay },
  vocab: { Enter: cards.enter, Control: () => clickShortcut("card-listen"), Alt: cards.reveal },
  cloze: { Alt: () => clickShortcut("cloze-reveal") },
  listen: { Control: () => clickShortcut("listening-play"), Alt: () => clickShortcut("dictation-reveal") },
  speak: { Enter: () => clickShortcut("speech-next"), Control: speaking.replay },
  translate: { Alt: () => clickShortcut("translate-reveal") }
});
window.addEventListener("hashchange", show);
window.addEventListener("storage", event => {
  if (event.key !== null && ![storageKey("cards"), storageKey("learned"), storageKey(dailyVocabularyKey)].includes(event.key)) return;
  if (activeTab === "words") words.refresh();
  if (activeTab === "vocab" && event.key !== storageKey(dailyVocabularyKey)) cards.refresh();
});
window.addEventListener("learning-plan", () => {
  if (activeTab === "words") words.refresh();
  if (activeTab === "vocab") cards.refresh();
});
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) return;
  if (!learning.profile) { if (activeTab === "words") words.refreshDate(); return; }
  try { await refreshPlan(); window.dispatchEvent(new Event("learning-plan")); }
  catch { /* Keep the previously loaded plan when temporarily offline. */ }
});
window.addEventListener("pagehide", () => {
  window.speechSynthesis?.cancel();
  panels[activeTab]?.leave();
});
