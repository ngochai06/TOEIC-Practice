import { storedLesson } from "./lesson-bank.js";
import { openPicker } from "./lesson-picker.js";
import { showComparison } from "./lesson-comparison.js";
import { englishWords } from "./english-answer.js";
import { learning } from "./learning-client.js";
import { sentenceLessons } from "../data/sentence-lessons.js";
import { byId, element, save } from "./common.js";
import { icon } from "./navigation.js";
import { notebookEntries, recordWordMistake, resolveWordMistake } from "./notebook-data.js";
import { gradeTyping, lessonState, resumeLesson, stages, stageLabels, completeItem } from "./sentence-progress.js";
import { startOutput } from "./sentence-output.js";
import { speakEnglish } from "./speech.js";

const symbols = ["keyboard", "mic", "pen", "chart"];
const route = (lesson, stage) => "#typing/" + lesson.id + "/" + stage;
const number = lesson => String(lesson.index + 1).padStart(2, "0");

function renderStages(lesson, stage) {
  const { completed, next } = lessonState(lesson);
  const nav = byId("course-stages");
  nav.replaceChildren();
  stages.forEach((key, i) => {
    if (lesson.mode && i === (lesson.mode === "speaking" ? 2 : 1)) return;
    const link = element("a");
    link.href = route(lesson, key);
    if (lesson.mode && stages.indexOf(next) < i) {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
    }
    const label = !lesson.mode ? stageLabels[i] : i === 3 ? "Đối chiếu" : i === 2 ? "Tự viết" : i === 1 ? "Tự nói" : "Gõ câu";
    link.append(icon(symbols[i]), label);
    if (key === stage) link.setAttribute("aria-current", "step");
    if (completed[i]) link.append(element("span", "Đã xong", "sr-only"), icon("check"));
    nav.append(link);
  });
}

function renderSide(lesson, stage) {
  byId("topic-situation").replaceChildren(icon(lesson.icon), lesson.mode ? "Đề gốc" : "Tình huống");
  byId("scenario").textContent = lesson.task || lesson.situation;
  byId("scenario").lang = lesson.mode ? "en" : "vi";
  byId("course-outline").parentElement.hidden = !!lesson.mode && stage !== "type" && stage !== "review";
  const typing = stage === "type";
  byId("course-outline").replaceChildren(icon(typing ? "book" : "bulb"), typing ? "Nội dung bài" : "Cụm từ áp dụng");
  const list = byId("topic-list");
  list.replaceChildren();
  lesson.phrases.forEach((phrase, i) => {
    const block = element("div");
    if (typing) {
      block.append(element("span", i + 1), element("strong", phrase.vi), element("small"));
    } else {
      const en = element("strong", phrase.en);
      en.lang = "en";
      block.append(en, element("small", phrase.vi));
    }
    list.append(block);
  });
}

