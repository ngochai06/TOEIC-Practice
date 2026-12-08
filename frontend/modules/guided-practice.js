import { dailySession, guidedLessons, guidedVocabulary, speakingGuides } from "../data/guided-lessons.js";
import { prompts } from "../prompts.js";
import { byId, element } from "./common.js";
import { canSpeak, speakEnglish } from "./speech.js";
import { showVocabularyNotes } from "./vocabulary-notes.js";
import { suggestedVocabulary } from "./daily-vocabulary.js";

const promptById = new Map(Object.values(prompts).flat().map(prompt => [prompt.id, prompt]));
const speakingRubric = "https://www.jp.ets.org/pdfs/toeic/toeic-speaking-writing-examinee-handbook.pdf#page=38";
const themedEmails = prompts.writing.filter(prompt => prompt.themeId && prompt.kind === "email" && prompt.sample);

const emailSteps = [
  ["2 phút · Đọc đề và gạch yêu cầu", "Xác định người nhận và mối quan hệ với bạn. Tách từng động từ yêu cầu như explain, propose hoặc ask rồi ghi một ý cụ thể cho mỗi yêu cầu."],
  ["6 phút · Viết theo thứ tự người nhận cần", "Mở đầu bằng mục đích hoặc phản hồi trực tiếp. Tiếp theo nêu lý do và giải pháp, rồi kết bằng câu hỏi hoặc hành động cần xác nhận. Dùng hai đoạn ngắn nếu email có nhiều ý."],
  ["2 phút · Soát lại theo đề", "Đối chiếu từng yêu cầu. Kiểm tra tên, thứ và giờ, trật tự từ trong câu hỏi gián tiếp, lời chào và cách kết thư. Thay cụm chung chung bằng chi tiết người nhận có thể dùng."]
];

function block(heading) {
  const region = element("section");
  region.className = "guide-block";
  region.append(element("h3", heading));
  return region;
}

function textBlock(text, className, lang) {
  const line = element("p", text);
  if (className) line.className = className;
  if (lang) line.lang = lang;
  return line;
}

function stepsBlock(title, steps) {
  const region = block(title);
  const list = element("ol");
  list.className = "guide-steps";
  for (const [label, guidance] of steps) {
    const step = element("li");
    step.append(element("strong", label), textBlock(guidance));
    list.append(step);
  }
  region.append(list);
  return region;
}

function usageBlock(prompt, entries) {
  const region = block("Dùng cụm từ trong bài");
  const notes = element("div");
  const words = suggestedVocabulary(prompt, guidedVocabulary(entries));
  region.hidden = !words.length;
  showVocabularyNotes(notes, words);
  region.append(notes);
  return region;
}

function modelBlock(title, sample, commentary, listening = false) {
  const region = block(title);
  region.append(textBlock(sample, "guide-model", "en"), textBlock(commentary));
  if (listening && canSpeak()) {
    const play = element("button", "Nghe bài mẫu");
    play.className = "button subtle";
    play.type = "button";
    const status = textBlock("", "practice-note");
    status.setAttribute("role", "status");
    play.onclick = () => speakEnglish(sample, .9, status);
    region.append(play, status);
  }
  return region;
}

function correctionBlock([before, after, reason]) {
  const region = block("Sửa một lỗi thường gặp");
  const examples = element("dl");
  examples.className = "guide-correction";
  const original = element("dd", before);
  const improved = element("dd", after);
  original.lang = improved.lang = "en";
  examples.append(element("dt", "Câu cần sửa"), original, element("dt", "Cách diễn đạt tốt hơn"), improved);
  region.append(examples, textBlock(reason));
  return region;
}

function practiceBlock(checks, href, action) {
  const region = block("Tự kiểm tra và làm đề");
  const fieldset = element("fieldset");
  fieldset.className = "guide-checklist";
  fieldset.append(element("legend", "Đánh dấu từng mục sau khi tự làm thử"));
  const status = textBlock(`0 / ${checks.length} mục đã kiểm tra`, "practice-count");
  status.setAttribute("role", "status");
  for (const check of checks) {
    const label = element("label");
    const checkbox = element("input");
    checkbox.type = "checkbox";
    label.append(checkbox, element("span", check));
    fieldset.append(label);
  }
  fieldset.onchange = () => {
    status.textContent = `${fieldset.querySelectorAll("input:checked").length} / ${checks.length} mục đã kiểm tra`;
  };
  const link = element("a", action);
  link.href = href;
  link.className = "button primary";
  region.append(fieldset, status, link);
  return region;
}

