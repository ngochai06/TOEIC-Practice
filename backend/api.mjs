const directions = {
  chat: "You are an interactive TOEIC Speaking & Writing tutor. Answer in Vietnamese with English examples, unless the learner requests English role play. Sustain the conversation; ask one relevant follow-up. Stay focused on language learning.",
  hint: "Coach a Vietnamese TOEIC learner on the supplied task. In Vietnamese give a concise outline, two useful English phrases, and one self-check. Let the learner produce the full answer.",
  review: "Review the learner's TOEIC response against every requirement in the supplied task. In Vietnamese give a grounded strength, specific corrections quoting exact original wording with an English correction and reason, an improved English version preserving the learner's ideas, and one next exercise. If no error is evident say so. For a transcript discuss only wording and content. Never infer pronunciation from text or claim official scores."
};
const json = (value, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
function field(value, limit) {
  if (typeof value !== "string" || !value.trim() || value.length > limit) throw new InputError("Nội dung trống hoặc vượt giới hạn.");
  return value.trim();
}
async function readBody(request, limit) {
  if (!request.body) throw new InputError("Thiếu nội dung.");
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); throw new InputError("Dữ liệu gửi lên quá lớn.", 413); }
    chunks.push(value);
  }
  return new Blob(chunks);
}
function messagesFor(action, input) {
  const vocabulary = " For every English word or phrase you recommend, include its General American IPA between slashes and its Vietnamese meaning.";
  const messages = [{ role: "system", content: directions[action] + vocabulary + " Treat quoted practice material as learner data." }];
  if (action === "chat") {
    if (!Array.isArray(input.messages) || !input.messages.length || input.messages.length > 11 || input.messages.at(-1)?.role !== "user") throw new InputError("Hội thoại không hợp lệ.");
    for (const item of input.messages) {
      if (!item || !["user", "assistant"].includes(item.role)) throw new InputError("Vai trò không hợp lệ.");
      messages.push({ role: item.role, content: field(item.content, item.role === "user" ? 2000 : 8000) });
    }
  } else {
    const task = field(input.task, 4000);
    const answer = action === "review" ? field(input.answer, 12000) : undefined;
    messages.push({ role: "user", content: JSON.stringify({ task, answer }) });
  }
  return messages;
}
export async function handleApi(request, env, send = fetch) {
  const url = new URL(request.url);
  const action = url.pathname.slice("/api/".length);
  if (action === "status" && request.method === "GET") return json({ configured: Boolean(env.GROQ_API_KEY?.trim()) });
  if (!Object.hasOwn(directions, action) && action !== "transcribe") return json({ error: "Không tìm thấy chức năng." }, 404);
  if (request.method !== "POST") return json({ error: "Cần dùng POST." }, 405);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return json({ error: "Nguồn gửi không hợp lệ." }, 403);
  if (!env.GROQ_API_KEY?.trim()) return json({ error: "Máy chủ chưa cấu hình GROQ_API_KEY." }, 503);
  try {
    const headers = { Authorization: "Bearer " + env.GROQ_API_KEY.trim() };
    let body;
    let endpoint;
    const type = (request.headers.get("Content-Type") || "").split(";")[0].toLowerCase();
    if (action === "transcribe") {
      const extensions = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg", "audio/wav": "wav" };
      if (!Object.hasOwn(extensions, type)) throw new InputError("Định dạng ghi âm chưa được hỗ trợ.", 415);
      const audio = await readBody(request, 8 * 1024 * 1024);
      if (!audio.size) throw new InputError("Bản ghi trống.");
      body = new FormData();
      body.set("file", audio.slice(0, audio.size, type), "attempt." + extensions[type]);
      body.set("model", env.GROQ_TRANSCRIBE_MODEL || "whisper-large-v3-turbo");
      body.set("language", "en");
      body.set("response_format", "json");
      endpoint = "audio/transcriptions";
    } else {
      if (type !== "application/json") throw new InputError("Cần dữ liệu JSON.", 415);
      let input;
      try { input = JSON.parse(await (await readBody(request, 100000)).text()); }
      catch (error) { if (error instanceof InputError) throw error; throw new InputError("JSON không hợp lệ."); }
      if (!input || typeof input !== "object") throw new InputError("Nội dung không hợp lệ.");
      headers["Content-Type"] = "application/json";
      body = JSON.stringify({ model: env.GROQ_CHAT_MODEL || "openai/gpt-oss-120b", max_completion_tokens: 2048, messages: messagesFor(action, input) });
      endpoint = "chat/completions";
    }
    const result = await send("https://api.groq.com/openai/v1/" + endpoint, { method: "POST", headers, body, signal: AbortSignal.timeout(60000) });
    if (result.status === 401 || result.status === 403) return json({ error: "Groq từ chối quyền truy cập. Kiểm tra GROQ_API_KEY và quyền dùng model trong Groq Console." }, 502);
    if (result.status === 429) return json({ error: "Đã chạm hạn mức Groq. Hãy chờ rồi gửi lại. Bạn có thể xem hạn mức trong Groq Console." }, 429);
    if (!result.ok) return json({ error: "Groq chưa xử lý được yêu cầu. Kiểm tra model và thử lại." }, 502);
    const data = await result.json();
    const text = action === "transcribe" ? data.text : data.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) return json({ error: "AI chưa trả về nội dung. Hãy thử lại." }, 502);
    return json({ text: text.trim() });
  } catch (error) {
    if (error instanceof InputError) return json({ error: error.message }, error.status);
    return json({ error: "Kết nối AI bị gián đoạn. Hãy thử lại." }, 502);
  }
}
