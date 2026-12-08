import { replaceVocabulary } from "../data/vocabulary.js";
import { prompts } from "../prompts.js";
import { miniTests } from "../data/mini-tests.js";
import { learningRequest, loadLearning } from "./learning-client.js";

const catalog = learningRequest("catalog", "GET", undefined, AbortSignal.timeout(4000)).then(data => {
  replaceVocabulary(data.decks, data.words);
  for (const mode of ["speaking", "writing"]) prompts[mode].splice(0, prompts[mode].length, ...data.prompts[mode]);
  miniTests.splice(0, miniTests.length, ...data.miniTests);
}).catch(() => {});

await Promise.all([catalog, loadLearning()]);
if (document.getElementById("study-mobile-select")) await import("./study.js");
else await import("../app.js");