export function initGuidedPractice() {
  const emailSelect = byId("guide-email-topic");
  const speakingSelect = byId("guide-speaking-type");
  const emailTopics = document.createElement("optgroup");
  emailTopics.label = "Đề theo chủ đề";
  emailTopics.append(...themedEmails.map(prompt => new Option(prompt.title, prompt.id)));
  emailSelect.replaceChildren(...guidedLessons.map(lesson => new Option(lesson.label, lesson.id)), emailTopics);
  speakingSelect.replaceChildren(...Object.entries(speakingGuides).map(([id, guide]) => new Option(guide.label, id)));

  function renderEmail() {
    const lesson = guidedLessons.find(candidate => candidate.id === emailSelect.value);
    const prompt = promptById.get(lesson?.email.promptId ?? emailSelect.value);
    const material = lesson?.email ?? {
      requirements: ["Tách từng yêu cầu trong câu hướng dẫn và chọn chi tiết để trả lời từng ý.", "Giữ đúng tên người nhận, mốc thời gian và thông tin của đề."],
      vocabulary: (prompt.terms ?? []).map(term => [term]),
      sample: prompt.sample,
      annotation: "Đối chiếu từng câu trong email mẫu với yêu cầu tiếng Anh ở đề. Tìm đâu là mục đích, đâu là thông tin cụ thể và người nhận cần làm gì tiếp theo.",
      correction: ["Could you tell me when will the package arrive?", "Could you tell me when the package will arrive?", "Dùng trật tự chủ ngữ rồi đến động từ sau when trong câu hỏi gián tiếp."]
    };
    const scenario = block("Đọc email và xác định yêu cầu");
    const mail = element("div");
    mail.className = "mail guide-stimulus";
    mail.lang = "en";
    mail.append(element("strong", prompt.subject), textBlock(`From: ${prompt.sender}`), textBlock(prompt.message), textBlock(prompt.instruction));
    const requirements = element("ol");
    requirements.append(...material.requirements.map(requirement => element("li", requirement)));
    scenario.append(mail, requirements);
    byId("guide-email-content").replaceChildren(
      scenario,
      stepsBlock("Gợi ý chia 10 phút", emailSteps),
      usageBlock(prompt, material.vocabulary),
      modelBlock("Email mẫu", material.sample, material.annotation),
      correctionBlock(material.correction),
      practiceBlock([
        ...material.requirements,
        "Các ý đi theo thứ tự dễ đọc, giọng điệu phù hợp với người nhận.",
        "Tôi đã soát tên, ngày, giờ và câu hỏi gián tiếp."
      ], `./?prompt=${prompt.id}`, "Làm đề email 10 phút")
    );
  }

  function renderSpeaking() {
    window.speechSynthesis?.cancel();
    const { lesson } = dailySession();
    const type = speakingSelect.value;
    const format = speakingGuides[type];
    const material = lesson.speaking.type === type ? { ...format, ...lesson.speaking } : format;
    const prompt = promptById.get(material.promptId);
    const scenario = block("Đề luyện và thời lượng");
    const timing = textBlock(format.time, "practice-count");
    const criterion = textBlock(`${format.goal} `);
    const source = element("a", "Tiêu chí chấm của ETS");
    Object.assign(source, { href: speakingRubric, target: "_blank", rel: "noopener" });
    criterion.append(source);
    scenario.append(timing, criterion);
    const stimulus = element("div");
    stimulus.className = "flash guide-stimulus";
    const task = material.miniTask;
    stimulus.append(textBlock(prompt?.instruction ?? task.instruction, "", "en"));
    if (task?.photo) {
      const photo = element("img");
      Object.assign(photo, task.photo, { className: "mini-photo", width: 960, height: 640 });
      stimulus.append(photo);
    }
    const question = [prompt?.question ?? task?.text, task?.question].filter(Boolean).join("\n\n");
    if (question) stimulus.append(textBlock(question, "guide-copy", "en"));
    scenario.append(stimulus);
    const sample = material.sample ?? (type === "aloud" ? prompt.question : prompt?.sample ?? task.sample);
    byId("guide-speaking-content").replaceChildren(
      scenario,
      stepsBlock("Cách chuẩn bị và trả lời", format.steps),
      usageBlock(prompt ?? task, material.vocabulary),
      modelBlock(type === "aloud" ? "Bài đọc mẫu" : "Câu trả lời mẫu", sample, material.annotation, true),
      correctionBlock(format.correction),
      practiceBlock(format.checks, prompt ? `./?prompt=${prompt.id}` : "#mini/speaking", prompt ? "Mở đề Speaking có bấm giờ" : "Mở đề mini Speaking A")
    );
  }

  emailSelect.onchange = renderEmail;
  speakingSelect.onchange = renderSpeaking;

  return {
    openEmail(requestedPrompt) {
      const lesson = guidedLessons.find(candidate => candidate.email.promptId === requestedPrompt);
      emailSelect.value = lesson?.id ?? (themedEmails.some(prompt => prompt.id === requestedPrompt) ? requestedPrompt : dailySession().lesson.id);
      renderEmail();
    },
    openSpeaking(type) {
      speakingSelect.value = Object.hasOwn(speakingGuides, type) ? type : dailySession().lesson.speaking.type;
      renderSpeaking();
    }
  };
}
