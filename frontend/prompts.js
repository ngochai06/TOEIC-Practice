import { extraSpeaking, extraWriting } from "./data/extra-prompts.js";
import { themedSpeaking, themedWriting } from "./data/themed-prompts.js";
import { answerFromSchedule, describePicture, writePictureSentence } from "./data/picture-and-schedule.js";

export const practiceFormats = {
  speaking: {
    opinion: { label: "Nêu ý kiến", prepare: 45, respond: 60 },
    quick: { label: "Trả lời câu hỏi", prepare: 3, respond: 30 },
    aloud: { label: "Đọc thành tiếng", prepare: 45, respond: 45 },
    picture: { label: "Mô tả ảnh", prepare: 45, respond: 30 },
    information: { label: "Trả lời theo thông tin cho sẵn", prepare: 48, respond: 30 }
  },
  writing: {
    email: { label: "Phản hồi email", respond: 600 },
    essay: { label: "Viết bài luận", respond: 1800 },
    picture: { label: "Viết câu theo ảnh", respond: 96 }
  }
};

export function promptKind(mode, prompt) {
  return prompt.kind || (mode === "speaking" ? "opinion" : "email");
}

export const prompts = {
  speaking: [
    {
      id: "s1", title: "Working from home",
      question: "Do you think employees should be allowed to work from home two days a week?",
      instruction: "Give reasons and specific examples to support your opinion."
    },
    {
      id: "s2", title: "Learning at work",
      question: "Which is better for a new employee: learning from a colleague or taking an online course?",
      instruction: "Choose one option and explain your opinion with specific examples."
    },
    {
      id: "s3", title: "Public transportation",
      question: "Should companies help employees pay for public transportation?",
      instruction: "Give reasons and specific examples to support your opinion."
    },
    {
      id: "s4", title: "Group assignments",
      question: "Do you prefer working on group assignments in person or online?",
      instruction: "Explain your choice using reasons and examples."
    },
    ...extraSpeaking,
    ...themedSpeaking,
    { ...describePicture, id: "s-picture-supply", kind: "picture", title: "Office supply room", terms: ["box", "unload the boxes"] },
    { ...answerFromSchedule, id: "s-information-workshop", kind: "information", title: "Friday workshop schedule", terms: ["be held in", "prior registration"] }
  ],
  writing: [
    {
      id: "w1", title: "A training workshop", sender: "Lena Brooks, Training Coordinator",
      subject: "Upcoming spreadsheet workshop",
      message: "We are planning a spreadsheet workshop for new interns. We can offer a weekday morning or a Friday afternoon session. Please let me know which session you prefer and what you would like to learn.",
      instruction: "Respond to Ms. Brooks. State your preferred session, explain one reason for your choice, and ask one question about the workshop."
    },
    {
      id: "w2", title: "A library reservation", sender: "Tom Ellis, Library Services",
      subject: "Group study room request",
      message: "The study room you requested is unavailable on Tuesday. A smaller room is free at the same time, and a larger room is available on Wednesday.",
      instruction: "Reply to Mr. Ellis. Choose one option, give the size of your group, and ask one question about the room."
    },
    {
      id: "w3", title: "An office equipment delivery", sender: "Maya Patel, Office Supplies Team",
      subject: "Delivery schedule",
      message: "We can deliver the equipment you ordered on Thursday morning. Please confirm whether someone will be available to receive the order.",
      instruction: "Reply to Ms. Patel. Explain why Thursday does not work, propose a new time, and ask for confirmation."
    },
    {
      id: "w4", title: "A campus event", sender: "Oliver Chan, Event Coordinator",
      subject: "Volunteers for the campus fair",
      message: "We need volunteers to welcome visitors and answer questions at the campus fair. Please tell us when you can help and whether you have volunteered before.",
      instruction: "Reply to Mr. Chan. Include your availability, describe one relevant experience, and ask one question about the event."
    },
    { ...writePictureSentence, id: "w-picture-supply", kind: "picture", title: "Unpacking office supplies", terms: ["box", "unload the boxes"] },
    ...extraWriting,
    ...themedWriting
  ]
};
