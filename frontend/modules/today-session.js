import { practiceFormats, promptKind, prompts } from "../prompts.js";

export function scheduledTask(daily) {
  const alternate = Math.floor(Date.parse(daily.date) / 86400000) % 2 === 1;
  const speaking = daily.focus === "speaking" || (daily.focus === "both" && alternate);
  return dailyTask(daily, speaking ? "speaking" : "writing");
}

export function dailyTask(daily, mode) {
  const speaking = mode === "speaking";
  const id = speaking ? daily.speaking?.id ?? daily.lesson.speaking?.promptId :
    daily.email?.id ?? daily.lesson.email?.promptId;
  const assigned = speaking ? daily.speaking : daily.email;
  const prompt = assigned?.instruction ? assigned : prompts[mode].find(item => item.id === id);
  if (!prompt) return null;
  const kind = promptKind(mode, prompt);
  const { label, respond } = practiceFormats[mode][kind];
  return { mode, prompt, kind, label, duration: respond >= 60 ? `${respond / 60} phút` : `${respond} giây` };
}

export function savedToday(attempts, task, day, zone) {
  if (!task || !day) return false;
  const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
  return attempts.some(item => !item.conflictCopy && item.mode === task.mode && item.prompt?.id === task.prompt.id &&
    Number.isFinite(item.savedAt) && calendar.format(item.savedAt) === day);
}

export function practiceUrl(id, option = "start") {
  const article = /^news-([a-z]+)$/.exec(id);
  if (article) return "./study.html#news/" + article[1];
  const story = /^story-([a-z]+)-([a-z]+)$/.exec(id);
  if (story) return "./study.html#stories/" + story[1] + "/" + story[2];
  return `./practice.html?prompt=${encodeURIComponent(id)}&${option}=1`;
}

export function nextActivity({ daily, task, done, practiced, draft, mistakes }) {
  if (draft) {
    const label = draft.phase === "review" ? "Xem lại bản nháp" : "Tiếp tục viết";
    return { type: "draft", label, href: practiceUrl(draft.promptId, "resume") };
  }
  if (daily.personal && !daily.date) return { type: "offline", label: "Mở lại kế hoạch", href: "./study.html#words/today" };
  const outstanding = daily.words.filter(word => !done.has(word.term));
  if (outstanding.length) {
    const started = done.size > 0;
    return { type: "words", label: started ? `Học tiếp ${outstanding.length} từ` : `Học ${outstanding.length} từ hôm nay`, href: "./study.html#words/today" };
  }
  if (task && !practiced) return { type: "task", label: task.mode === "writing" ? "Bắt đầu viết" : "Mở bài Speaking", href: practiceUrl(task.prompt.id) };
  if (mistakes.next) return { type: "mistakes", label: "Ôn lại lỗi của mình", href: "#today-mistakes-title" };
  return { type: "complete", label: "Xem bài đã lưu", href: "./practice.html?view=history" };
}
