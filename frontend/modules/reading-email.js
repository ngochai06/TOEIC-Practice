import { element } from "./common.js";
import { saveAttempt } from "../storage.js";
import { attachReview } from "./inline-coach.js";
import { removeWritingDraft, writeWritingDraft } from "./writing-drafts.js";

export function composeEmail(root, prompt, recipient, previous, draft, done, isActive, finishLabel) {
  const section = element("section", undefined, "story-panel");
  const label = element("label", "Email của bạn");
  const answer = element("textarea");
  Object.assign(answer, { lang: "en", rows: 7, maxLength: 12000, value: draft?.text ?? previous?.text ?? "" });
  label.append(answer);
  const tutor = element("div", undefined, "story-tutor");
  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  const finish = element("button", finishLabel, "button primary");
  section.append(element("h2", "Viết cho " + recipient), element("p", "Chủ đề · " + prompt.subject),
    element("p", prompt.instruction, "story-task"), label, tutor, finish, status);
  let conflict = false, submitting = false;
  let saved = previous;
  const review = attachReview(tutor, { mode: "writing", prompt, writing: () => answer.value,
    initial: draft ?? previous, onReviewed: async result => {
      if (!draft && saved?.text === answer.value) {
        saved = { ...saved, ...result };
        await saveAttempt(saved);
      } else persist();
    }, onBusy: busy => { finish.disabled = busy || !answer.value.trim(); } });
  function persist() {
    if (conflict) return;
    try {
      if (!answer.value.trim()) {
        removeWritingDraft(draft);
        draft = null;
        status.textContent = "";
        return;
      }
      draft = writeWritingDraft(draft, { promptId: prompt.id, title: prompt.title, text: answer.value,
        remaining: 600, phase: "writing", ...review.snapshot() });
      status.textContent = "Đã lưu nháp.";
    } catch (error) { conflict = true; status.textContent = error.message; }
  }
  answer.oninput = () => {
    review.refresh();
    finish.disabled = !answer.value.trim();
    done.hidden = true;
    persist();
  };
  finish.disabled = !answer.value.trim();
  finish.onclick = async () => {
    if (submitting || !answer.value.trim()) return;
    submitting = true;
    finish.disabled = answer.readOnly = true;
    try {
      const item = { id: conflict ? crypto.randomUUID() : draft?.id ?? (saved?.text === answer.value ? saved.id : crypto.randomUUID()),
        mode: "writing", prompt, text: answer.value, savedAt: Date.now(), ...review.snapshot() };
      await saveAttempt(item);
      if (!conflict) removeWritingDraft(draft);
      if (!isActive()) return;
      saved = item;
      draft = null;
      conflict = false;
      status.textContent = "Đã lưu email vào Bài đã lưu.";
      done.hidden = false;
      done.scrollIntoView({ block: "nearest" });
    } catch { status.textContent = "Chưa lưu được email. Hãy thử lại."; }
    finally { submitting = false; finish.disabled = answer.readOnly = false; }
  };
  root.append(section);
  return review.dispose;
}
