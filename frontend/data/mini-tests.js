import { fullTests } from "./full-tests.js";
import { prompts } from "../prompts.js";
import { themedPromptId } from "./themed-prompts.js";

const photo = {
  src: "./assets/office-supply-room.jpg",
  alt: "Phòng vật tư với hai người đứng bên quầy. Một người mở thùng giấy, người còn lại cầm bảng kẹp. Các thùng giấy được xếp trên kệ phía sau."
};
const reading = "Thank you for visiting the Westbrook Business Center. The main entrance will be closed on Friday for scheduled maintenance. Please use the entrance next to the parking lot. If you need assistance, contact the reception desk before five o'clock.";
const opinion = prompts.speaking[0];
const email = prompts.writing[2];
const readShuttle = prompts.speaking.find(prompt => prompt.id === "s19");
const shortNotice = prompts.speaking.find(prompt => prompt.id === "s15");
const damagedDelivery = prompts.writing.find(prompt => prompt.id === "w5");
const invoiceError = prompts.writing.find(prompt => prompt.id === "w7");

function themedMini(id, mode, label, themes) {
  const speaking = mode === "speaking";
  const kind = speaking ? "quick" : "email";
  return {
    id, mode, label,
    questions: themes.map(theme => {
      const prompt = prompts[mode].find(item => item.id === themedPromptId(mode, theme, kind));
      return {
        title: prompt.title, instruction: prompt.instruction,
        text: speaking ? prompt.question : `From: ${prompt.sender}\nSubject: ${prompt.subject}\n\n${prompt.message}`,
        ...(speaking ? { prepare: 3 } : {}), respond: speaking ? 30 : 300, sample: prompt.sample,
        checks: speaking
          ? ["Trả lời thẳng bằng một câu đầy đủ.", "Thêm chi tiết có ích cho tình huống và nói rõ từ khóa."]
          : ["Đánh dấu từng yêu cầu bằng một chi tiết cụ thể trong thư.", "Soát cách xưng hô, ngày giờ, số lượng và yêu cầu gửi người nhận."]
      };
    })
  };
}

