export const byId = id => document.getElementById(id);
export function element(tag, text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
}
export function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem("toeic.study." + key)) ?? fallback; }
  catch { return fallback; }
}
export function save(key, value) {
  try { localStorage.setItem("toeic.study." + key, JSON.stringify(value)); }
  catch { byId("storage-notice").textContent = "Trình duyệt không lưu được tiến độ. Dữ liệu của phiên này có thể mất khi đóng trang."; }
}
