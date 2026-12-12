import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { levels } from "../frontend/data/levels.js";
import { readCatalog } from "./catalog.mjs";
import { assessPlacement, placementQuestions } from "./placement.mjs";
import { calendarDay, profileFor, saveProfile, todayPlan, updateRecall, updateWord, validDay } from "./study-plan.mjs";

const derive = promisify(scrypt);
const sessionAge = 30 * 86400;
const sessionName = "toeic_session";
const generationHeader = "X-TOEIC-Learning-Generation";
const examLength = { "full-speaking": 11, "full-writing": 8 };
const examStates = new Set(["answered", "unrecorded", "blank", "unsubmitted"]);
const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const tokenHash = token => createHash("sha256").update(token).digest("hex");

class RequestError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

async function readJson(request, limit = 8192) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json" || !request.body) {
    throw new RequestError("Yêu cầu cần nội dung JSON.", 415);
  }
  const reader = request.body.getReader();
  const parts = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) { await reader.cancel(); throw new RequestError("Dữ liệu quá lớn.", 413); }
    parts.push(value);
  }
  try {
    const value = JSON.parse(Buffer.concat(parts).toString("utf8"));
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* Report a validation error below. */ }
  throw new RequestError("Dữ liệu gửi lên không hợp lệ.");
}

function cookieToken(request) {
  return request.headers.get("cookie")?.match(/(?:^|;\s*)toeic_session=([a-f0-9]{64})(?:;|$)/)?.[1];
}

