import { storyPromptId, storyTask } from "../data/travel-stories.js";
import { series, stories } from "../data/story-series.js";
import { readAttempts, saveAttempt } from "../storage.js";
import { element, read, save } from "./common.js";
import { attachReview } from "./inline-coach.js";
import { learning } from "./learning-client.js";
import { storySpeaking } from "./story-speaking.js";
import { storyWords } from "./story-words.js";
import { storyNarration } from "./story-narration.js";
import { readWritingDraft, removeWritingDraft, writeWritingDraft } from "./writing-drafts.js";

function link(label, href, style = "study-link") {
  const a = element("a", label, style);
  a.href = href;
  return a;
}

function artwork(name) {
  const image = element("img", undefined, "story-art");
  image.src = "./assets/" + name + ".jpg";
  image.alt = "";
  image.decoding = "async";
  return image;
}

function overview(root) {
  const header = element("header", undefined, "story-shelf-heading");
  header.append(element("h1", "Truyện song ngữ"), element("p", "Chọn một tập để nghe, nhập vai và viết tiếp câu chuyện."));
  const budget = element("label", "Hôm nay bạn có bao nhiêu thời gian? ", "story-budget");
  const select = element("select");
  for (const [value, label] of [[5, "5 phút · đọc và nói"], [15, "15 phút · nói và viết email"], [30, "30 phút · thử cả hai lựa chọn"]]) select.add(new Option(label, value));
  select.value = read("story-minutes", 15);
  select.onchange = () => save("story-minutes", Number(select.value));
  budget.append(select);
  const list = element("div", undefined, "story-shelf");
  for (const book of series) {
    const card = element("section", undefined, "story-book");
    const intro = element("div", undefined, "story-blurb");
    intro.append(element("small", book.genre + " · " + book.episodes.length + " tập"), element("h2", book.title), element("p", book.description));
    const episodes = element("ol");
    for (const [index, story] of book.episodes.entries()) {
      const item = element("li");
      const a = link("", "#stories/" + story.id, "story-episode");
      a.append(element("small", "Tập " + (index + 1)), element("span", story.title));
      item.append(a);
      episodes.append(item);
    }
    card.append(artwork(book.art), intro, episodes);
    list.append(card);
  }
  root.append(header, budget, list);
  const marked = new Set(read("story-words", []));
  const words = stories.flatMap(s => s.words).filter(([term]) => marked.has(term));
  if (words.length) root.append(storyWords(words, "Ôn cụm từ đã đánh dấu (" + words.length + ")"));
}

function compose(root, story, path, previous, draft, done, isActive) {
  const prompt = storyTask(story, path, "writing");
  const section = element("section", undefined, "story-panel");
  const label = element("label", "Email của bạn");
  const answer = element("textarea");
  Object.assign(answer, { lang: "en", rows: 7, maxLength: 12000, value: draft?.text ?? previous?.text ?? "" });
  label.append(answer);
  const tutor = element("div", undefined, "story-tutor");
  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  const finish = element("button", "Lưu email và đọc kết truyện", "button primary");
  section.append(element("h2", "Viết cho " + path.to), element("p", "Chủ đề · " + path.subject),
    element("p", path.email, "story-task"), label, tutor, finish, status);
  let conflict = false, submitting = false;
  let saved = previous;
  const review = attachReview(tutor, { mode: "writing", prompt, writing: () => answer.value,
    initial: draft ?? previous, onReviewed: async result => {
      if (!draft && saved?.text === answer.value) {
        saved = { ...saved, ...result };
        await saveAttempt(saved);
      } else persist();
    }, onBusy: busy => { finish.disabled = busy || !answer.value.trim(); } });
  function persist() {
    if (conflict) return;
    try {
      draft = writeWritingDraft(draft, { promptId: prompt.id, title: prompt.title, text: answer.value,
        remaining: 600, phase: "writing", ...review.snapshot() });
      status.textContent = "Đã lưu nháp.";
    } catch (error) { conflict = true; status.textContent = error.message; }
  }
  answer.oninput = () => {
    review.refresh();
    finish.disabled = !answer.value.trim();
    done.hidden = true;
    persist();
  };
  finish.disabled = !answer.value.trim();
  finish.onclick = async () => {
    if (submitting || !answer.value.trim()) return;
    submitting = true;
    finish.disabled = answer.readOnly = true;
    try {
      const item = { id: conflict ? crypto.randomUUID() : draft?.id ?? (saved?.text === answer.value ? saved.id : crypto.randomUUID()),
        mode: "writing", prompt, text: answer.value, savedAt: Date.now(), ...review.snapshot() };
      await saveAttempt(item);
      if (!conflict) removeWritingDraft(draft);
      if (!isActive()) return;
      saved = item;
      draft = null;
      conflict = false;
      status.textContent = "Đã lưu email vào Bài đã lưu.";
      done.hidden = false;
      done.scrollIntoView({ block: "nearest" });
    } catch { status.textContent = "Chưa lưu được email. Hãy thử lại."; }
    finally { submitting = false; finish.disabled = answer.readOnly = false; }
  };
  root.append(section);
  return review.dispose;
}