function startTyping(lesson, work, retryIndex) {
  work.replaceChildren(byId("typing-template").content.cloneNode(true));
  const input = byId("type-answer");
  const mode = byId("type-mode");
  const feedback = byId("type-status");
  const hint = byId("type-hint");
  const submit = byId("type-submit");
  const items = lesson.items;
  let index, item, correct, helped;
  mode.disabled = retryIndex != null;
  mode.value = "translate";

  function progress() {
    const { typed } = lessonState(lesson);
    byId("type-meter").replaceChildren(...typed.map((time, i) =>
      element("span", "", time ? "done" : i === index ? "now" : "")));
    [...byId("topic-list").children].forEach((row, i) => {
      row.classList.toggle("current", i === Math.floor(index / 3));
      row.lastChild.textContent = typed.slice(i * 3, i * 3 + 3).filter(Boolean).length + "/3";
    });
  }

  function display(show) {
    byId("type-meaning").textContent = mode.value === "listen" && !show ? "Nghe và gõ lại bằng tiếng Anh" : item.vi;
    const model = byId("type-model");
    model.replaceChildren();
    for (const word of item.en.split(" ")) {
      if (model.childElementCount) model.append(" ");
      model.append(element("span", show ? word : "___"));
    }
    byId("type-detail").textContent = show && item.ipa ? "/" + item.ipa + "/ · " + item.type :
      show ? "" : item.en.split(" ").length + " từ";
    hint.hidden = show;
    trackWords();
  }

  function trackWords() {
    const typed = englishWords(input.value);
    const target = englishWords(item.en);
    const spans = byId("type-model").children;
    for (let i = 0; i < spans.length; i++) {
      const hit = typed[i] === target[i];
      spans[i].className = hit ? "matched" : "";
      if (!hint.hidden) spans[i].textContent = hit ? item.en.split(" ")[i] : "___";
    }
  }
  input.oninput = () => {
    if (input.hasAttribute("aria-invalid")) {
      input.removeAttribute("aria-invalid");
      feedback.className = "";
      feedback.textContent = "Gõ lại rồi nhấn Enter để kiểm tra.";
    }
    trackWords();
  };

  const status = byId("type-voice");
  let playback = 0;

  function listen(rate = 1, automatic = false) {
    const current = ++playback;
    input.onclick = input.onkeydown = null;
    speakEnglish(item.en, rate, status, undefined, error => {
      if (current !== playback || !input.isConnected || correct) return;
      if (automatic && (error === "not-allowed" || error === "synthesis-failed")) {
        status.textContent = "Chạm vào ô trả lời hoặc bắt đầu gõ để nghe câu mẫu.";
        input.onclick = input.onkeydown = event => {
          if (event.type === "keydown" && event.key.length !== 1) return;
          if (!correct) listen(rate);
        };
      } else {
        status.textContent = "Chưa phát được câu mẫu. Hãy kiểm tra giọng tiếng Anh trên thiết bị rồi bấm Nghe lại.";
      }
    });
    return true;
  }

  function remember(reason) {
    if (helped) return;
    helped = true;
    recordWordMistake("typing", { term: item.en, meaning: item.vi },
      { question: item.vi, lang: "vi", source: "Gõ câu", submitted: input.value.trim(), reason });
  }

  function reveal() {
    if (hint.hidden) return false;
    remember("revealed");
    display(true);
    feedback.textContent = "Đã lưu vào Sổ lỗi. Gõ lại mẫu để tiếp tục.";
    input.focus({ preventScroll: true });
    return true;
  }

  function present(i, focus = true) {
    index = i;
    item = items[i];
    correct = helped = input.readOnly = false;
    input.value = feedback.className = byId("type-voice").textContent = "";
    input.removeAttribute("aria-invalid");
    feedback.textContent = "Bỏ qua chữ hoa và dấu câu. Nhấn Enter để kiểm tra.";
    byId("type-counter").textContent = (i + 1) + " / " + items.length + "  ·  " + item.kind;
    byId("type-prev").disabled = !index || retryIndex != null;
    submit.textContent = "Kiểm tra";
    progress();
    display(mode.value === "copy");
    listen(1, true);
    if (focus) input.focus({ preventScroll: true });
  }

  byId("type-play").onclick = () => listen();
  byId("type-slow").onclick = () => listen(0.65);
  hint.onclick = reveal;
  byId("type-prev").onclick = () => present(index - 1);
  mode.onchange = () => present(index);
  byId("type-form").onsubmit = event => {
    event.preventDefault();
    if (correct) {
      if (retryIndex != null) location.hash = route(lesson, "review");
      else if (index + 1 < items.length) present(index + 1);
      else location.hash = route(lesson, lesson.mode || "speaking");
      return;
    }
    const result = gradeTyping(input.value, item.en);
    input.focus({ preventScroll: true });
    if (!result.correct) {
      if (input.value.trim()) remember("wrong");
      input.setAttribute("aria-invalid", "true");
      feedback.className = "type-error";
      feedback.textContent = result.error;
      return;
    }
    correct = input.readOnly = true;
    input.removeAttribute("aria-invalid");
    if (!helped && mode.value !== "copy") resolveWordMistake("typing", item.en);
    completeItem(lesson, index, learning.profile?.zone);
    renderStages(lesson, "type");
    progress();
    display(true);
    feedback.className = "type-correct";
    feedback.textContent = "Chính xác!" + (helped ? " Đã thêm vào Sổ lỗi để ôn lại." : "");
    submit.textContent = retryIndex != null ? "Về ôn lại" : index + 1 < items.length ? "Tiếp theo" : lesson.mode === "writing" ? "Tự viết bài" : "Sang Speaking";
  };
  const first = lessonState(lesson).typed.findIndex(t => !t);
  present(retryIndex ?? Math.max(0, first), !matchMedia("(pointer: coarse)").matches);
  return { listen, reveal };
}

