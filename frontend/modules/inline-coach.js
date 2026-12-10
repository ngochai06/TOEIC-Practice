import { ask, provider } from "./coach.js";
import { element } from "./common.js";
import { inboxRequirements } from "../data/inbox-requirements.js";
import { recordReviewPractice, reviewResult } from "./notebook-data.js";
import { retryAnswer } from "./retry-answer.js";

function taskContext(mode, prompt) {
  const requirements = prompt.subject && prompt.id ? inboxRequirements(prompt) : [];
  return [mode === "writing" ? "Writing" : "Speaking", prompt.title, prompt.sender, prompt.subject, prompt.message,
    prompt.text, prompt.question, prompt.photo?.alt, prompt.instruction, ...requirements.filter(r => r !== prompt.instruction)]
    .filter(Boolean).join("\n").slice(0, 4000);
}

function button(label) {
  const control = element("button", label, "button subtle");
  control.type = "button";
  return control;
}

export function attachHint(toggle, panel, mode, prompt) {
  const controller = new AbortController();
  const task = taskContext(mode, prompt);
  const notes = element("div", undefined, "coach-copy");
  const message = element("p", "", "practice-note");
  message.setAttribute("role", "status");
  const follow = element("form", undefined, "coach-follow");
  const label = element("label", "Hỏi thêm về đề này");
  const input = element("input");
  Object.assign(input, { required: true, maxLength: 1400 });
  label.append(input);
  const send = element("button", "Gửi câu hỏi", "button subtle");
  follow.append(label, send);
  const replies = element("div", undefined, "coach-copy");
  panel.replaceChildren(notes, message, replies, follow);
  panel.hidden = follow.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
  let engine, loaded = false, busy = false;
  const turns = [];
  const signal = controller.signal;

  toggle.onclick = async () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
    if (panel.hidden || busy || loaded) return;
    busy = true;
    const outline = prompt.outline?.length ? prompt.outline : prompt.subject ? inboxRequirements(prompt) : [prompt.instruction];
    notes.textContent = outline.filter(Boolean).join("\n");
    message.textContent = "Đang lấy gợi ý…";
    try {
      engine = await provider();
      if (signal.aborted) return;
      if (engine === "none") {
        message.textContent = "Đây là gợi ý có sẵn của đề. Gia sư AI hiện chưa kết nối.";
        return;
      }
      const hint = await ask(engine, "hint", { task }, { signal });
      if (signal.aborted) return;
      notes.textContent = hint;
      loaded = true;
      message.textContent = "";
      follow.hidden = false;
    } catch (error) { if (!signal.aborted) message.textContent = error.message + " Đóng rồi mở gợi ý để thử lại."; }
    finally { busy = false; }
  };
  follow.onsubmit = async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (busy || !question) return;
    busy = input.disabled = send.disabled = true;
    message.textContent = "Gia sư đang trả lời…";
    try {
      const turn = { role: "user", content: question };
      const messages = [{ role: "user", content: task.slice(0, 2000) }, { role: "assistant", content: notes.textContent.slice(0, 8000) }, ...turns.slice(-6), turn];
      const reply = await ask(engine, "chat", { messages }, { signal });
      if (signal.aborted) return;
      turns.push(turn, { role: "assistant", content: reply });
      replies.append(element("strong", question), element("p", reply));
      input.value = message.textContent = "";
    } catch (error) { if (!signal.aborted) message.textContent = error.message; }
    finally { busy = input.disabled = send.disabled = false; }
  };
  return () => controller.abort();
}

