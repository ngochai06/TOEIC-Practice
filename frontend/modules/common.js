export const byId = id => document.getElementById(id);
let storageUser;
let onRecord;
export function watchRecords(listener) { onRecord = listener; }
export function changedRecord(kind, key, value) { onRecord?.(kind, key, value); }
export function setStorageUser(user) { storageUser = user; }
export const storageKey = key => (storageUser ? `toeic.account.${storageUser}.` : "toeic.study.") + key;
export function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
export function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(storageKey(key))) ?? fallback; }
  catch { return fallback; }
}
export function save(key, value) {
  try { localStorage.setItem(storageKey(key), JSON.stringify(value)); }
  catch { const notice = byId("storage-notice"); if (notice) notice.textContent = "Trình duyệt không lưu được tiến độ. Dữ liệu của phiên này có thể mất khi đóng trang."; }
}
