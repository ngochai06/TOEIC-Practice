import { replaceVocabulary } from "../data/vocabulary.js";
import { prompts } from "../prompts.js";
import { miniTests } from "../data/mini-tests.js";
import { learningRequest, loadLearning } from "./learning-client.js";
import { initAccountMenu } from "./account.js";

const home = document.getElementById("today-view");
const params = new URLSearchParams(location.search);
if (home && (params.has("prompt") || ["practice", "history"].includes(params.get("view")))) {
  location.replace("./practice.html" + location.search + location.hash);
} else {
  const catalog = learningRequest("catalog", "GET", undefined, AbortSignal.timeout(4000)).then(data => {
    replaceVocabulary(data.decks, data.words);
    for (const mode of ["speaking", "writing"]) prompts[mode].splice(0, prompts[mode].length, ...data.prompts[mode]);
    miniTests.splice(0, miniTests.length, ...data.miniTests);
  }).catch(() => {});

  await Promise.all([catalog, loadLearning()]);
  initAccountMenu();
  if (home) await import("./today.js");
  else if (document.getElementById("study-mobile-select")) await import("./study.js");
  else await import("../app.js");
}
