import { articles } from "../data/news.js";
import { newsCues } from "../data/news-cues.js";
import { readAttempts } from "../storage.js";
import { element, read, save } from "./common.js";
import { composeEmail } from "./reading-email.js";
import { storyNarration } from "./story-narration.js";
import { storySpeaking } from "./story-speaking.js";
import { storyWords } from "./story-words.js";
import { readWritingDraft } from "./writing-drafts.js";

function link(label, href, style) {
  const a = element("a", label, style);
  a.href = href;
  return a;
}

function picture(article) {
  const img = element("img");
  img.src = "./assets/news-" + article.id + ".jpg";
  img.alt = "";
  img.decoding = "async";
  return img;
}

function articleLink(article, style) {
  const a = link("", "#news/" + article.id, style);
  const title = element("h2", article.title);
  title.lang = "en";
  a.append(picture(article), element("small", article.section + " · " + article.level), title, element("p", article.vi));
  return a;
}

function frontPage(root) {
  const masthead = element("header", undefined, "news-masthead");
  masthead.append(element("h1", "Báo song ngữ"), element("p", "Đời sống, cộng đồng và đô thị"));
  const grid = element("div", undefined, "news-front");
  for (const article of articles) grid.append(articleLink(article, "news-teaser"));
  root.append(masthead, grid);
  const marked = new Set(read("news-words", []));
  const words = articles.flatMap(article => article.words).filter(([term]) => marked.has(term));
  if (words.length) root.append(storyWords(words, "Cụm từ đã đánh dấu (" + words.length + ")", undefined,
    { kind: "news", source: "Báo song ngữ", markedOnly: true }));
}

export function initNews() {
  const root = document.getElementById("news");
  let generation = 0, cleanups = [];
  function leave() {
    generation++;
    window.speechSynthesis?.cancel();
    for (const cleanup of cleanups) cleanup();
    cleanups = [];
  }
  async function open(id) {
    leave();
    const current = generation;
    const article = articles.find(item => item.id === id);
    root.replaceChildren(article ? link("‹ Trang báo", "#news", "study-link") : link("‹ Kho bài", "#library", "study-link"));
    if (!article) { frontPage(root); return; }
    const reader = element("article", undefined, "news-reader");
    const header = element("header");
    const title = element("h1", article.title);
    title.lang = "en";
    header.append(element("small", [article.section, article.place, article.level].join(" · ")), title,
      element("h2", article.vi), element("p", article.deck), picture(article));
    const narration = storyNarration(article, newsCues[id], "Nghe cả bài");
    cleanups.push(narration.dispose);
    const body = element("div", undefined, "news-copy");
    const paragraphs = article.lines.map(narration.line);
    const translate = element("label", undefined, "news-translate");
    const check = element("input");
    check.type = "checkbox";
    check.checked = read("news-bilingual", false);
    const pairs = paragraphs.map(row => row.querySelector("details"));
    for (const pair of pairs) {
      pair.open = check.checked;
      pair.ontoggle = () => {
        check.checked = pairs.every(p => p.open);
        check.indeterminate = !check.checked && pairs.some(p => p.open);
      };
    }
    check.onchange = () => {
      save("news-bilingual", check.checked);
      for (const pair of pairs) pair.open = check.checked;
    };
    translate.append(check, " Hiện toàn bộ bản dịch");
    body.append(translate, ...paragraphs);
    const source = element("p", "Nguồn bài đọc · ", "news-source");
    source.append(link(article.source[0], article.source[1], "study-link"));
    const glossary = storyWords(article.words, article.words.length + " cụm từ trong bài", narration.stop,
      { kind: "news", source: "Báo song ngữ · " + article.vi });
    const practice = element("details", undefined, "news-practice");
    practice.append(element("summary", "Luyện nói và viết từ bài báo"));
    const related = element("nav", undefined, "news-related");
    related.setAttribute("aria-label", "Bài đọc tiếp");
    related.append(element("h2", "Đọc tiếp"), ...articles.filter(other => other !== article)
      .map(other => link(other.vi, "#news/" + other.id, "study-link")));
    reader.append(header, narration.controls, body, source, glossary, practice, related);
    root.append(reader);
    const promptId = "news-" + id;
    const context = article.lines.map(([en]) => en).join(" ");
    const attempts = await readAttempts().catch(() => []);
    if (generation !== current) return;
    const latest = mode => attempts.find(a => a.mode === mode && a.prompt?.id === promptId);
    const speaking = element("section", undefined, "story-panel");
    speaking.append(element("h2", "Tóm tắt bằng lời của bạn"), element("p", article.speaking));
    const prompt = { id: promptId, title: article.title, text: context };
    cleanups.push(storySpeaking(speaking, { ...prompt, question: article.speaking }, latest("speaking"), narration));
    const done = element("div");
    done.hidden = true;
    done.append(link("Xem email trong Bài đã lưu", "./practice.html?view=history", "study-link"));
    const draft = readWritingDraft(promptId);
    if (draft) practice.open = true;
    practice.append(speaking);
    cleanups.push(composeEmail(practice, { ...prompt, kind: "email", sender: "Reader", subject: article.subject,
      message: "To: " + article.recipient, instruction: article.email }, article.recipient, latest("writing"),
      draft, done, () => generation === current, "Lưu email"));
    practice.append(done);
  }
  return { open, leave };
}