function sessionCookie(request, token, maxAge, secure) {
  const extra = secure || new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${sessionName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${extra}`;
}

function credentials(input) {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 128) {
    throw new RequestError("Nhập email hợp lệ và mật khẩu từ 10 đến 128 ký tự.");
  }
  return { email, password };
}

function examRecord(payload, key) {
  if (!payload || payload.id !== key || typeof payload.testId !== "string" || !Object.hasOwn(examLength, payload.testId) || !Number.isSafeInteger(payload.finishedAt) ||
      payload.finishedAt < 0 || payload.finishedAt > 8640000000000000 || !Array.isArray(payload.results) ||
      payload.results.length !== examLength[payload.testId] || !payload.results.every(result =>
        examStates.has(result?.state) && typeof result.timedOut === "boolean" && (result.state !== "unsubmitted" || !result.timedOut) &&
        (result.state !== "unrecorded" || payload.testId === "full-speaking"))) return null;
  return { id: key, testId: payload.testId, finishedAt: payload.finishedAt,
    results: payload.results.map(({ state, timedOut }) => ({ state, timedOut })) };
}

export function createSessionLookup(db, now = Date.now) {
  const active = db.prepare(`SELECT users.id, users.email, users.learning_generation AS generation FROM sessions
    JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires > ?`);
  return request => {
    const token = cookieToken(request);
    return token ? active.get(tokenHash(token), now()) : null;
  };
}

export function createLearningApi(db, { now = Date.now, secure = false } = {}) {
  const attempts = new Map();

  function throttle(key, maximum) {
    const timestamp = now();
    for (const [item, window] of attempts) if (window.until <= timestamp) attempts.delete(item);
    if (attempts.size >= 10000 && !attempts.has(key)) throw new RequestError("Quá nhiều yêu cầu. Hãy thử lại sau.", 429);
    const record = attempts.get(key) ?? { count: 0, until: timestamp + 15 * 60000 };
    if (record.count >= maximum) throw new RequestError("Quá nhiều lần thử. Hãy thử lại sau 15 phút.", 429);
    record.count++;
    attempts.set(key, record);
  }

  function payload(user) {
    if (!user) return { user: null, profile: null, placement: null };
    const suggested = db.prepare("SELECT level FROM placements WHERE user_id = ?").get(user.id);
    return { user, profile: profileFor(db, user.id), placement: suggested?.level ?? null };
  }

  const account = db.prepare("SELECT id, email, learning_generation AS generation FROM users WHERE id = ?");
  const sessionUser = createSessionLookup(db, now);

  function verifyGeneration(request, user) {
    if ((request.headers.get(generationHeader) ?? "0") !== String(user.generation)) {
      throw new RequestError("Dữ liệu học của tài khoản đã được đặt lại. Hãy tải lại trang.", 409);
    }
  }

  function verifySession(request, user) {
    const current = sessionUser(request);
    if (current?.id !== user.id) throw new RequestError("Hãy đăng nhập để tiếp tục.", 401);
    verifyGeneration(request, current);
  }

  function issueSession(user) {
    const token = randomBytes(32).toString("hex");
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)").run(tokenHash(token), user, now() + sessionAge * 1000);
    return token;
  }

  function revoke(request) {
    const token = cookieToken(request);
    if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash(token));
  }

  async function signIn(request, action, address) {
    throttle(`ip:${address}`, 35);
    const { email, password } = credentials(await readJson(request));
    throttle(`email:${email}`, 10);
    let user = db.prepare("SELECT id, email, salt, password_hash FROM users WHERE email = ?").get(email);
    if (action === "register") {
      const salt = randomBytes(16).toString("hex");
      const hashed = await derive(password, salt, 64);
      const id = randomUUID();
      const result = db.prepare("INSERT OR IGNORE INTO users (id, email, salt, password_hash) VALUES (?, ?, ?, ?)")
        .run(id, email, salt, hashed.toString("hex"));
      if (!result.changes) throw new RequestError("Email này đã có tài khoản. Hãy chọn đăng nhập.", 409);
      user = { id, email };
    } else {
      const actual = await derive(password, user?.salt ?? "00000000000000000000000000000000", 64);
      const expected = Buffer.from(user?.password_hash ?? "00".repeat(64), "hex");
      if (!timingSafeEqual(actual, expected) || !user) throw new RequestError("Email hoặc mật khẩu chưa đúng.", 401);
    }
    revoke(request);
    db.prepare("DELETE FROM sessions WHERE expires <= ?").run(now());
    const token = issueSession(user.id);
    return json(payload(account.get(user.id)), action === "register" ? 201 : 200, { "Set-Cookie": sessionCookie(request, token, sessionAge, secure) });
  }

  async function resetLearningData(request, user) {
    const password = credentials({ email: user.email, password: (await readJson(request)).password }).password;
    throttle(`reset:${user.id}`, 5);
    const stored = db.prepare("SELECT salt, password_hash FROM users WHERE id = ?").get(user.id);
    const actual = await derive(password, stored.salt, 64);
    if (!timingSafeEqual(actual, Buffer.from(stored.password_hash, "hex"))) throw new RequestError("Mật khẩu chưa đúng.", 403);

    db.exec("BEGIN IMMEDIATE");
    let renewed, cleared;
    try {
      verifySession(request, user);
      for (const table of ["learning_records", "study_days", "learned_words", "recall_reviews", "placements", "profiles", "sessions"]) {
        db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(user.id);
      }
      db.prepare("UPDATE users SET learning_generation = learning_generation + 1 WHERE id = ?").run(user.id);
      renewed = issueSession(user.id);
      cleared = account.get(user.id);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return json(payload(cleared), 200, { "Set-Cookie": sessionCookie(request, renewed, sessionAge, secure) });
  }

  return async function handleLearning(request, address = "local") {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/learning/")) return null;
    const action = url.pathname.slice("/api/learning/".length);
    const method = request.method;
    try {
      const origin = request.headers.get("origin");
      if (method !== "GET" && (origin && origin !== url.origin || request.headers.get("sec-fetch-site") === "cross-site")) {
        throw new RequestError("Nguồn yêu cầu không hợp lệ.", 403);
      }
      if (action === "catalog" && method === "GET") return json(readCatalog(db));
      if (["register", "login"].includes(action) && method === "POST") return await signIn(request, action, address);
      if (action === "logout" && method === "POST") {
        revoke(request);
        return json(payload(null), 200, { "Set-Cookie": sessionCookie(request, "", 0, secure) });
      }
      const token = cookieToken(request);
      const user = sessionUser(request);
      if (action === "session" && method === "GET") {
        if (!user) return json(payload(null));
        // Renew both deadlines together while keeping this device's existing token.
        db.prepare("UPDATE sessions SET expires = ? WHERE token_hash = ?")
          .run(now() + sessionAge * 1000, tokenHash(token));
        return json(payload(user), 200, { "Set-Cookie": sessionCookie(request, token, sessionAge, secure) });
      }
      if (!user) throw new RequestError("Hãy đăng nhập để tiếp tục.", 401);
      verifyGeneration(request, user);
      if (action === "data" && method === "DELETE") return await resetLearningData(request, user);
      if (action === "records") {
        if (url.searchParams.get("owner") !== user.id) throw new RequestError("Tài khoản đã thay đổi. Hãy tải lại trang.", 409);
        if (method === "GET") {
          const after = Number(url.searchParams.get("after") || 0);
          if (!Number.isSafeInteger(after) || after < 0) throw new RequestError("Mốc đồng bộ không hợp lệ.");
          const records = db.prepare(`SELECT kind, item_key AS key, revision, payload FROM learning_records
            WHERE user_id=? AND revision>? ORDER BY revision LIMIT 32`).all(user.id, after);
          return json({ records: records.map(row => ({ ...row, payload: JSON.parse(row.payload) })) });
        }
        if (method === "PUT") {
          const { kind, key, base, payload } = await readJson(request, 512 * 1024);
          verifySession(request, user);
          const string = value => typeof value === "string";
          const summary = kind === "exam" ? examRecord(payload, key) : null;
          const valid = kind === "draft" ? payload === null || payload?.promptId === key && string(payload.text) &&
            string(payload.id) && Number.isFinite(payload.remaining) && Number.isFinite(payload.updatedAt) &&
            ["writing", "review"].includes(payload.phase) && (payload.editorId === undefined ||
              string(payload.editorId) && /^[a-f0-9-]{36}$/.test(payload.editorId) && Number.isSafeInteger(payload.revision) && payload.revision > 0) :
            kind === "attempt" ? payload?.id === key && payload.mode === "writing" && string(payload.text) &&
              string(payload.prompt?.id) && string(payload.prompt?.title) && Number.isFinite(payload.savedAt) :
            kind === "exam" ? summary : kind === "note" && payload?.id === key && string(payload.question) && string(payload.expected) &&
              string(payload.title) && string(payload.source) && typeof payload.resolved === "boolean";
          if (!string(key) || !key.length || key.length > 512 || !Number.isSafeInteger(base) || base < 0 || !valid)
            throw new RequestError("Bản ghi học tập không hợp lệ.");
          const stored = db.prepare("SELECT revision, payload FROM learning_records WHERE user_id=? AND kind=? AND item_key=?")
            .get(user.id, kind, key);
          const body = JSON.stringify(summary ?? payload);
          if (stored?.payload === body) return json({ revision: stored.revision });
          const current = kind === "draft" ? JSON.parse(stored?.payload ?? null) : null;
          const sameEditor = kind === "draft" && payload?.editorId && current?.editorId === payload.editorId && current.id === payload.id;
          if (sameEditor && payload.revision <= current.revision) {
            return json({ conflict: true, revision: stored.revision, payload: current, superseded: payload.revision < current.revision });
          }
          if (base !== (stored?.revision ?? 0) && !(sameEditor && payload.revision > current.revision)) {
            const serverPayload = kind === "draft" ? current : JSON.parse(stored?.payload ?? null);
            const finished = kind === "draft" && payload && !current ? db.prepare(
              "SELECT payload FROM learning_records WHERE user_id=? AND kind='attempt' AND item_key=?"
            ).get(user.id, payload.id) : null;
            return json({ conflict: true, revision: stored?.revision ?? 0, payload: serverPayload,
              alreadySaved: Boolean(finished && JSON.parse(finished.payload).text.trim() === payload.text.trim()) });
          }
          const result = db.prepare("INSERT OR REPLACE INTO learning_records(user_id, kind, item_key, payload) VALUES (?, ?, ?, ?)")
            .run(user.id, kind, key, body);
          return json({ revision: Number(result.lastInsertRowid) });
        }
      }
      if (action === "placement" && method === "GET") return json({ questions: placementQuestions });
      if (action === "placement" && method === "POST") {
        const result = assessPlacement((await readJson(request)).answers);
        verifySession(request, user);
        if (!result) throw new RequestError("Hãy trả lời đủ các câu trong bài kiểm tra.");
        db.prepare(`INSERT INTO placements (user_id, level) VALUES (?, ?)
          ON CONFLICT(user_id) DO UPDATE SET level=excluded.level`).run(user.id, result.level);
        return json(result);
      }
      if (action === "profile" && method === "PUT") {
        const { level, examDate, focus, zone, target, speakingTarget, writingTarget, dailyMinutes } = await readJson(request);
        verifySession(request, user);
        let day;
        if (typeof zone !== "string" || zone.length > 80) throw new RequestError("Múi giờ không hợp lệ.");
        try { day = calendarDay(now(), zone); } catch { throw new RequestError("Múi giờ không hợp lệ."); }
        if (!levels.includes(level) || !["both", "speaking", "writing"].includes(focus) || !validDay(examDate) || examDate < day ||
            (target != null && (!Number.isInteger(target) || target < 1 || target > 40))) {
          throw new RequestError("Chọn trình độ, ngày thi từ hôm nay trở đi và mục tiêu từ 1 đến 40 nếu muốn tự đặt.");
        }
        const validScore = score => score == null || Number.isInteger(score) && score >= 0 && score <= 200;
        if (!validScore(speakingTarget) || !validScore(writingTarget) || dailyMinutes != null && ![5, 15, 30].includes(dailyMinutes)) {
          throw new RequestError("Điểm mục tiêu nằm trong khoảng 0–200. Thời lượng học có thể là 5, 15 hoặc 30 phút.");
        }
        return json({ profile: saveProfile(db, user.id, { level, examDate, zone, focus, target: target ?? null, speakingTarget,
          writingTarget, dailyMinutes }, day) });
      }
      if (action === "today" && ["GET", "PATCH"].includes(method)) {
        const profile = profileFor(db, user.id);
        if (!profile) return json({ plan: null });
        if (method === "PATCH") {
          const { term, done, remembered, recall, date } = await readJson(request);
          verifySession(request, user);
          const day = calendarDay(now(), profile.zone);
          if (date !== day) throw new RequestError("Đã sang ngày học mới. Hãy mở lại danh sách hôm nay.", 409);
          const validRecall = ["missed", "remembered"].includes(recall) && done === undefined && remembered === undefined;
          const validWord = recall === undefined && (typeof done === "boolean" || typeof remembered === "boolean");
          if (typeof term !== "string" || (!validRecall && !validWord)) throw new RequestError("Tiến độ từ vựng không hợp lệ.");
          const saved = validRecall ? updateRecall(db, user.id, day, term, recall) : updateWord(db, user.id, day, term, { done, remembered });
          if (!saved) throw new RequestError("Từ này không thuộc nhóm hôm nay hoặc lượt cần ôn.", 404);
        }
        const plan = todayPlan(db, user.id, profile, now());
        const reviewSchedule = db.prepare(`SELECT term, stage, next_review AS nextReview FROM learned_words WHERE user_id = ?`).all(user.id);
        return json({ plan, learned: reviewSchedule.map(word => word.term), reviewSchedule });
      }
      return json({ error: "Không có tính năng này." }, 404);
    } catch (error) {
      if (error instanceof RequestError) return json({ error: error.message }, error.status);
      console.error("Learning API:", error.message);
      return json({ error: "Máy chủ chưa lưu được dữ liệu. Hãy thử lại." }, 500);
    }
  };
}
