import { element } from "./common.js";
import { canSpeak, speakEnglish } from "./speech.js";

export function showVocabularyNotes(container, words) {
  const list = element("dl");
  list.className = "vocabulary-list";
  const status = element("p");
  status.className = "practice-note";
  status.setAttribute("role", "status");

  for (const { term, ipa, meaning, usage, usageExample } of words) {
    const row = element("div");
    const name = element("dt");
    const english = element("strong", term);
    english.lang = "en";
    const pronunciation = element("span", `/${ipa}/`);
    pronunciation.className = "word-ipa";
    pronunciation.title = "Phiên âm IPA tiếng Anh Mỹ";
    name.append(english, pronunciation);
    if (canSpeak()) {
      const listen = element("button", "Nghe");
      listen.type = "button";
      listen.className = "button subtle vocabulary-listen";
      listen.setAttribute("aria-label", `Nghe cách đọc ${term}`);
      listen.onclick = () => speakEnglish(term, 1, status);
      name.append(listen);
    }
    row.append(name, element("dd", meaning));
    if (usage) {
      const detail = element("dd", usage);
      detail.className = "vocabulary-usage";
      const example = element("dd", usageExample);
      example.className = "vocabulary-usage-example";
      example.lang = "en";
      row.append(detail, example);
    }
    list.append(row);
  }
  container.replaceChildren(list, status);
}