function review(lesson, work, retry) {
  const state = lessonState(lesson);
  const errors = new Set(notebookEntries().filter(entry => !entry.resolved).map(entry => entry.id));
  const retryIndex = lesson.items.findIndex(item => errors.has("typing:" + item.en));
  const complete = state.next === "review";
  work.replaceChildren(element("h2", complete ? "Đã hoàn thành chủ đề" : "Tiến độ của bạn"));
  const results = element("div", undefined, "course-results");
  const labels = [state.count + "/" + lesson.items.length + " lượt đúng", "Đã lưu bài nói", "Đã lưu email"];
  state.completed.forEach((done, i) => {
    const row = element("a");
    row.href = route(lesson, stages[i]);
    row.append(icon(symbols[i]), stageLabels[i], element("strong", done || !i ? labels[i] : "Làm bài"), icon("arrow"));
    results.append(row);
  });
  work.append(results);
  if (retryIndex !== -1) {
    const again = element("button", "Gõ lại câu cần ôn", "button subtle");
    again.onclick = () => retry(retryIndex);
    work.append(again);
  }
  const next = sentenceLessons.slice(lesson.index + 1).find(l => lessonState(l).next !== "review") ?? resumeLesson();
  const actions = element("div", undefined, "type-bottom");
  const history = element("a", "Bài đã lưu");
  history.href = "./practice.html?view=history";
  const link = element("a", !complete ? "Tiếp tục bài" : next === lesson ? "Ôn từ đầu" : next.title, "button primary");
  link.href = !complete ? route(lesson, state.next) : route(next, next === lesson ? "type" : lessonState(next).next);
  link.append(icon("arrow"));
  actions.append(history, link);
  work.append(actions);
}

export function initSentenceLesson() {
  const work = byId("course-work");
  const select = byId("topic-select");
  for (const lesson of sentenceLessons) select.append(new Option(number(lesson) + " · " + lesson.title, lesson.id));
  select.onchange = () => {
    const lesson = sentenceLessons.find(l => l.id === select.value);
    location.hash = route(lesson, lessonState(lesson).next);
  };
  let session;
  function leave() {
    session?.dispose?.();
    session = null;
    window.speechSynthesis?.cancel();
    work.replaceChildren();
  }
  function open(id, stage, retryIndex) {
    leave();
    const lesson = storedLesson(id) || sentenceLessons.find(l => l.id === id);
    byId("typing-bank").hidden = !!lesson;
    byId("typing-room").hidden = !lesson;
    if (!lesson) {
      session = openPicker();
      window.scrollTo(0, 0);
      return;
    }
    const { next } = lessonState(lesson);
    if (!stages.includes(stage) || lesson.mode && (stages.indexOf(stage) > stages.indexOf(next) ||
        !["type", lesson.mode, "review"].includes(stage))) {
      stage = next;
      history.replaceState(null, "", route(lesson, stage));
    }
    select.hidden = !!lesson.mode;
    byId("typing-room").classList.toggle("generated", !!lesson.mode);
    save("sentence-last", lesson.id);
    select.value = lesson.id;
    byId("typing").dataset.stage = stage;
    byId("topic-title").textContent = lesson.title;
    byId("topic-number").textContent = lesson.mode ? lesson.label + " · " + lesson.phrases.length + " từ trọng tâm" : "Tiếng Anh công sở · Bài " + number(lesson) + " / " + sentenceLessons.length;
    renderStages(lesson, stage);
    renderSide(lesson, stage);
    if (stage === "type") session = startTyping(lesson, work, retryIndex);
    else if (stage === "review" && lesson.mode) session = showComparison(lesson, work);
    else if (stage === "review") review(lesson, work, i => {
      history.replaceState(null, "", route(lesson, "type"));
      open(lesson.id, "type", i);
    });
    else session = startOutput(lesson, work, stage, () => {
      location.hash = route(lesson, !lesson.mode && stage === "speaking" ? "writing" : "review");
    });
    if (byId("typing").getBoundingClientRect().top < 0) window.scrollTo(0, 0);
  }
  return { open, leave, listen: () => session?.listen?.(), reveal: () => session?.reveal?.() };
}