export const miniTests = [
  {
    id: "speaking",
    mode: "speaking",
    label: "Speaking A · 5 câu hỗn hợp",
    questions: [
      {
        title: "Đọc thành tiếng",
        kind: "aloud",
        instruction: "Read the announcement aloud.",
        text: reading,
        prepare: 45, respond: 45,
        sample: reading,
        checks: ["Ngắt nhẹ sau dấu chấm và sau mệnh đề bắt đầu bằng “If”.", "Nhấn các thông tin chính như Friday, parking lot và five o'clock."]
      },
      {
        title: "Mô tả ảnh",
        instruction: "Describe the picture in as much detail as you can.",
        photo,
        prepare: 45, respond: 30,
        sample: "The picture shows two coworkers standing at a counter in a supply room. The man on the left is opening a cardboard box. The woman beside him is looking down at a clipboard. Behind them, several boxes are stacked on metal shelves.",
        checks: ["Mở đầu bằng bối cảnh chung rồi nói đến từng người.", "Dùng thì hiện tại tiếp diễn cho hành động và từ chỉ vị trí cho đồ vật."]
      },
      {
        title: "Trả lời câu hỏi",
        instruction: "Answer the question and give a reason for your choice.",
        text: "Which would you prefer for a team lunch: eating at a restaurant or ordering food to the office? Why?",
        prepare: 3, respond: 30,
        sample: "I'd prefer ordering food to the office because it saves time. On busy days, we can eat together in the break room without walking to a restaurant or waiting for a table. I'd ask everyone for their dietary preferences before placing the order.",
        checks: ["Nêu lựa chọn ngay trong câu đầu.", "Dùng một lý do và một chi tiết cụ thể để giải thích."]
      },
      {
        title: "Trả lời theo thông tin cho sẵn",
        instruction: "Use the schedule to answer the attendee's question.",
        text: "Friday Workshop Schedule\n9:00 a.m. — Welcome, Main Hall\n10:00 a.m. — Spreadsheet Basics, Room 204\n11:30 a.m. — Customer Service, Room 106\n1:00 p.m. — Networking Lunch, Main Hall",
        question: "I can arrive at 10:30 a.m. Which workshop can I still attend before lunch, and where will it be held?",
        prepare: 45, respond: 30,
        sample: "You can still attend the Customer Service workshop. It starts at eleven thirty in Room 106. The Spreadsheet Basics session starts at ten, so it will already be underway when you arrive.",
        checks: ["Chọn đúng buổi còn kịp tham dự trước bữa trưa.", "Nêu tên buổi, giờ bắt đầu và số phòng chính xác."]
      },
      {
        title: "Nêu ý kiến",
        instruction: opinion.instruction,
        text: opinion.question,
        prepare: 45, respond: 60,
        sample: "Yes, I think employees should be allowed to work from home two days a week. First, it gives them quiet time for tasks that require concentration. For example, an employee could use a remote day to finish a monthly report without interruptions. Second, saving time on commuting can make it easier to balance work and daily responsibilities. At my last job, people still came in on the same three days, so we could schedule training and group meetings for those days. With a shared office schedule, I think this arrangement can benefit both employees and their teams.",
        checks: ["Nêu rõ lập trường và ít nhất một lý do.", "Dùng ví dụ cụ thể để giải thích lý do rồi kết lại bằng ý chính."]
      }
    ]
  },
  {
    id: "writing",
    mode: "writing",
    label: "Writing A · 3 câu hỗn hợp",
    questions: [
      {
        title: "Viết câu theo ảnh",
        instruction: "Write one sentence about the picture using both of the words below. You may change their forms.",
        text: "open / while",
        photo,
        respond: 60,
        sample: "A man is opening a box while his coworker checks a clipboard.",
        checks: ["Viết một câu hoàn chỉnh, đúng với nội dung ảnh.", "Dùng cả hai từ gợi ý. Có thể đổi open thành opening."]
      },
      {
        title: "Phản hồi email",
        instruction: email.instruction,
        text: `From: ${email.sender}\nSubject: ${email.subject}\n\n${email.message}`,
        respond: 240,
        sample: "Dear Ms. Patel,\n\nThank you for checking with us. Our office will be closed on Thursday morning for staff training, so no one will be available to receive the equipment. Could you deliver it on Friday between 2 and 4 p.m. instead? I will be at reception during that time.\n\nPlease let me know if that window works for your team.\n\nBest regards,\nAlex Nguyen",
        checks: ["Giải thích vì sao không thể nhận hàng sáng thứ Năm.", "Đề xuất giờ nhận mới và đề nghị xác nhận bằng lời lẽ lịch sự."]
      },
      {
        title: "Viết bài nêu ý kiến",
        instruction: "State your opinion and support it with reasons and specific examples.",
        text: "Should companies give employees time during the workweek to learn new skills?",
        respond: 420,
        sample: "Companies should set aside time during the workweek for employees to learn new skills. Regular training can improve how people work and help a department respond to changes.\n\nFirst, training is more useful when employees can apply it immediately. For example, an accounting team could spend an hour learning how to automate part of a monthly spreadsheet. The following week, team members could use the new method on a real report, compare their results, and fix any errors together.\n\nSecond, dedicated time makes training more accessible. If learning always happens outside work hours, staff with evening commitments may miss out. A shared weekly training block gives the whole team the chance to develop the same skills. The company can keep the block short and reschedule it during unusually busy weeks.\n\nFor these reasons, I think work time for training is a worthwhile investment when the topics are connected to the team's day-to-day tasks.",
        checks: ["Nêu lập trường rõ ở mở bài và tổ chức mỗi lý do thành một đoạn.", "Giải thích lý do bằng ví dụ cụ thể rồi kết luận bám sát câu hỏi."]
      }
    ]
  },
  {
    id: "speaking-b",
    mode: "speaking",
    label: "Speaking B · 3 câu giao tiếp công việc",
    questions: [
      {
        title: "Đọc thông báo xe đưa đón",
        kind: "aloud",
        instruction: readShuttle.instruction,
        text: readShuttle.question,
        prepare: 45, respond: 45,
        sample: readShuttle.question,
        checks: readShuttle.outline
      },
      {
        title: "Đổi lịch cuộc hẹn",
        instruction: shortNotice.instruction,
        text: shortNotice.question,
        prepare: 3, respond: 30,
        sample: shortNotice.sample,
        checks: ["Báo ngắn gọn vì sao bạn chưa gặp được.", "Đề xuất giờ cụ thể và cách xử lý nếu việc gấp."]
      },
      {
        title: "Nêu ý kiến về họp ngắn hằng ngày",
        instruction: "State your opinion and support it with reasons and an example.",
        text: "Should a small project team have a short meeting every morning?",
        prepare: 45, respond: 60,
        sample: "I think a short daily meeting helps when a project is moving quickly. Everyone can say what they finished yesterday and ask for help before a small problem becomes a delay. For instance, if someone needs a file to finish a report, the rest of the team can identify the right person immediately. On the other hand, a daily meeting can waste time when there are no new decisions. I would keep it to ten minutes and cancel it on days when a short written update is enough.",
        checks: ["Nêu quan điểm rõ ràng và một tình huống cụ thể.", "Giải thích cách tổ chức để cuộc họp ngắn và có ích."]
      }
    ]
  },
  {
    id: "writing-b",
    mode: "writing",
    label: "Writing B · 2 email xử lý yêu cầu",
    questions: [
      {
        title: "Phản hồi khi hàng bị hỏng",
        instruction: damagedDelivery.instruction,
        text: `From: ${damagedDelivery.sender}\nSubject: ${damagedDelivery.subject}\n\n${damagedDelivery.message}`,
        respond: 300,
        sample: damagedDelivery.sample,
        checks: ["Thừa nhận vấn đề của đơn 742.", "Đề xuất giải pháp trước thứ Tư và yêu cầu thông tin cần thiết để thực hiện."]
      },
      {
        title: "Yêu cầu sửa hóa đơn",
        instruction: invoiceError.instruction,
        text: `From: ${invoiceError.sender}\nSubject: ${invoiceError.subject}\n\n${invoiceError.message}`,
        respond: 300,
        sample: invoiceError.sample,
        checks: ["Nêu rõ khoản bị tính sai và cung cấp chi tiết đối chiếu.", "Yêu cầu gửi lại hóa đơn với giọng lịch sự và thời điểm phù hợp."]
      }
    ]
  },
  themedMini("speaking-c", "speaking", "Speaking C · Lịch hẹn, cuộc họp và dự án", ["schedules", "meetings", "projects"]),
  themedMini("speaking-d", "speaking", "Speaking D · Tuyển dụng, đào tạo và công tác", ["recruitment", "training", "business-travel"]),
  themedMini("writing-c", "writing", "Writing C · Đặt hàng, giao nhận và hóa đơn", ["orders", "shipping", "billing"]),
  themedMini("writing-d", "writing", "Writing D · Hỗ trợ, sự kiện và dịch vụ ăn uống", ["technology", "events", "catering"])
];

miniTests.push(...fullTests(miniTests));
