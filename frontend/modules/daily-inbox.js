import { guidedLessons } from "../data/guided-lessons.js";
import { inboxRequirements } from "../data/inbox-requirements.js";
import { prompts } from "../prompts.js";
import { ask } from "./coach.js";
import { byId, element } from "./common.js";
import { recallPool, recordRecall } from "./daily-recall.js";
import { englishWords } from "./english-answer.js";

export function inboxVocabulary(words, prompt) {
  const preferred = new Set(prompt.terms);
  const message = ` ${englishWords([prompt.subject, prompt.message, prompt.sample].join(" ")).join(" ")} `;
  const relevant = word => preferred.has(word.term) ? 2 : Number(message.includes(` ${englishWords(word.term).join(" ")} `));
  return [...recallPool(words)].sort((a, b) => relevant(b) - relevant(a)).slice(0, 4);
}

export function inboxDraft(requirements, replies) {
  const items = requirements.map((requirement, index) => {
    const reply = (replies[index] ?? "").trim();
    return { requirement, reply, filled: englishWords(reply).some(word => /[a-z]/.test(word)) };
  });
  const body = items.filter(item => item.filled).map(item => item.reply);
  return { items, response: body.length ? ["Hello,", body.join("\n\n"), "Best regards,"].join("\n\n") : "" };
}

export function initDailyInbox(engine, onSaved) {
  const form = byId("daily-inbox-form");
  const fields = byId("daily-inbox-fields");
  const feedback = byId("daily-inbox-feedback");
  const checklist = byId("daily-inbox-checklist");
  const preview = byId("daily-inbox-preview");
  const model = byId("daily-inbox-model");
  const sample = byId("daily-inbox-sample");
  const coach = byId("daily-inbox-coach");
  const status = byId("daily-inbox-status");
  const review = byId("daily-inbox-review");
  let current;
  let provider;
  let request;
  engine.then(value => { provider = value; coach.hidden = !current || provider !== "server"; });

  function stop() {
    request?.abort();
    request = undefined;
    current = undefined;
  }

  function open(daily) {
    stop();
    const email = daily.email;
    const sampleReply = email.sample || guidedLessons.find(lesson => lesson.email.promptId === email.id)?.email.sample;
    const requirements = inboxRequirements(email);
    const vocabulary = byId("daily-inbox-words");
    byId("daily-inbox-vocabulary").open = false;
    byId("daily-inbox-subject").textContent = email.subject;
    byId("daily-inbox-sender").textContent = email.sender;
    byId("daily-inbox-message").textContent = email.message;
    status.textContent = review.textContent = "";
    coach.disabled = false;
    coach.hidden = provider !== "server";
    feedback.hidden = true;
    sample.hidden = !sampleReply;
    sample.open = false;
    model.textContent = sampleReply ?? "";
    const state = current = { email, daily, requirements };
    fields.replaceChildren(...requirements.map(requirement => {
      const label = element("label", requirement);
      const reply = element("textarea");
      Object.assign(reply, { lang: "en", rows: 2, maxLength: 750, placeholder: "Viết câu trả lời bằng tiếng Anh…" });
      label.append(reply);
      return label;
    }));
    vocabulary.replaceChildren(...inboxVocabulary(daily.words, email).map(word => {
      const item = element("li");
      const term = element("strong", word.term);
      term.lang = "en";
      const text = element("div");
      text.append(term, element("span", ` /${word.ipa}/ · ${word.meaning}`));
      const flag = element("button", "Ôn ngày mai", "button subtle");
      flag.type = "button";
      flag.setAttribute("aria-label", `Ôn ${word.term} ngày mai`);
      flag.onclick = async () => {
        flag.disabled = true;
        try {
          await recordRecall(daily, word, "missed");
          if (current !== state) return;
          flag.textContent = "Đã lên lịch";
          status.textContent = `Đã lưu “${word.term}” để ôn ngày mai.`;
          onSaved();
        } catch (error) {
          if (current !== state) return;
          status.textContent = error.message;
          flag.disabled = false;
        }
      };
      item.append(text, flag);
      return item;
    }));
  }

  function checkDraft() {
    if (!current) return "";
    const draft = inboxDraft(current.requirements, [...fields.querySelectorAll("textarea")].map(field => field.value));
    const completed = draft.items.filter(item => item.filled).length;
    status.textContent = `Đã viết ${completed}/${draft.items.length} mục. Đối chiếu nội dung với bài mẫu.`;
    preview.textContent = draft.response || "Bạn chưa viết câu trả lời.";
    checklist.replaceChildren(...draft.items.map(item => {
      const row = element("li", `${item.filled ? "Đã viết" : "Còn trống"} · ${item.requirement}`);
      row.dataset.complete = item.filled;
      return row;
    }));
    feedback.hidden = false;
    return draft.response;
  }

  form.onsubmit = event => {
    event.preventDefault();
    request?.abort();
    request = undefined;
    coach.disabled = false;
    review.textContent = "";
    checkDraft();
  };

  coach.onclick = async () => {
    const answer = checkDraft();
    if (!answer || !current || request) return;
    const { email, requirements } = current;
    const task = [email.subject, email.sender, email.message, email.instruction, ...requirements].join("\n");
    const controller = request = new AbortController();
    coach.disabled = true;
    review.textContent = "Đang nhận xét email…";
    try {
      const reply = await ask("server", "review", { task, answer }, { signal: controller.signal });
      if (request === controller) review.textContent = reply;
    } catch (error) {
      if (request === controller) review.textContent = error.message;
    } finally {
      if (request === controller) {
        request = undefined;
        coach.disabled = false;
      }
    }
  };
  return { open, stop };
}

export function dailyEmail(daily) {
  const id = daily.personal ? daily.email?.id : daily.lesson.email.promptId;
  return daily.email?.subject ? daily.email : prompts.writing.find(prompt => prompt.id === id);
}
