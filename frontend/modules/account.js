import { levelLabels, levels } from "../data/levels.js";
import { byId, element } from "./common.js";
import { learning, learningRequest, refreshPlan } from "./learning-client.js";

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const displayDate = new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric" });

export function initAccountMenu() {
  if (!learning.user) return;

  const email = learning.user.email;
  const name = email.split("@")[0];
  const goalLink = byId("account-link");
  const menu = element("details", undefined, "account-menu");
  const chip = element("summary", undefined, "account-chip");
  chip.setAttribute("aria-label", `Tài khoản của ${name}`);
  const initial = name.match(/[\p{L}\p{N}]/u)?.[0] ?? name[0];
  const avatar = element("span", initial.toLocaleUpperCase("vi"), "account-avatar");
  avatar.setAttribute("aria-hidden", "true");
  chip.append(avatar, element("span", name, "account-name"));

  const panel = element("div", undefined, "account-menu-panel");
  const logout = element("button", "Đăng xuất");
  logout.type = "button";
  logout.id = "account-logout";
  const status = element("p", undefined, "account-menu-status");
  status.setAttribute("role", "status");
  goalLink.replaceWith(menu);
  goalLink.textContent = "Mục tiêu học tập";
  goalLink.className = "account-menu-action";
  logout.className = "account-menu-action";
  panel.append(element("p", email, "account-menu-email"), goalLink, logout, status);
  menu.append(chip, panel);

  const navLabel = byId("account-nav-label");
  if (navLabel) {
    navLabel.textContent = "Mục tiêu học tập";
    byId("account-heading").textContent = "Mục tiêu học tập";
  }
  goalLink.addEventListener("click", () => { menu.open = false; });
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    status.textContent = "Đang đăng xuất…";
    try {
      await learningRequest("logout", "POST", {});
      location.reload();
    } catch (error) {
      status.textContent = error.message || "Chưa đăng xuất được. Hãy thử lại.";
      logout.disabled = false;
    }
  });
  function closeOutside(event) {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  }
  document.addEventListener("click", closeOutside);
  document.addEventListener("focusin", closeOutside);
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      chip.focus();
    }
  });
}

