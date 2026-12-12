const photo = {
  src: "./assets/office-supply-room.jpg",
  alt: "Phòng vật tư với hai người đứng bên quầy. Một người mở thùng giấy, người còn lại cầm bảng kẹp. Các thùng giấy được xếp trên kệ phía sau."
};

export const describePicture = {
  title: "Mô tả ảnh",
  instruction: "Describe the picture in as much detail as you can.",
  photo,
  prepare: 45, respond: 30,
  sample: "The picture shows two coworkers standing at a counter in a supply room. The man on the left is opening a cardboard box. The woman beside him is looking down at a clipboard. Behind them, several boxes are stacked on metal shelves.",
  checks: ["Mở đầu bằng bối cảnh chung rồi nói đến từng người.", "Dùng thì hiện tại tiếp diễn cho hành động và từ chỉ vị trí cho đồ vật."]
};

export const answerFromSchedule = {
  title: "Trả lời theo thông tin cho sẵn",
  instruction: "Use the schedule to answer the attendee's question.",
  text: "Friday Workshop Schedule\n9:00 a.m. — Welcome, Main Hall\n10:00 a.m. — Spreadsheet Basics, Room 204\n11:30 a.m. — Customer Service, Room 106\n1:00 p.m. — Networking Lunch, Main Hall",
  question: "I can arrive at 10:30 a.m. Which workshop can I still attend before lunch, and where will it be held?",
  prepare: 45, respond: 30,
  sample: "You can still attend the Customer Service workshop. It starts at eleven thirty in Room 106. The Spreadsheet Basics session starts at ten, so it will already be underway when you arrive.",
  checks: ["Chọn đúng buổi còn kịp tham dự trước bữa trưa.", "Nêu tên buổi, giờ bắt đầu và số phòng chính xác."]
};

export const writePictureSentence = {
  title: "Viết câu theo ảnh",
  instruction: "Write one sentence about the picture using both of the words below. You may change their forms.",
  text: "open / while",
  photo,
  respond: 60,
  sample: "A man is opening a box while his coworker checks a clipboard.",
  checks: ["Viết một câu hoàn chỉnh, đúng với nội dung ảnh.", "Dùng cả hai từ gợi ý. Có thể đổi open thành opening."]
};
