import { savedLessons } from "./lesson-bank.js";
import { sentenceLessons } from "../data/sentence-lessons.js";
import { calendarStats, courseUrl, lessonState, resumeLesson } from "./sentence-progress.js";
import { icon } from "./navigation.js";
import { prompts } from "../prompts.js";
import { readAttempts, saveAttempt } from "../storage.js";
import { byId, element, storageKey, read } from "./common.js";
import { completedDailyTerms, dailyVocabulary } from "./daily-vocabulary.js";
import { learning, learningRequest, refreshPlan } from "./learning-client.js";
import { weeklyReview } from "./weekly-review.js";
import { activeBudget, budgetPractice, budgetTask, budgetWords, selectBudget } from "./session-budget.js";
import { notebookEntries, notebookSummary, pendingPractice } from "./notebook-data.js";
import { todayMistakes } from "./today-mistakes.js";
import { nextActivity, practiceUrl, savedToday, scheduledTask } from "./today-session.js";
import { latestWritingDraft } from "./writing-drafts.js";

let attempts = [];
let editingEnding;
let historyStatus = "loading";
let refreshId = 0;
const renderMistakes = todayMistakes(byId("today-mistake-practice"), render);

function step(label, detail, href, complete) {
  const row = element("li", undefined, complete ? "is-done" : "");
  const dot = element("span", undefined, "step-dot");
  dot.setAttribute("aria-hidden", "true");
  const body = element("div", undefined, "step-body");
  const link = element("a", label);
  link.href = href;
  const heading = element("strong");
  heading.append(link);
  body.append(heading, element("small", detail));
  if (complete) body.append(element("span", "Đã hoàn thành", "sr-only"));
  row.append(dot, body);
  return row;
}

function renderCourse() {
  const lesson = resumeLesson();
  const { next, percent } = lessonState(lesson);
  byId("course-summary").textContent = lesson.mode ? lesson.items.length + " lượt gõ · " + (lesson.mode === "speaking" ? "1 bài nói" : lesson.kind === "essay" ? "1 bài luận" : "1 email") : "9 lượt gõ · 1 bài nói · 1 email";
  byId("course-label").textContent = lesson.mode ? "Gõ theo đề · " + lesson.label : "Tiếng Anh công sở  ·  Bài " + String(lesson.index + 1).padStart(2, "0") + " / " + sentenceLessons.length;
  byId("course-title").textContent = lesson.title;
  byId("course-progress").value = percent;
  byId("course-percent").textContent = percent + "%";
  const start = byId("course-start");
  start.href = courseUrl(lesson, next);
  start.firstElementChild.textContent = percent === 100 ? "Ôn lại bài" : percent ? "Học tiếp" : "Bắt đầu học";

  const times = attempts.filter(a => !a.conflictCopy).map(a => a.savedAt);
  const catalog = byId("lesson-catalog");
  catalog.replaceChildren();
  for (const topic of [...savedLessons(), ...sentenceLessons]) {
    const state = lessonState(topic);
    times.push(...state.typed, ...(state.activity || []));
    if (topic.mode && catalog.childElementCount >= 4) continue;
    const row = element("a");
    row.href = courseUrl(topic, state.next);
    row.append(icon(topic.icon), topic.title, element("strong", state.percent + "%"));
    catalog.append(row);
  }
  times.push(...read("lr-activity", []));
  const lr = read("lr-stats", {});
  const pending = Object.values(lr).filter(q => !q.correct || q.aided).length;
  byId("lr-today-note").textContent = pending ? pending + " câu cần ôn · Luyện Part 1–7" : "Thử thách 10 câu · Luyện Part 1–7";
  const { streak, days, active } = calendarStats(times, learning.profile?.zone);
  byId("streak").textContent = streak;
  const week = byId("activity-days");
  week.replaceChildren();
  for (const day of days) {
    const date = new Date(day);
    const label = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][date.getUTCDay()];
    const cell = element("div", label, active.has(day) ? "learned" : "");
    cell.setAttribute("aria-label", label + " ngày " + date.getUTCDate() + (active.has(day) ? " đã học" : " chưa học"));
    const circle = element("span");
    circle.append(active.has(day) ? icon("check") : date.getUTCDate());
    cell.append(circle);
    week.append(cell);
  }
  const count = days.filter(day => active.has(day)).length;
  byId("activity-text").textContent = count ? "Đã luyện tập trong " + count + "/7 ngày." : "Làm một bài để bắt đầu chuỗi ngày học.";
}

