import { element } from "./common.js";

const groups = [
  ["Học tập", [
    ["today", "Hôm nay", "home", "./"],
    ["typing", "Gõ câu", "keyboard"],
    ["library", "Kho bài", "book"],
    ["words", "Từ vựng", "cards"],
    ["notebook", "Sổ lỗi", "notebook"]
  ]],
  ["Luyện kỹ năng", [
    ["lr", "Listening & Reading", "headphones"],
    ["speaking", "Speaking", "mic", "./practice.html?mode=speaking"],
    ["writing", "Writing", "pen", "./practice.html?mode=writing"],
    ["listen", "Nghe và nhại", "speaker"],
    ["mini", "Thi thử TOEIC", "test"]
  ]],
  ["Cá nhân", [
    ["plan", "Lộ trình", "calendar"],
    ["history", "Bài đã lưu", "save", "./practice.html?view=history"],
    ["tutor", "Gia sư AI", "chat"]
  ]]
];

export function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "./assets/icons.svg#" + name);
  svg.append(use);
  return svg;
}

export function markSection(section) {
  for (const link of document.querySelectorAll(".main-navigation a")) {
    if (link.dataset.section === section) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

export function initNavigation() {
  const inStudy = !!document.getElementById("study-mobile-select");
  const nav = document.querySelector(".main-navigation");
  for (const [title, links] of groups) {
    nav.append(element("span", title, "rail-title"));
    for (const [section, label, symbol, url] of links) {
      const link = element("a");
      link.dataset.section = section;
      link.href = url || (inStudy ? "#" : "./study.html#") + section;
      link.append(icon(symbol), label);
      nav.append(link);
    }
  }
  const wallet = element("a", undefined, "wallet-link");
  wallet.href = "https://vi-nho-production.up.railway.app/";
  wallet.append(icon("wallet"), "Ví Nhỏ");
  nav.append(wallet);
  const now = new Date();
  const date = now.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  document.querySelector(".app-date").append(icon("calendar"), date);
  if (document.getElementById("today-view")) markSection("today");
}
