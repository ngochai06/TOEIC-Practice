import { groups, subjectDecks } from "../data/vocabulary.js";
import { levels } from "../data/levels.js";
import { themeForDeck } from "../data/workplace-decks.js";
import { prompts } from "../prompts.js";
import { byId, element, read, save } from "./common.js";
import { learning } from "./learning-client.js";

export function localDate(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
export function sessions(plan) {
  const count = plan.weeks * 7;
  const rotation = { both: ["speaking","writing"], speaking: ["speaking","writing","speaking"], writing: ["writing","speaking","writing"] }[plan.focus];
  const seen = { speaking: 0, writing: 0 };
  const taskDecks = { speaking: groups.filter(group => group.id.startsWith("s-")), writing: groups.filter(group => group.id.startsWith("w-")) };
  const level = levels.indexOf(plan.level);
  const themes = level < 0 ? [] : subjectDecks.filter(deck => deck.themeId &&
    deck.words.some(word => levels.includes(word[5]) && levels.indexOf(word[5]) <= level) &&
    prompts.writing.some(prompt => prompt.themeId === deck.themeId && prompt.kind === "email") &&
    prompts.speaking.some(prompt => prompt.themeId === deck.themeId && prompt.kind === "quick"));
  return Array.from({ length: count }, (_, index) => {
    const mode = rotation[index % rotation.length];
    const speaking = mode === "speaking";
    const visit = seen[mode]++;
    const topic = themes.length ? themes[index % themes.length] : taskDecks[mode][visit % taskDecks[mode].length];
    const date = new Date(plan.start + "T12:00:00");
    date.setDate(date.getDate() + index);
    const fraction = index / count;
    const phase = fraction < 0.3 ? "Xây nền" : fraction < 0.75 ? "Vận dụng" : "Tăng tốc";
    const vocabTime = Math.floor(plan.minutes / 3);
    const themeId = topic.themeId ?? themeForDeck(topic.id);
    const speakingKind = level < 2 || phase === "Xây nền" ? "quick" : "opinion";
    const writingPrompt = prompts.writing.find(prompt => prompt.themeId === themeId && prompt.kind === "email");
    const speakingPrompt = prompts.speaking.find(prompt => prompt.themeId === themeId && prompt.kind === speakingKind) ??
      prompts.speaking.find(prompt => prompt.themeId === themeId && prompt.kind === "quick");
    const goals = ["Gạch ý và chọn hai cụm từ trước khi làm.", "Dùng ít nhất một cụm từ đã ôn và thêm chi tiết cụ thể.", "Làm đúng giờ, sau đó đối chiếu từng yêu cầu của đề."];
    const scheduled = themes.length ? (speaking ? speakingPrompt : writingPrompt) : null;
    const promptId = scheduled?.id ?? (speaking ? "s" : "w") + (visit % 4 + 1);
    const label = scheduled?.title ?? (speaking ? "Nói nêu ý kiến" : "Viết email phản hồi");
    return { date: localDate(date), phase, mode, deckId: topic.id, themeId, theme: topic.label,
      vocabTime, writingPrompt, speakingPrompt, tasks: [
      { label: "Ôn " + topic.label + " · " + vocabTime + " phút", href: "./study.html?deck=" + topic.id + "#vocab" },
      { label: label + " · " + (plan.minutes - vocabTime) + " phút. " + goals[fraction < 0.3 ? 0 : fraction < 0.75 ? 1 : 2], href: "./?prompt=" + promptId }
    ] };
  });
}
export function initRoadmap() {
  let plan = read("roadmap", null);
  const levelSelect = byId("roadmap-level");
  levelSelect.replaceChildren(new Option("Chọn trình độ", ""), ...levels.map(level => new Option(level, level)));
  levelSelect.value = plan?.level ?? learning.profile?.level ?? learning.placement ?? "";
  function render() {
    const days = byId("days");
    days.replaceChildren();
    if (!plan) {
      byId("plan-progress").textContent = "Chọn trình độ, thời lượng và kỹ năng bạn muốn luyện để tạo lịch.";
      byId("plan-bar").hidden = true;
      return;
    }
    for (const field of ["weeks","focus","minutes"]) byId(field).value = plan[field];
    const list = sessions(plan);
    const today = localDate(new Date());
    byId("plan-summary").textContent = [plan.level, `${plan.weeks} tuần`, `${plan.minutes} phút mỗi ngày`].filter(Boolean).join(" · ");
    function progress() {
      const total = list.length * 2;
      const done = Object.values(plan.done).filter(Boolean).length;
      Object.assign(byId("plan-bar"), { hidden: false, max: total, value: done });
      byId("plan-progress").textContent = "Đã hoàn thành " + done + " / " + total + " hoạt động";
    }
    for (const session of list) {
      const row = element("details");
      row.open = session.date === today;
      const title = new Date(session.date + "T12:00:00").toLocaleDateString("vi-VN", { weekday: "short", day: "numeric", month: "numeric" });
      row.append(element("summary", title + " · " + session.phase));
      session.tasks.forEach((task, index) => {
        const id = session.date + "-" + index;
        const label = element("label");
        const box = element("input");
        box.type = "checkbox";
        box.checked = !!plan.done[id];
        box.onchange = () => { plan.done[id] = box.checked; save("roadmap", plan); progress(); };
        label.append(box, element("span", task.label));
        const daily = index === 0 && session.date === today && !learning.profile;
        const link = element("a", index ? "Mở đề luyện" : daily ? "Học từ hôm nay" : "Mở bộ thẻ");
        link.href = daily ? "#words/today" : task.href;
        row.append(label, link);
      });
      days.append(row);
    }
    progress();
  }
  byId("plan-form").onsubmit = event => {
    event.preventDefault();
    if (plan && !confirm("Tạo lịch mới từ hôm nay và thay thế tiến độ của lịch hiện tại?")) return;
    plan = { start: localDate(new Date()), weeks: Number(byId("weeks").value), minutes: Number(byId("minutes").value), focus: byId("focus").value, level: levelSelect.value, done: {} };
    save("roadmap", plan);
    render();
    window.dispatchEvent(new Event("learning-plan"));
  };
  render();
}
