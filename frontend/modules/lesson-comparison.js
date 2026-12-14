import { readAttempts, saveAttempt } from "../storage.js";
import { element } from "./common.js";
import { attachReview } from "./inline-coach.js";
import { lessonState } from "./sentence-progress.js";
import { englishWords } from "./english-answer.js";

export function showComparison(lesson, work) {
  const { attemptId } = lessonState(lesson);
  let disposed, audioUrl, coach;
  const mine = element("div", undefined, "submitted-answer");
  const feedback = element("div");
  const match = element("p", "", "practice-note");
  const sample = element("details", undefined, "course-sample");
  const answer = element("p", lesson.prompt.sample);
  answer.lang = "en";
  sample.append(element("summary", "Xem bài mẫu của Groq"), answer);
  const actions = element("div", undefined, "type-bottom");
  const again = element("a", "Tự làm lại", "button subtle");
  again.href = "#typing/" + lesson.id + "/" + lesson.mode;
  const more = element("a", "Chọn đề khác", "button primary");
  more.href = "#typing";
  actions.append(again, more);
  work.replaceChildren(element("h2", "Bài đã nộp"), mine, match, sample, feedback, actions);

  function vocabulary(text) {
    if (!text) return;
    const words = new Set(englishWords(text));
    const used = lesson.items.filter((item, i) => i % 3 === 0 && words.has(englishWords(item.en)[0]));
    match.textContent = "Bạn đã dùng " + used.length + "/" + lesson.phrases.length + " từ trọng tâm" +
      (used.length ? " · " + used.map(item => item.en).join(", ") : "") + ". Bạn có thể dùng cách diễn đạt tương đương.";
  }

  async function load() {
    const attempt = (await readAttempts()).find(a => a.id === attemptId);
    if (disposed) return;
    if (!attempt) {
      mine.textContent = "Không tìm thấy bài làm trên thiết bị này.";
      return;
    }
    if (attempt.audio?.size) {
      const player = element("audio");
      player.controls = true;
      player.src = audioUrl = URL.createObjectURL(attempt.audio);
      mine.append(player);
    }
    const text = element("p", attempt.text || attempt.transcript || "");
    text.lang = "en";
    mine.append(text);
    vocabulary(text.textContent);
    coach = attachReview(feedback, {
      mode: lesson.mode, prompt: attempt.prompt, initial: attempt, allowRetry: false, trainingAssessment: true,
      writing: () => attempt.text, audio: () => attempt.audio,
      async onReviewed(result) {
        if (result.transcript) {
          text.textContent = result.transcript;
          vocabulary(result.transcript);
        }
        await saveAttempt({ ...attempt, ...result });
      }
    });
    feedback.querySelector("button").textContent = "Nhờ Groq nhận xét";
  }
  load().catch(() => { if (!disposed) mine.textContent = "Không mở được lịch sử. Hãy tải lại trang."; });
  return { dispose() {
    disposed = true;
    coach?.dispose();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  } };
}