export function initStories() {
  const root = document.getElementById("stories");
  let visit = 0, cleanups = [];
  function leave() {
    visit++;
    for (const cleanup of cleanups) cleanup();
    cleanups = [];
  }
  async function open(id, branch) {
    leave();
    const current = visit;
    const active = () => visit === current;
    const story = stories.find(item => item.id === id);
    root.replaceChildren(link(story ? "‹ Danh sách tập" : "‹ Kho bài", story ? "#stories" : "#library"));
    if (!story) { overview(root); return; }
    const book = series.find(item => item.episodes.includes(story));
    const index = book.episodes.indexOf(story);
    const path = story.paths.find(item => item.id === branch);
    const narration = storyNarration(story);
    cleanups.push(narration.dispose);
    const reader = element("article", undefined, "story-reader");
    const heading = element("header");
    if (!path) heading.append(artwork(story.art ?? book.art));
    heading.append(element("small", book.title + " · Tập " + (index + 1)), element("h1", story.title), element("p", story.place));
    const scene = element(path ? "details" : "section", undefined, "story-scene");
    if (path) scene.append(element("summary", "Đọc lại tình huống"));
    scene.append(element("p", "Chạm vào câu để xem nghĩa. Bấm Nghe cạnh câu để nghe rồi nhắc lại.", "practice-note"), ...story.lines.map(narration.line));
    reader.append(heading, narration.controls, scene, storyWords(story.words, "4 cụm từ đáng học trong tập", narration.stop));
    root.append(reader);
    if (!path) {
      const choices = element("section", undefined, "story-panel");
      choices.append(element("h2", "Nếu là " + (story.hero ?? "Linh") + ", bạn sẽ làm gì?"));
      for (const option of story.paths) choices.append(link(option.choice, "#stories/" + id + "/" + option.id, "story-choice"));
      reader.append(choices);
      return;
    }
    const promptId = storyPromptId(story, path);
    const attempts = await readAttempts().catch(() => []);
    if (!active()) return;
    const latest = mode => attempts.find(a => a.mode === mode && a.prompt?.id === promptId);
    const previous = latest("writing");
    const draft = readWritingDraft(promptId);
    const minutes = read("story-minutes", 15);
    const level = learning.profile?.level;
    const advanced = minutes === 30 || ["B1", "B2", "C1"].includes(level);
    const speak = element("section", undefined, "story-panel");
    const firstCue = story.lines.length + 4 * story.paths.indexOf(path);
    speak.append(link("‹ Đổi cách xử lý", "#stories/" + id), element("h2", path.choice),
      element("strong", path.person), narration.line(path.opening, firstCue), element("p", path.say, "story-task"));
    const starter = element("details");
    starter.append(element("summary", "Gợi ý mở đầu"), element("p", path.starter));
    starter.open = ["A1", "A2"].includes(level);
    speak.append(starter);
    if (advanced) speak.append(element("strong", "Câu hỏi tiếp nối"), narration.line(path.follow, firstCue + 1));
    cleanups.push(storySpeaking(speak, storyTask(story, path, "speaking", advanced), latest("speaking"), narration));
    const next = element("button", "Xem hồi đáp của nhân vật", "button primary");
    const response = element("div", undefined, "story-response");
    const done = element("section", undefined, "story-panel story-ending");
    done.append(element("h2", "Kết truyện"), narration.line(path.ending, firstCue + 3));
    const alternate = story.paths.find(p => p !== path);
    if (minutes === 30) {
      const other = attempts.find(a => a.mode === "writing" && a.prompt?.id === storyPromptId(story, alternate));
      if (other) {
        const compare = element("details");
        compare.append(element("summary", "Đối chiếu với email bạn viết ở nhánh kia"), element("strong", other.prompt.subject),
          element("p", other.text, "saved-writing"));
        done.append(compare);
      }
      done.append(link("Thử cách còn lại · " + alternate.choice, "#stories/" + id + "/" + alternate.id, "story-choice"));
    }
    const nextEpisode = book.episodes[index + 1];
    done.append(nextEpisode ? link("Đọc tập tiếp · " + nextEpisode.title, "#stories/" + nextEpisode.id) : link("Khám phá bộ truyện khác", "#stories"));
    done.hidden = !previous || Boolean(draft);
    const continued = Boolean(draft || previous || read("story-turn." + promptId, false));
    response.hidden = !continued;
    next.hidden = continued;
    next.onclick = () => {
      response.hidden = false;
      next.hidden = true;
      save("story-turn." + promptId, true);
      response.scrollIntoView({ block: "start" });
    };
    const reply = element("section", undefined, "story-panel");
    reply.append(element("h2", "Hồi đáp của " + path.person.split(" · ")[0]), narration.line(path.turn, firstCue + 2));
    if (minutes === 5) reply.append(link("Dừng sau phần nói · về danh sách", "#stories"));
    response.append(reply);
    cleanups.push(compose(response, story, path, previous, draft, done, active));
    response.append(done);
    speak.append(next);
    reader.append(speak, response);
  }
  return { open, leave };
}