function render() {
  renderCourse();
  const daily = dailyVocabulary();
  const done = completedDailyTerms(daily);
  const budget = activeBudget(daily);
  const task = budget ? budgetTask(daily, budget) : scheduledTask(daily);
  const mistakes = notebookSummary();
  const queue = pendingPractice();
  const candidates = [...prompts.writing];
  try {
    const prefix = storageKey("writing-draft.");
    for (const key of Object.keys(localStorage).filter(key => key.startsWith(prefix))) {
      const id = key.slice(prefix.length);
      if (!candidates.some(p => p.id === id)) candidates.push({ id });
    }
  } catch { /* The regular built-in prompts are still available. */ }
  const draft = latestWritingDraft(candidates);
  const draftPrompt = draft && (prompts.writing.find(prompt => prompt.id === draft.promptId) ??
    { id: draft.promptId, title: draft.title || "Bản nháp Writing" });
  const practiced = savedToday(attempts, task, daily.date, learning.profile?.zone);
  const action = nextActivity({ daily, done, task, practiced, draft, mistakes: { next: queue.find(e => !e.dueAt || e.dueAt <= Date.now()) } });
  const outstanding = daily.words.filter(word => !done.has(word.term)).length;
  const total = daily.words.length + (daily.earlier?.length ?? 0);
  const prompt = draftPrompt ?? task?.prompt;
  const modeLabel = draftPrompt || task?.mode === "writing" ? "Writing" : "Speaking";

  byId("today-meta").textContent = [draftPrompt ? "Bản nháp đang viết" : "Buổi học hôm nay", daily.level, prompt && modeLabel].filter(Boolean).join(" · ");
  const title = byId("today-title");
  title.textContent = draftPrompt?.title ?? daily.lesson.label.split(" · ")[0];
  title.lang = draftPrompt ? "en" : "vi";
  let description;
  switch (action.type) {
    case "draft": description = draft.phase === "review" ? "Bài viết đang chờ xem lại và lưu vào lịch sử." : "Mở lại đề để viết tiếp từ chỗ bạn đã dừng."; break;
    case "offline": description = "Chưa tải được lịch học theo ngày thi của bạn."; break;
    case "mistakes": description = "Bạn đã xong bài hôm nay. Còn một lỗi đến lượt ôn lại."; break;
    case "words": description = `Còn ${outstanding} từ cần ôn.` + (task && !practiced ? ` Sau đó, áp dụng vào bài ${modeLabel}.` : ""); break;
    case "task": description = total ? `Đã ôn xong ${total} mục từ. Đến lượt ${task.label.toLocaleLowerCase("vi")}.` : `Hôm nay bạn có thể bắt đầu ngay với phần ${modeLabel}.`; break;
    default: description = "Bạn đã hoàn thành buổi học hôm nay.";
  }
  byId("today-description").textContent = description;
  const primary = byId("today-action");
  primary.href = action.href;
  const actionLabel = byId("today-action-label");
  actionLabel.textContent = action.label;
  const skip = byId("today-skip");
  skip.hidden = true;
  if (action.type === "words" && task && !practiced) {
    skip.href = practiceUrl(task.prompt.id);
    skip.textContent = `Mở bài ${modeLabel} trước`;
    skip.hidden = false;
  } else if (action.type === "draft" && outstanding) {
    skip.href = "./study.html#words/today";
    skip.textContent = "Xem từ hôm nay";
    skip.hidden = false;
  }
  byId("today-brief").hidden = !(prompt?.message || prompt?.question);
  if (prompt) {
    byId("today-brief-label").textContent = prompt.subject ? "Email trong đề" : "Đề luyện";
    byId("today-brief-title").textContent = prompt.subject ?? prompt.title;
    byId("today-brief-text").textContent = prompt.message ?? prompt.question;
  }

  byId("today-agenda-title").textContent = daily.minutes ? `Lịch học ${daily.minutes} phút` : "Lịch học hôm nay";
  const steps = [];
  if (total) {
    const progress = `${done.size}/${total} đã học`;
    const timing = daily.vocabTime && `${daily.vocabTime} phút`;
    steps.push(step("Ôn từ theo chủ đề", [timing, progress].filter(Boolean).join(" · "), "./study.html#words/today", !outstanding));
  }
  if (task) {
    const hasDraft = draft?.promptId === task.prompt.id;
    const status = practiced ? "Đã lưu bài" : hasDraft ? "Có bản nháp" : historyStatus === "ready" ? "Chưa hoàn thành" : "Chưa xác nhận";
    steps.push(step(task.label, `${task.duration} · ${status}`, practiced && !hasDraft ? "./practice.html?view=history" : practiceUrl(task.prompt.id, hasDraft ? "resume" : "start"), practiced));
  }
  byId("today-steps").replaceChildren(...steps);
  byId("today-plan-link").href = learning.profile || learning.user ? "./study.html#account" : "./study.html#plan";
  byId("today-plan-label").textContent = learning.profile ? "Xem mục tiêu đến ngày thi" : "Chỉnh lịch học";
  renderMistakes(queue);
  byId("today-error-title").textContent = queue[0]?.title ?? (mistakes.resolved ? "Đã ôn hết lỗi đã ghi" : "Chưa có lỗi nào được ghi");
  const due = queue.filter(entry => !entry.dueAt || entry.dueAt <= Date.now()).length;
  byId("today-error-meta").textContent = queue.length ? (due ? due + " lỗi đến lượt ôn" : "Đã lên lịch ôn. Bạn cũng có thể luyện sớm.") :
    mistakes.resolved ? `${mistakes.resolved} lỗi đã sửa đúng.` : "Những câu làm sai sẽ xuất hiện ở đây để bạn thử lại.";
  const notebook = byId("today-notebook");
  notebook.href = "./study.html#notebook";
  notebook.textContent = "Mở sổ lỗi";
  for (const button of document.querySelectorAll("[data-budget]")) {
    button.setAttribute("aria-pressed", String(budget?.minutes === Number(button.dataset.budget)));
    button.disabled = !daily.date;
  }
  if (budget) {
    const remaining = budgetWords(daily, budget).length;
    const practice = budgetPractice(daily);
    const vocabUrl = "./study.html#words/session";
    byId("today-agenda-title").textContent = "Buổi học " + budget.minutes + " phút";
    const agenda = [];
    if (budget.terms.length) agenda.push(step("Nhớ lại cụm từ", (budget.terms.length - remaining) + "/" + budget.terms.length + " cụm", vocabUrl, !remaining));
    if (task) agenda.push(step(task.label, practiced ? "Đã lưu bài" : budget.reason || "Dùng lại một cụm vừa ôn", practice, practiced));
    byId("today-steps").replaceChildren(...agenda);
    if (!draft && action.type !== "offline") {
      skip.hidden = true;
      if (remaining || task && !practiced) {
        primary.href = remaining ? vocabUrl : practice;
        actionLabel.textContent = remaining ? "Ôn " + remaining + " cụm từ" : "Bắt đầu " + modeLabel;
        byId("today-description").textContent = remaining ? "Ôn các từ cần nhớ trước, rồi dùng một cụm trong bài " + modeLabel + "." : "Đến lượt dùng từ vừa ôn trong bài " + modeLabel + ".";
      } else {
        primary.href = "./practice.html?view=history";
        actionLabel.textContent = "Xem bài đã lưu";
        byId("today-description").textContent = "Bạn đã hoàn thành buổi " + budget.minutes + " phút.";
      }
    }
  }
  const week = weeklyReview(attempts, notebookEntries(), Date.now(), learning.profile?.zone);
  const details = [];
  if (week.speaking) details.push("Chỉ tính bài nói lưu trên máy này.");
  if (week.activeDays) details.push(week.activeDays + " ngày lưu bài hoặc cập nhật sổ lỗi");
  if (week.previousWriting || week.previousSpeaking) details.push("Tuần trước có " + week.previousWriting + " bài viết và " + week.previousSpeaking + " bài nói trên máy này.");
  byId("weekly-count").hidden = historyStatus !== "ready" && !attempts.length;
  byId("weekly-writing").textContent = week.writing;
  byId("weekly-speaking").textContent = week.speaking;
  byId("weekly-resolved").textContent = week.resolved;
  byId("weekly-detail").textContent = details.join(" · ");
  const item = week.next?.note;
  byId("weekly-original").hidden = !item;
  byId("weekly-original").textContent = item?.question || "";
  byId("weekly-reason").textContent = item ? (week.next.count > 1 ? "Bạn đã gặp lỗi này " + week.next.count + " lần trong 7 ngày qua. " : "Còn một lỗi cần luyện lại. ") + item.title :
    week.writing || week.speaking ? "Mở lịch sử để đối chiếu những lần làm cùng đề." : "Lưu bài đầu tiên để bắt đầu theo dõi tiến bộ.";
  if (historyStatus !== "ready" && !attempts.length) {
    byId("weekly-detail").textContent = historyStatus === "loading" ? "Đang đọc bài đã lưu…" : "Chưa có số liệu từ lịch sử trên trình duyệt.";
    if (!item) byId("weekly-reason").textContent = "";
  }
  const weeklyAction = byId("weekly-action");
  weeklyAction.href = item ? "./study.html?retry=1#notebook/" + encodeURIComponent(item.id) :
    week.writing || week.speaking ? "./practice.html?view=history" : primary.href;
  weeklyAction.textContent = item ? (item.source === "Writing" ? "Luyện sửa câu này" : "Ôn lại lỗi này") :
    week.writing || week.speaking ? "Xem bài đã lưu" : "Mở bài hôm nay";
  if (week.rewrite && !editingEnding) {
    const target = week.rewrite;
    byId("weekly-reason").textContent = target.count + " đề yêu cầu xác nhận. Hãy xem lại đoạn kết trong bài “" + target.attempt.prompt.title + "” xem người nhận đã biết cần phản hồi gì chưa.";
    byId("weekly-original").hidden = false;
    byId("weekly-original").textContent = target.ending;
    weeklyAction.href = "#weekly-rewrite";
    weeklyAction.textContent = "Viết lại đoạn kết";
    weeklyAction.onclick = event => {
      event.preventDefault();
      editingEnding = target;
      byId("weekly-ending").value = target.ending;
      byId("weekly-rewrite").hidden = false;
      byId("weekly-ending").focus();
      weeklyAction.hidden = true;
    };
  } else weeklyAction.onclick = null;
  if (editingEnding) {
    byId("weekly-original").hidden = false;
    byId("weekly-original").textContent = editingEnding.ending;
  }
  const historyLink = byId("weekly-history");
  historyLink.hidden = weeklyAction.href === historyLink.href;
  byId("today-history-status").hidden = historyStatus !== "error";
  byId("today-history-retry").hidden = historyStatus !== "error";
}