export function attachReview(panel, { mode, prompt, writing = () => "", audio = () => null, initial = {}, onReviewed, onBusy, allowRetry = true }) {
  initial ??= {};
  const speaking = mode === "speaking";
  const action = button(speaking ? "Nhận xét bài nói" : "Nhận xét bài viết");
  const cancel = button("Hủy yêu cầu");
  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  const output = element("div", initial.feedback || "", "coach-copy");
  const transcript = element("textarea");
  Object.assign(transcript, { lang: "en", rows: 3, maxLength: 12000, value: initial.transcript || "" });
  const transcriptBox = element("details", undefined, "translation-hint");
  const label = element("label", "Lời bạn đã nói (tiếng Anh)");
  label.append(transcript);
  transcriptBox.append(element("summary", "Xem hoặc sửa bản chép lời"), label);
  const controls = element("div", undefined, "actions");
  controls.append(action, cancel);
  panel.replaceChildren(controls, element("small", speaking
    ? "Gia sư nhận xét ý và cách diễn đạt từ bản chép lời. Khi dùng Groq, bản ghi sẽ được gửi để chép lời nếu ô này trống."
    : "Khi dùng Groq, nút này gửi đề và phần bạn đã viết để nhận góp ý.", "practice-note"), status);
  if (speaking) panel.append(transcriptBox);
  panel.append(output);
  const practiceLink = element("a", "Ôn lỗi này ở Hôm nay", "text-button");
  practiceLink.href = "./#today-mistakes-title";
  practiceLink.hidden = true;
  const retry = button("Thử lại sau góp ý");
  const editor = element("section", undefined, "retry-answer");
  editor.hidden = true;
  panel.append(practiceLink, retry, editor);
  let closeRetry;
  retry.onclick = () => {
    if (closeRetry) return;
    const original = { savedAt: initial.savedAt || Date.now(), feedback: output.textContent,
      ...(speaking ? { transcript: text(), audio: audio() } : { text: text() }) };
    editor.hidden = false;
    retry.hidden = true;
    closeRetry = retryAnswer(editor, mode, prompt, original, attachReview);
  };
  let reviewedText = initial.feedback ? (speaking ? transcript.value : writing()).trim() : "";
  let request;
  cancel.hidden = true;
  const text = () => (speaking ? transcript.value : writing()).trim();
  function refresh() {
    action.disabled = Boolean(request) || !(text() || speaking && audio());
    output.hidden = !output.textContent;
    retry.hidden = !allowRetry || Boolean(closeRetry || request) || !reviewedText || text() !== reviewedText;
    if (output.textContent && !request) status.textContent = text() !== reviewedText
      ? "Bạn đã sửa câu trả lời. Bấm nhận xét lại để kiểm tra bản mới." : "";
  }
  function snapshot() {
    return { ...(speaking && text() ? { transcript: text() } : {}),
      ...(reviewedText && reviewedText === text() && output.textContent ? { feedback: output.textContent } : {}) };
  }
  function stop() {
    request?.abort();
    request = undefined;
    cancel.hidden = true;
    transcript.disabled = false;
    refresh();
  }
  cancel.onclick = () => { stop(); onBusy?.(false); status.textContent = "Đã hủy yêu cầu."; };
  transcript.oninput = refresh;
  action.onclick = async () => {
    if (request || action.disabled) return;
    const controller = request = new AbortController();
    const { signal } = controller;
    let answer = text();
    cancel.hidden = false;
    transcript.disabled = action.disabled = true;
    onBusy?.(true);
    status.textContent = "Đang kết nối gia sư…";
    try {
      const engine = await provider();
      if (signal.aborted) return;
      if (engine === "none") throw new Error("Gia sư AI chưa kết nối. Hãy kiểm tra kết nối hoặc cấu hình GROQ_API_KEY trên máy chủ rồi thử lại.");
      if (speaking && !answer) {
        transcriptBox.open = true;
        if (engine !== "server") throw new Error("Nhập bản chép lời tiếng Anh để gia sư trên thiết bị nhận xét.");
        status.textContent = "Đang chép lời bản ghi…";
        const words = await ask(engine, "transcribe", audio(), { signal });
        if (signal.aborted) return;
        answer = transcript.value = words.trim();
      }
      status.textContent = "Đang đối chiếu câu trả lời với yêu cầu của đề…";
      const raw = await ask(engine, "review", { task: taskContext(mode, prompt), answer, withPractice: true }, { signal });
      if (signal.aborted) return;
      const { feedback, practice } = reviewResult(raw, answer);
      reviewedText = answer;
      output.textContent = feedback;
      practiceLink.hidden = true;
      status.textContent = "";
      if (text() === answer) {
        if (practice) {
          const note = recordReviewPractice(mode, prompt.title, practice);
          if (note) {
            practiceLink.href = "./?mistake=" + encodeURIComponent(note.id) + "#today-mistakes-title";
            practiceLink.hidden = false;
          }
        }
        await onReviewed?.(snapshot());
      }
    } catch (error) {
      if (!signal.aborted) status.textContent = error.message || "Chưa lấy được nhận xét. Hãy thử lại.";
    } finally {
      if (request === controller) {
        const message = status.textContent;
        request = undefined;
        cancel.hidden = true;
        transcript.disabled = false;
        onBusy?.(false);
        refresh();
        if (message) status.textContent = message;
      }
    }
  };
  refresh();
  return { refresh, snapshot, dispose() { stop(); closeRetry?.(); } };
}