export function initAccount() {
  const auth = byId("account-auth");
  const profile = byId("account-profile");
  const placement = byId("account-placement");
  const level = byId("account-level");
  const exam = byId("account-exam");
  const target = byId("account-target");
  const speakingTarget = byId("account-speaking-target");
  const writingTarget = byId("account-writing-target");
  const dailyMinutes = byId("account-daily-minutes");
  const focus = byId("account-focus");
  const message = byId("account-message");
  const test = byId("account-test");
  let questions = [];

  byId("account-unavailable").hidden = learning.available;
  auth.hidden = !learning.available || Boolean(learning.user);
  byId("account-signed-in").hidden = !learning.user;
  if (!learning.available) return;

  async function run(control, job) {
    const buttons = [...control.querySelectorAll("button")];
    buttons.forEach(button => { button.disabled = true; });
    message.textContent = "Đang xử lý…";
    try { message.textContent = await job() || ""; }
    catch (error) { message.textContent = error.message || "Chưa lưu được. Hãy thử lại."; }
    finally { buttons.forEach(button => { button.disabled = false; }); }
  }

  auth.onsubmit = event => {
    event.preventDefault();
    run(auth, async () => {
      await learningRequest(event.submitter?.value || "login", "POST", {
        email: byId("account-email").value, password: byId("account-password").value
      });
      location.reload();
    });
  };
  if (!learning.user) return;

  const clearLearning = byId("account-clear-learning");
  const clearStatus = byId("account-clear-status");
  try {
    if (sessionStorage.getItem("toeic.learning-cleared") === learning.user.id) {
      sessionStorage.removeItem("toeic.learning-cleared");
      message.textContent = "Đã xóa dữ liệu học. Bạn có thể đặt mục tiêu mới.";
    }
  } catch { /* This status is optional in browsers with restricted storage. */ }
  clearLearning.onsubmit = async event => {
    event.preventDefault();
    if (!window.confirm("Xóa vĩnh viễn dữ liệu học của tài khoản này và đăng xuất các thiết bị khác?")) return;
    const submit = event.submitter;
    submit.disabled = true;
    clearStatus.textContent = "Đang xóa dữ liệu học…";
    try {
      await learningRequest("data", "DELETE", { password: new FormData(clearLearning).get("password") });
      try { sessionStorage.setItem("toeic.learning-cleared", learning.user.id); } catch { /* The new session is already active. */ }
      location.reload();
    } catch (error) {
      clearStatus.textContent = error.message;
      submit.disabled = false;
    }
  };

  level.replaceChildren(new Option("Chọn trình độ", ""), ...levels.map(value => new Option(`${value} · ${levelLabels[value]}`, value)));
  const profileZone = learning.profile?.zone ?? zone;
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: profileZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const parts = Object.fromEntries(localDate.formatToParts(Date.now()).map(part => [part.type, part.value]));
  exam.min = `${parts.year}-${parts.month}-${parts.day}`;
  if (learning.profile) {
    level.value = learning.profile.level;
    exam.value = learning.profile.examDate;
    target.value = learning.profile.target ?? "";
    speakingTarget.value = learning.profile.speakingTarget ?? "";
    writingTarget.value = learning.profile.writingTarget ?? "";
    dailyMinutes.value = learning.profile.dailyMinutes ?? "";
    focus.value = learning.profile.focus;
  } else if (learning.placement) level.value = learning.placement;

  function renderPlan() {
    const plan = learning.plan;
    byId("account-plan").hidden = !plan;
    if (!plan) return;
    const profile = learning.profile;
    const days = plan.remaining ? `Còn ${plan.remaining} ngày đến kỳ thi.` : "Đã đến mốc ngày thi đã đặt.";
    const workload = plan.assignments.length === plan.target ? "" : ` Nhóm hôm nay có ${plan.assignments.length} mục.`;
    byId("account-plan-summary").textContent = `${profile.level} · ${plan.phase} · Mục tiêu ${plan.target} mục mỗi ngày. ${days}${workload}`;
    const beginner = ["A1", "A2"].includes(profile.level);
    const focusLabel = profile.focus === "speaking" ? "trả lời Speaking" : profile.focus === "writing" ? "viết email" : "viết email và trả lời Speaking";
    const details = {
      "Xây nền": beginner ? "Học từ cơ bản, đọc ví dụ và nhắc lại câu ngắn." : "Ôn các cụm theo cấp độ và tập đặt câu trong tình huống công việc.",
      "Vận dụng": `Dùng các cụm vừa học khi ${focusLabel}.`,
      "Luyện đề và soát lỗi": `Làm bài bấm giờ, đối chiếu bài mẫu và ôn lại từ hay sai khi ${focusLabel}.`
    };
    byId("account-plan-timeline").replaceChildren(...plan.timeline.map(step => {
      const row = element("li");
      const format = date => displayDate.format(new Date(date + "T00:00:00Z"));
      row.append(element("strong", `${step.label} · ${format(step.from)} – ${format(step.to)}`), element("p", details[step.label]));
      return row;
    }));
  }
  renderPlan();
  window.addEventListener("learning-plan", renderPlan);

  profile.onsubmit = event => {
    event.preventDefault();
    run(profile, async () => {
      const result = await learningRequest("profile", "PUT", {
        level: level.value, examDate: exam.value, focus: focus.value, zone: profileZone, target: target.value ? Number(target.value) : null,
        speakingTarget: speakingTarget.value ? Number(speakingTarget.value) : null, writingTarget: writingTarget.value ? Number(writingTarget.value) : null,
        dailyMinutes: dailyMinutes.value ? Number(dailyMinutes.value) : null
      });
      learning.profile = result.profile;
      await refreshPlan();
      window.dispatchEvent(new Event("learning-plan"));
      return "Đã lưu lộ trình. Bạn có thể mở danh sách từ hôm nay.";
    });
  };

  test.onclick = () => run(profile, async () => {
    ({ questions } = await learningRequest("placement"));
    byId("placement-questions").replaceChildren(...questions.map((item, index) => {
      const group = element("fieldset");
      group.className = "guide-checklist placement-question";
      const legend = element("legend", `${index + 1}. ${item.question}`);
      legend.lang = "en";
      group.append(legend);
      item.choices.forEach((choice, position) => {
        const label = element("label");
        const radio = element("input");
        Object.assign(radio, { type: "radio", name: `q${item.id}`, value: String(position), required: true });
        const option = element("span", choice);
        option.lang = "en";
        label.append(radio, option);
        group.append(label);
      });
      return group;
    }));
    placement.hidden = false;
    byId("placement-heading").focus();
  });
  byId("placement-cancel").onclick = () => { placement.hidden = true; test.focus(); };
  placement.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(placement);
    run(placement, async () => {
      const result = await learningRequest("placement", "POST", { answers: questions.map(item => Number(data.get(`q${item.id}`))) });
      learning.placement = result.level;
      level.value = result.level;
      placement.hidden = true;
      level.focus();
      return `Gợi ý bắt đầu ở ${result.level} · ${result.score} / ${result.total} câu đúng. Bạn có thể đổi trình độ trước khi lưu.`;
    });
  };
}
