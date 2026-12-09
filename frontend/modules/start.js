import { replaceVocabulary } from "../data/vocabulary.js";
import { prompts } from "../prompts.js";
import { initAccountSync } from "./account-sync.js";
import { learning, learningRequest, loadLearning } from "./learning-client.js";
import { initAccountMenu } from "./account.js";

const home = document.getElementById("today-view");
const params = new URLSearchParams(location.search);
if (home && (params.has("prompt") || ["practice", "history"].includes(params.get("view")))) {
  location.replace("./practice.html" + location.search + location.hash);
} else {
  const catalog = !home && learningRequest("catalog", "GET", undefined, AbortSignal.timeout(4000)).then(async data => {
    const { miniTests } = await import("../data/mini-tests.js");
    replaceVocabulary(data.decks, data.words);
    for (const mode of ["speaking", "writing"]) prompts[mode].splice(0, prompts[mode].length, ...data.prompts[mode]);
    miniTests.splice(0, miniTests.length, ...data.miniTests);
  }).catch(() => {});

  await Promise.all([catalog, loadLearning()]);
  initAccountMenu();
  if (home) await import("./today.js");
  await initAccountSync(learning.user);
  if (!home && document.getElementById("study-mobile-select")) await import("./study.js");
  else if (!home) await import("../app.js");
}
