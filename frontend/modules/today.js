import { prompts } from "../prompts.js";
import { readAttempts } from "../storage.js";
import { byId, element } from "./common.js";
import { completedDailyTerms, dailyVocabulary } from "./daily-vocabulary.js";
import { learning, learningRequest, refreshPlan } from "./learning-client.js";
import { notebookSummary } from "./notebook-data.js";
import { nextActivity, practiceUrl, savedToday, scheduledTask } from "./today-session.js";
import { latestWritingDraft } from "./writing-drafts.js";

let attempts = [];
let historyAvailable = true;
let refreshId = 0;

function step(label, detail, href, complete) {
  const row = element("li", undefined, complete ? "is-done" : "");
  const dot = element("span", complete ? "✓" : "", "step-dot");
  dot.setAttribute("aria-hidden", "true");
  const body = element("div", undefined, "step-body");
  const link = element("a", label);
  link.href = href;
  const heading = element("strong");
  heading.append(link);
  body.append(heading, element("small", detail));
  row.append(dot, body);
  return row;
}

function render() {
  const daily = dailyVocabulary();
  const done = completedDailyTerms(daily);
  const task = scheduledTask(daily);
  const mistakes = notebookSummary();
  const draft = latestWritingDraft(prompts.writing);
  const draftPrompt = draft && prompts.writing.find(prompt => prompt.id === draft.promptId);
  const practiced = savedToday(attempts, task, daily.date, learning.profile?.zone);
  const action = nextActivity({ daily, done, task, practiced, draft, mistakes });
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
    case "draft": description = draft.phase === "review" ? "Bài viết đang chờ xem lại và lưu vào lịch sử." : "Bản nháp đã được lưu trên trình duyệt này. Bạn có thể viết tiếp từ chỗ dừng."; break;
    case "offline": description = "Chưa tải được lịch học theo ngày thi của bạn."; break;
    case "words": description = `Còn ${outstanding} mục từ trong buổi hôm nay.` + (task && !practiced ? ` Sau đó, dùng các từ vừa ôn trong bài ${modeLabel}.` : ""); break;
    case "task": description = total ? `Đã ôn xong ${total} mục từ. Đến lượt ${task.label.toLocaleLowerCase("vi")}.` : `Hôm nay bạn có thể bắt đầu ngay với phần ${modeLabel}.`; break;
    default: description = "Bạn đã hoàn thành buổi học hôm nay.";
  }
  byId("today-description").textContent = description;
  const primary = byId("today-action");
  primary.href = action.href;
  primary.textContent = action.label;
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
  byId("today-brief").hidden = !prompt;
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
    const status = practiced ? "Đã lưu bài" : hasDraft ? "Có bản nháp" : "Chưa hoàn thành";
    steps.push(step(task.label, `${task.duration} · ${status}`, practiced && !hasDraft ? "./practice.html?view=history" : practiceUrl(task.prompt.id, hasDraft ? "resume" : "start"), practiced));
  }
  byId("today-steps").replaceChildren(...steps);
  byId("today-plan-link").href = learning.profile || learning.user ? "./study.html#account" : "./study.html#plan";
  byId("today-plan-link").textContent = learning.profile ? "Xem mục tiêu đến ngày thi" : "Chỉnh lịch học";
  byId("today-error-title").textContent = mistakes.next?.title ?? (mistakes.resolved ? "Đã ôn hết lỗi đã ghi" : "Chưa có lỗi nào được ghi");
  byId("today-error-meta").textContent = mistakes.next ? `${mistakes.next.source} · ${mistakes.pending} lỗi cần ôn` :
    mistakes.resolved ? `${mistakes.resolved} lỗi đã sửa đúng.` : "Những câu làm sai sẽ xuất hiện ở đây để bạn thử lại.";
  const notebook = byId("today-notebook");
  notebook.href = mistakes.next ? "./study.html#notebook/" + encodeURIComponent(mistakes.next.id) : "./study.html#notebook";
  notebook.textContent = mistakes.next ? "Làm lại câu này" : "Mở sổ lỗi";
  byId("today-history-status").hidden = historyAvailable;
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
    historyAvailable = true;
  } catch {
    if (id !== refreshId) return;
    historyAvailable = false;
  }
  render();
}

render();
refresh();
window.addEventListener("storage", render);
window.addEventListener("pageshow", event => { if (event.persisted) refresh(true); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(true); });
