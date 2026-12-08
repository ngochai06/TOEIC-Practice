import { setStorageUser } from "./common.js";
import { setAttemptUser } from "../storage.js";

export const learning = { available: false, user: null, profile: null, placement: null, plan: null, learned: new Set() };
let updates = Promise.resolve();

export async function learningRequest(path, method = "GET", data, signal = AbortSignal.timeout(10000)) {
  const response = await fetch(`./api/learning/${path}`, {
    method, signal, headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Không kết nối được tài khoản.");
  return result;
}

export async function loadLearning() {
  let session;
  try { session = await learningRequest("session", "GET", undefined, AbortSignal.timeout(4000)); } catch { return; }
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
