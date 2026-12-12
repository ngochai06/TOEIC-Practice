import { setStorageUser } from "./common.js";
import { clearAttemptDatabase, setAttemptUser } from "../storage.js";

export const learning = { available: false, user: null, profile: null, placement: null, plan: null, learned: new Set(), reviewSchedule: new Map() };
let updates = Promise.resolve();
let successfulPlanRequest = 0;
let planRequest = 0;
const accountScope = (id, generation) => generation ? `${id}-g${generation}` : id;
export const generationKey = id => `toeic.learning-generation.${id}`;

export function learningHeaders(data) {
  return {
    ...(data !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(learning.user ? { "X-TOEIC-Learning-Generation": String(learning.user.generation ?? 0) } : {})
  };
}

export async function learningRequest(path, method = "GET", data, signal = AbortSignal.timeout(10000)) {
  const response = await fetch(`./api/learning/${path}`, {
    method, signal, headers: learningHeaders(data),
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw Object.assign(new Error(result.error || "Không kết nối được tài khoản."), { status: response.status });
  }
  return response.json();
}

async function retireLearningData(id, generation) {
  const marker = generationKey(id);
  const cleanupKey = marker + ".pending";
  const previous = Number(localStorage.getItem(marker) ?? 0);
  const pending = new Set(JSON.parse(localStorage.getItem(cleanupKey) ?? "[]"));
  pending.add(0);
  pending.add(previous);
  const retired = [...pending].filter(value => Number.isSafeInteger(value) && value >= 0 && value < generation);
  localStorage.setItem(cleanupKey, JSON.stringify(retired));
  localStorage.setItem(marker, String(generation));
  const notDeleted = await Promise.all(retired.map(async old => {
    const scope = accountScope(id, old);
    const prefix = `toeic.account.${scope}.`;
    for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key);
    return await clearAttemptDatabase(scope) ? null : old;
  }));
  const waiting = notDeleted.filter(value => value !== null);
  localStorage.setItem(cleanupKey, JSON.stringify(waiting));
  return waiting.length > 0;
}

export async function loadLearning() {
  const session = await learningRequest("session", "GET", undefined, AbortSignal.timeout(20000));
  if (!session || !(session.user === null || typeof session.user?.id === "string")) {
    throw new Error("Chưa xác nhận được phiên đăng nhập.");
  }
  Object.assign(learning, session, { available: true });
  const generation = session.user?.generation ?? 0;
  const scope = accountScope(session.user?.id, generation);
  setStorageUser(scope);
  setAttemptUser(scope);
  learning.cleanupPending = generation > 0 && await retireLearningData(session.user.id, generation).catch(() => true);
  if (learning.profile) {
    try { await refreshPlan(); } catch { /* The account page can retry. */ }
  }
}

function acceptPlan(result, request) {
  if (request < successfulPlanRequest) return learning.plan;
  successfulPlanRequest = request;
  learning.plan = result.plan;
  learning.learned = new Set(result.learned ?? []);
  learning.reviewSchedule = new Map((result.reviewSchedule ?? []).map(word => [word.term, word]));
  return result.plan;
}

export async function refreshPlan() {
  await updates.catch(() => {});
  const request = ++planRequest;
  return acceptPlan(await learningRequest("today"), request);
}

export function updateDailyWord(change) {
  const task = updates.catch(() => {}).then(async () => {
    const request = ++planRequest;
    return acceptPlan(await learningRequest("today", "PATCH", change), request);
  });
  updates = task;
  return task;
}
