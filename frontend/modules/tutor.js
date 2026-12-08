import { byId, element, read, save } from "./common.js";
import { readAttempts, saveAttempt } from "../storage.js";
import { prompts } from "../prompts.js";
import { suggestedVocabulary } from "./daily-vocabulary.js";
import { ask } from "./coach.js";
import { showVocabularyNotes } from "./vocabulary-notes.js";
export async function initTutor(engineStatus) {
  const params = new URLSearchParams(location.search);
  const id = params.get("attempt");
  const hint = params.get("hint");
  const box = byId("context-box");
  const message = byId("ai-message");
  const analyze = byId("analyze");
  const chatButton = byId("chat-form").querySelector("button");
  chatButton.disabled = analyze.disabled = true;
  const engine = await engineStatus;
  byId("ai-status").textContent = {
    server: "Gia sư GroqCloud · Groq xử lý các tin nhắn, bài viết hoặc bản ghi bạn chọn gửi.",
    device: "AI trên thiết bị · Hãy trao đổi bằng tiếng Anh.",
    none: "Gia sư chưa kết nối. Để bật AI, chủ website cần đặt GROQ_API_KEY trong cấu hình máy chủ."
  }[engine];
  let attempt;
  let prompt;
  if (id) {
    try { attempt = (await readAttempts()).find(item => item.id === id); }
    catch { message.textContent = "Trình duyệt không đọc được lịch sử bài làm."; }
    prompt = attempt?.prompt;
    if (!attempt && !message.textContent) message.textContent = "Bài đã chọn không có trong lịch sử của trình duyệt này.";
  } else if (hint) prompt = Object.values(prompts).flat().find(item => item.id === hint);
  const task = prompt ? [prompt.title, prompt.question, prompt.sender, prompt.subject, prompt.message, prompt.instruction].filter(Boolean).join("\n") : "";
  const transcript = element("textarea");
  transcript.maxLength = 12000;
  transcript.setAttribute("aria-label","Bản chép lời tiếng Anh");
  const transcribeButton = element("button", "Chép lời bằng Groq");
  transcribeButton.type = "button";
  transcribeButton.className = "button subtle";
  if (prompt) {
    box.hidden = false;
    byId("context-title").textContent = prompt.title;
    byId("task-description").textContent = task.slice(prompt.title.length).trim();
    function refreshVocabulary() {
      const words = suggestedVocabulary(prompt);
      byId("tutor-vocabulary").hidden = !words.length;
      showVocabularyNotes(byId("tutor-words"), words);
    }
    refreshVocabulary();
    window.addEventListener("learning-plan", refreshVocabulary);
    byId("tutor-title").textContent = attempt ? "Sửa bài đã lưu" : "Gợi ý làm bài";
    analyze.textContent = attempt ? "Gửi bài để nhận góp ý" : "Nhận gợi ý cho đề này";
    if (attempt) {
      byId("original-box").hidden = false;
      byId("feedback").textContent = attempt.feedback || "";
      if (attempt.mode === "speaking") {
        const player = element("audio");
        player.controls = true;
        player.src = URL.createObjectURL(attempt.audio);
        byId("original").append(player);
        transcript.value = attempt.transcript || "";
        transcript.placeholder = "Nhập bản chép lời hoặc để máy chủ chép bản ghi khi gửi.";
        byId("original").append(element("p","Bản chép lời có thể chỉnh sửa trước khi gửi lại."), transcript);
        if (engine === "server") byId("original").append(transcribeButton);
        byId("original-box").open = true;
        analyze.textContent = engine === "server" ? "Gửi bản chép lời hoặc bản ghi để nhận góp ý" : "Góp ý trên bản chép lời";
      } else byId("original").textContent = attempt.text;
    }
  }
  const historyKey = "chat." + (id || hint || "general");
  let history = read(historyKey, []);
  function renderChat() {
    byId("chat-log").replaceChildren(...history.map(turn => {
      const item = element("div");
      item.className = "turn";
      item.dataset.role = turn.role;
      item.append(element("strong", turn.role === "user" ? "Bạn" : "Gia sư"), element("p", turn.content));
      return item;
    }));
  }
  function lock(busy) {
    analyze.disabled = chatButton.disabled = byId("question").disabled = busy || engine === "none";
    transcript.disabled = busy;
    transcribeButton.disabled = busy || Boolean(transcript.value.trim());
  }
  async function run(job) {
    lock(true);
    message.textContent = "Gia sư đang xử lý…";
    try { await job(); message.textContent = ""; }
    catch (error) { message.textContent = error.message || "Kết nối bị gián đoạn. Hãy thử lại."; }
    finally { lock(false); }
  }
  async function transcribeRecording() {
    const text = await ask(engine, "transcribe", attempt.audio);
    transcript.value = text;
    attempt.transcript = text;
    await saveAttempt(attempt);
    return text;
  }
  transcript.oninput = () => { transcribeButton.disabled = Boolean(transcript.value.trim()); };
  transcribeButton.onclick = () => run(transcribeRecording);
  analyze.onclick = () => run(async () => {
    let answer = attempt?.text;
    if (attempt?.mode === "speaking") {
      answer = transcript.value.trim();
      if (!answer) {
        if (engine !== "server") throw new Error("Nhập bản chép lời tiếng Anh để gia sư trên thiết bị sửa bài.");
        answer = await transcribeRecording();
      }
    }
    const feedback = await ask(engine, attempt ? "review" : "hint", { task, answer });
    byId("feedback").textContent = feedback;
    if (attempt) {
      attempt.feedback = feedback;
      if (attempt.mode === "speaking") attempt.transcript = answer;
      await saveAttempt(attempt);
    }
  });
  byId("chat-form").onsubmit = event => {
    event.preventDefault();
    const input = byId("question").value.trim();
    if (!input || chatButton.disabled) return;
    run(async () => {
      const turn = { role: "user", content: input };
      const messages = [...history.slice(-8), turn];
      const feedback = byId("feedback").textContent;
      if (task) messages.unshift({ role: "user", content: ("Current task: " + task + "\nLearner answer: " + (attempt?.text || transcript.value || "") + "\nTutor notes: " + feedback).slice(0,2000) });
      const reply = await ask(engine, "chat", { messages });
      history = [...history, turn, { role: "assistant", content: reply }].slice(-20);
      save(historyKey, history);
      renderChat();
      byId("question").value = "";
      byId("question").disabled = false;
      byId("question").focus();
    });
  };
  renderChat();
  lock(false);
}
