import { groups } from "../data/vocabulary.js";
import { byId, element, read, save } from "./common.js";
function localDate(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
export function sessions(plan) {
  const count = plan.weeks * 7;
  const rotation = { both: ["speaking","writing"], speaking: ["speaking","writing","speaking"], writing: ["writing","speaking","writing"] }[plan.focus];
  const seen = { speaking: 0, writing: 0 };
  return Array.from({ length: count }, (_, index) => {
    const mode = rotation[index % rotation.length];
    const speaking = mode === "speaking";
    const visit = seen[mode]++;
    const topic = groups.filter(group => group.id.startsWith(speaking ? "s-" : "w-"))[visit % (speaking ? 5 : 3)];
    const date = new Date(plan.start + "T12:00:00");
    date.setDate(date.getDate() + index);
    const fraction = index / count;
    const phase = fraction < 0.3 ? "Xây nền" : fraction < 0.75 ? "Vận dụng" : "Tăng tốc";
    const vocabTime = Math.floor(plan.minutes / 3);
    const label = speaking ? "Nói nêu ý kiến" : "Viết email phản hồi";
    const goals = ["Gạch ý và chọn hai cụm từ trước khi làm.", "Dùng ít nhất một cụm từ đã ôn và thêm chi tiết cụ thể.", "Làm đúng giờ, sau đó đối chiếu từng yêu cầu của đề."];
    const promptId = (speaking ? "s" : "w") + (visit % 4 + 1);
    return { date: localDate(date), phase, tasks: [
      { label: "Ôn " + topic.label + " · " + vocabTime + " phút", href: "./study.html?deck=" + topic.id + "#vocab" },
      { label: label + " · " + (plan.minutes - vocabTime) + " phút. " + goals[fraction < 0.3 ? 0 : fraction < 0.75 ? 1 : 2], href: "./?prompt=" + promptId }
    ] };
  });
}
export function initRoadmap() {
  let plan = read("roadmap", null);
  function render() {
    const days = byId("days");
    days.replaceChildren();
    if (!plan) {
      byId("plan-progress").textContent = "Chọn số tuần, số phút mỗi ngày và kỹ năng ưu tiên để tạo lịch học.";
      byId("plan-bar").hidden = true;
      return;
    }
    for (const field of ["weeks","focus","minutes"]) byId(field).value = plan[field];
    const list = sessions(plan);
    const today = localDate(new Date());
    byId("plan-summary").textContent = plan.weeks + " tuần · " + plan.minutes + " phút mỗi ngày";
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
        const link = element("a", index ? "Mở đề luyện" : "Mở bộ thẻ");
        link.href = task.href;
        row.append(label, link);
      });
      days.append(row);
    }
    progress();
  }
  byId("plan-form").onsubmit = event => {
    event.preventDefault();
    if (plan && !confirm("Tạo lịch mới từ hôm nay và thay thế tiến độ của lịch hiện tại?")) return;
    plan = { start: localDate(new Date()), weeks: Number(byId("weeks").value), minutes: Number(byId("minutes").value), focus: byId("focus").value, done: {} };
    save("roadmap", plan);
    render();
  };
  render();
}
