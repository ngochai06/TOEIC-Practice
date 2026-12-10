import { stories, storyPromptId, storyTask } from "../data/travel-stories.js";
import { readAttempts, saveAttempt } from "../storage.js";
import { element, read, save } from "./common.js";
import { attachReview } from "./inline-coach.js";
import { learning } from "./learning-client.js";
import { storySpeaking } from "./story-speaking.js";
import { storyWords } from "./story-words.js";
import { readWritingDraft, removeWritingDraft, writeWritingDraft } from "./writing-drafts.js";

function link(label, href, style = "study-link") {
  const a = element("a", label, style);
  a.href = href;
  return a;
}

function line([english, vietnamese]) {
  const pair = element("details", undefined, "story-line");
  const summary = element("summary", english);
  summary.lang = "en";
  pair.append(summary, element("p", vietnamese));
  return pair;
}

function overview(root) {
  const header = element("header", undefined, "story-cover");
  const copy = element("div");
  copy.append(element("p", "Truyện song ngữ · 3 tập"), element("h1", "Chuyến công tác đầu tiên"),
    element("p", "Trong vali của Linh có một chiếc áo đầu bếp lạ. Còn chiếc USB cô cần cho cuộc họp thì đi đâu mất rồi?"));
  const image = element("img");
  image.src = "./assets/story-cover.jpg";
  image.alt = "";
  header.append(copy, image);
  const budget = element("label", "Hôm nay bạn có bao nhiêu thời gian? ", "story-budget");
  const select = element("select");
  for (const [value, label] of [[5, "5 phút · đọc và nói"], [15, "15 phút · nói và viết email"], [30, "30 phút · thử cả hai lựa chọn"]]) select.add(new Option(label, value));
  select.value = read("story-minutes", 15);
  select.onchange = () => save("story-minutes", Number(select.value));
  budget.append(select);
  const list = element("div", undefined, "story-episodes");
  for (const [index, story] of stories.entries()) {
    const a = link("", "#stories/" + story.id, "story-episode");
    a.append(element("small", "Tập " + (index + 1) + " · " + story.place),
      element("h2", story.title), element("span", story.english));
    list.append(a);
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
    const index = stories.indexOf(story);
    const path = story.paths.find(item => item.id === branch);
    const reader = element("article", undefined, "story-reader");
    const heading = element("header");
    heading.append(element("small", "Tập " + (index + 1) + " · " + story.place), element("h1", story.title));
    const scene = element(path ? "details" : "section", undefined, "story-scene");
    if (path) scene.append(element("summary", "Đọc lại tình huống"));
    scene.append(element("p", "Chạm vào câu tiếng Anh để xem nghĩa tiếng Việt.", "practice-note"), ...story.lines.map(line));
    reader.append(heading, scene, storyWords(story.words, "4 cụm từ đáng học trong tập"));
    root.append(reader);
    if (!path) {
      const choices = element("section", undefined, "story-panel");
      choices.append(element("h2", "Nếu là Linh, bạn sẽ làm gì?"));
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
    speak.append(link("‹ Đổi cách xử lý", "#stories/" + id), element("h2", path.choice),
      element("strong", path.person), line(path.opening), element("p", path.say, "story-task"));
    const starter = element("details");
    starter.append(element("summary", "Gợi ý mở đầu"), element("p", path.starter));
    starter.open = ["A1", "A2"].includes(level);
    speak.append(starter);
    if (advanced) speak.append(element("strong", "Câu hỏi tiếp nối"), line(path.follow));
    cleanups.push(storySpeaking(speak, storyTask(story, path, "speaking", advanced), latest("speaking")));
    const next = element("button", "Xem hồi đáp của nhân vật", "button primary");
    const response = element("div", undefined, "story-response");
    const done = element("section", undefined, "story-panel story-ending");
    done.append(element("h2", "Kết truyện"), line(path.ending));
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
    done.append(stories[index + 1] ? link("Đọc tập tiếp · " + stories[index + 1].title, "#stories/" + stories[index + 1].id) : link("Trở về danh sách tập", "#stories"));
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
    reply.append(element("h2", "Hồi đáp của " + path.person.split(" · ")[0]), line(path.turn));
    if (minutes === 5) reply.append(link("Dừng sau phần nói · về danh sách", "#stories"));
    response.append(reply);
    cleanups.push(compose(response, story, path, previous, draft, done, active));
    response.append(done);
    speak.append(next);
    reader.append(speak, response);
  }
  return { open, leave };
}
