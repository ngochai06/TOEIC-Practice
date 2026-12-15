import { flowPanel } from "./voice-flow.js";
import { ask, provider } from "./coach.js";
import { element } from "./common.js";
import { inboxRequirements } from "../data/inbox-requirements.js";
import { recordReviewPractice, reviewResult } from "./notebook-data.js";
import { retryAnswer } from "./retry-answer.js";
import { sentenceChanges } from "./attempt-comparison.js";

const correctionLabels = { grammar: "Ngữ pháp", "word-choice": "Chọn từ", collocation: "Kết hợp từ",
  style: "Phong cách · tùy chọn", advanced: "Diễn đạt nâng cao · tùy chọn" };

function renderWritingFeedback(panel, details, answer) {
  panel.replaceChildren();
  if (!details) return;
  for (const correction of details.corrections) {
    const row = element("p");
    const quote = element("mark", correction.quote);
    const replacement = element("span", ` → ${correction.correction}`);
    quote.lang = replacement.lang = "en";
    row.append(element("strong", correctionLabels[correction.kind] + " · "), quote, replacement, element("span", " — " + correction.reason));
    panel.append(row);
  }
  if (!details.versions) return;
  const versions = { minimal: "Chỉnh ngữ pháp tối thiểu", natural: "Cách viết tự nhiên hơn", model: "Bài mẫu nâng cao" };
  for (const [key, title] of Object.entries(versions)) {
    const section = element("details", undefined, "attempt-comparison");
    section.append(element("summary", title));
    const diff = sentenceChanges(answer, details.versions[key]);
    const columns = element("div", undefined, "compare-grid");
    for (const [label, lines] of [["Bài của bạn", diff.original], [title, diff.revision]]) {
      const column = element("div", undefined, "compare-text");
      column.append(element("h4", label));
      for (const line of lines) {
        const paragraph = element("p");
        const content = element(line.change === "same" ? "span" : "mark", line.text);
        content.lang = "en";
        paragraph.append(content);
        column.append(paragraph);
      }
      columns.append(column);
    }
    section.append(columns);
    panel.append(section);
  }
}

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

export function attachReview(panel, { mode, prompt, writing = () => "", audio = () => null, initial = {}, onReviewed, onBusy, allowRetry = true, trainingAssessment = false }) {
  initial ??= {};
  const speaking = mode === "speaking";
  const action = button(speaking ? "Nhận xét bài nói" : "Nhận xét bài viết");
  const cancel = button("Hủy yêu cầu");
  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  const output = element("div", initial.feedback || "", "coach-copy");
  const structured = element("div");
  let details = initial.reviewDetails;
  const evidenceId = initial.id ?? crypto.randomUUID();
  const transcript = element("textarea");
  Object.assign(transcript, { lang: "en", rows: 3, maxLength: 12000, value: initial.transcript || "" });
  const transcriptBox = element("details", undefined, "translation-hint");
  const label = element("label", "Lời bạn đã nói (tiếng Anh)");
  label.append(transcript);
  transcriptBox.append(element("summary", "Xem hoặc sửa bản chép lời"), label);
  const controls = element("div", undefined, "actions");
  controls.append(action, cancel);
  panel.replaceChildren(controls, element("small", speaking
    ? "Gia sư nhận xét ý và cách diễn đạt từ bản chép lời. Chỉ có bản chép lời thì không đo được phát âm, trọng âm, ngữ điệu hoặc khoảng ngắt. Khi dùng Groq, bản ghi được gửi để chép lời nếu ô này trống."
    : "Khi dùng Groq, nút này gửi đề và phần bạn đã viết để nhận góp ý.", "practice-note"), status);
  const flow = speaking && flowPanel(panel);
  if (speaking) panel.append(transcriptBox);
  panel.append(output, structured);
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
    const original = { id: initial.id, savedAt: initial.savedAt || Date.now(), feedback: output.textContent,
      ...(speaking ? { transcript: text(), audio: audio() } : { text: text() }) };
    editor.hidden = false;
    retry.hidden = true;
    closeRetry = retryAnswer(editor, mode, prompt, original, attachReview);
  };
  let reviewedText = initial.feedback ? (speaking ? transcript.value : writing()).trim() : "";
  if (!speaking && details?.corrections && Array.isArray(details.corrections)) renderWritingFeedback(structured, details, reviewedText);
  let request;
  cancel.hidden = true;
  const text = () => (speaking ? transcript.value : writing()).trim();
  function refresh() {
    if (speaking) flow(audio(), text());
    action.disabled = Boolean(request) || !(text() || speaking && audio());
    output.hidden = !output.textContent;
    structured.hidden = text() !== reviewedText;
    retry.hidden = !allowRetry || Boolean(closeRetry || request) || !reviewedText || text() !== reviewedText;
    if (output.textContent && !request) status.textContent = text() !== reviewedText
      ? "Bạn đã sửa câu trả lời. Bấm nhận xét lại để kiểm tra bản mới." : "";
  }
  function snapshot() {
    return { ...(speaking && text() ? { transcript: text() } : {}),
      ...(reviewedText && reviewedText === text() && output.textContent ? { feedback: output.textContent, ...(details ? { reviewDetails: details } : {}) } : {}) };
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
        flow(audio(), answer);
      }
      status.textContent = "Đang đối chiếu câu trả lời với yêu cầu của đề…";
      const raw = await ask(engine, "review", { task: taskContext(mode, prompt), answer, mode, withPractice: true, ...(trainingAssessment ? { trainingAssessment } : {}) }, { signal });
      if (signal.aborted) return;
      const review = reviewResult(raw, answer);
      const { feedback, practice } = review;
      details = review.details;
      reviewedText = answer;
      output.textContent = feedback;
      if (!speaking) renderWritingFeedback(structured, details, answer);
      practiceLink.hidden = true;
      status.textContent = "";
      if (text() === answer) {
        if (practice) {
          const note = recordReviewPractice(mode, prompt.title, practice, new Date(), evidenceId);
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
