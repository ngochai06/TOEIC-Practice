import { setStorageUser } from "./common.js";
import { setAttemptUser } from "../storage.js";

export const learning = { available: false, user: null, profile: null, placement: null, plan: null, learned: new Set() };
let updates = Promise.resolve();

export async function learningRequest(path, method = "GET", data, signal = AbortSignal.timeout(10000)) {
  const response = await fetch(`./api/learning/${path}`, {
    method, signal, headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw Object.assign(new Error(result.error || "Không kết nối được tài khoản."), { status: response.status });
  }
  return response.json();
}

export async function loadLearning() {
  const session = await learningRequest("session", "GET", undefined, AbortSignal.timeout(20000));
  if (!session || !(session.user === null || typeof session.user?.id === "string")) {
    throw new Error("Chưa xác nhận được phiên đăng nhập.");
  }
  Object.assign(learning, session, { available: true });
  setStorageUser(session.user?.id);
  setAttemptUser(session.user?.id);
  if (learning.profile) {
    try { await refreshPlan(); } catch { /* The account page can retry. */ }
  }
}

function acceptPlan(result) {
  learning.plan = result.plan;
  learning.learned = new Set(result.learned ?? []);
  return result.plan;
}

export async function refreshPlan() {
  await updates.catch(() => {});
  return acceptPlan(await learningRequest("today"));
}

export function updateDailyWord(change) {
  const task = updates.catch(() => {}).then(async () => acceptPlan(await learningRequest("today", "PATCH", change)));
  updates = task;
  return task;
}