async function refresh(checkSession = false) {
  const id = ++refreshId;
  if (checkSession && learning.available) {
    try {
      const session = await learningRequest("session");
      if (id !== refreshId) return;
      if (session.user?.id !== learning.user?.id || Boolean(session.profile) !== Boolean(learning.profile)) {
        location.reload();
        return;
      }
      if (session.profile) {
        learning.profile = session.profile;
        await refreshPlan();
      }
      learning.placement = session.placement;
    } catch { /* Retain the last known session while offline. */ }
  }
  try {
    const records = await readAttempts();
    if (id !== refreshId) return;
    attempts = records;
    historyStatus = "ready";
    const daily = dailyVocabulary();
    if (!activeBudget(daily) && learning.profile?.dailyMinutes) {
      selectBudget(daily, learning.profile.dailyMinutes, { attempts, notes: notebookEntries(), zone: learning.profile.zone });
    }
  } catch {
    if (id !== refreshId) return;
    historyStatus = "error";
  }
  render();
}

byId("weekly-rewrite").onsubmit = async event => {
  event.preventDefault();
  const target = editingEnding;
  const ending = byId("weekly-ending").value.trim();
  if (!target || !ending) return;
  const status = byId("weekly-feedback");
  if (ending === target.ending) { status.textContent = "Hãy chỉnh lại đoạn kết trước khi lưu."; return; }
  const button = event.submitter;
  if (button) button.disabled = true;
  try {
    const original = target.attempt;
    const offset = original.text.lastIndexOf(target.ending);
    await saveAttempt({ id: crypto.randomUUID(), mode: "writing", prompt: original.prompt, savedAt: Date.now(),
      text: original.text.slice(0, offset) + ending + original.text.slice(offset + target.ending.length) });
    editingEnding = null;
    byId("weekly-rewrite").hidden = true;
    byId("weekly-action").hidden = false;
    status.textContent = "";
    await refresh();
  } catch { status.textContent = "Chưa lưu được. Đoạn đang viết vẫn còn ở đây."; }
  finally { if (button) button.disabled = false; }
};
for (const button of document.querySelectorAll("[data-budget]")) button.onclick = () => {
  selectBudget(dailyVocabulary(), Number(button.dataset.budget), { attempts, notes: notebookEntries(), zone: learning.profile?.zone });
  render();
};
byId("today-history-retry").onclick = () => {
  historyStatus = "loading";
  render();
  refresh();
};
window.addEventListener("learning-synced", () => refresh());
render();
refresh();
window.addEventListener("storage", render);
window.addEventListener("pageshow", event => { if (event.persisted) refresh(true); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(true); });
