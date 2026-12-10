import { element, read, save } from "./common.js";
import { sameEnglishWords } from "./english-answer.js";
import { recordWordMistake, resolveWordMistake } from "./notebook-data.js";
import { canSpeak, speakEnglish } from "./speech.js";

export function storyWords(words, title, beforeListen, { kind = "story", source = "Truyện song ngữ", markedOnly = false } = {}) {
  const section = element("details", undefined, "story-glossary");
  const summary = element("summary", title);
  section.append(summary);
  const storage = kind + "-words";
  for (const [term, meaning, example] of words) {
    const card = element("article");
    const heading = element("h4", term);
    heading.lang = "en";
    const sentence = element("p", example);
    sentence.lang = "en";
    const status = element("p", "", "practice-note");
    status.setAttribute("role", "status");
    const bookmark = element("button", undefined, "button subtle");
    bookmark.type = "button";
    function mark() {
      const selected = read(storage, []).includes(term);
      bookmark.setAttribute("aria-pressed", String(selected));
      bookmark.textContent = selected ? "Đã đánh dấu" : "Đánh dấu để ôn";
    }
    bookmark.onclick = () => {
      const saved = new Set(read(storage, []));
      if (saved.has(term)) saved.delete(term); else saved.add(term);
      save(storage, [...saved]);
      mark();
      if (markedOnly && !saved.has(term)) {
        card.remove();
        const count = section.querySelectorAll("article").length;
        summary.textContent = "Cụm từ đã đánh dấu (" + count + ")";
        if (!count) section.open = false;
        summary.focus();
      }
    };
    mark();
    const actions = element("div", undefined, "actions");
    actions.append(bookmark);
    if (canSpeak()) {
      const listen = element("button", "Nghe cụm từ", "text-button");
      listen.type = "button";
      listen.onclick = () => { beforeListen?.(); speakEnglish(term, 0.9, status); };
      actions.append(listen);
    }
    const quiz = element("button", "Tự điền lại", "text-button");
    quiz.type = "button";
    const form = element("form");
    const question = example.toLowerCase().indexOf(term.toLowerCase());
    const cloze = example.slice(0, question) + "____" + example.slice(question + term.length);
    const label = element("label", cloze);
    const input = element("input");
    Object.assign(input, { required: true, maxLength: 120, lang: "en", autocomplete: "off" });
    const check = element("button", "Kiểm tra", "button subtle");
    label.append(input);
    form.append(label, check);
    form.hidden = true;
    quiz.onclick = () => {
      form.hidden = !form.hidden;
      heading.hidden = sentence.hidden = !form.hidden;
      quiz.textContent = form.hidden ? "Tự điền lại" : "Xem lại cụm từ";
      input.value = status.textContent = "";
      if (!form.hidden) input.focus();
    };
    form.onsubmit = e => {
      e.preventDefault();
      if (sameEnglishWords(input.value, term)) {
        resolveWordMistake(kind, term);
        status.textContent = "Đúng rồi! " + example;
      } else {
        recordWordMistake(kind, { term, meaning, example }, { question: cloze, submitted: input.value, source });
        status.textContent = "Chưa khớp. Câu này đã vào Sổ lỗi. Bạn có thể thử lại hoặc mở cụm từ.";
      }
    };
    actions.append(quiz);
    card.append(heading, element("p", meaning), sentence, actions, form, status);
    section.append(card);
  }
  return section;
}
