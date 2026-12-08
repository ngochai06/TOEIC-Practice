const situations = {
  schedule: ["Nhân viên giao hàng", "Đề xuất giờ giao mới và xác nhận người nhận.", "We plan to deliver on Thursday morning. Will someone be there to receive the order?", "Where should the driver bring the packages?"],
  customers: ["Khách hàng", "Xác nhận vấn đề và nêu bước xử lý.", "The item I received is damaged. What can you do to help?", "What information do you need from me?"],
  deadlines: ["Quản lý dự án", "Nêu lý do cần gia hạn và đề xuất hạn mới.", "The report is due tomorrow. Will you be able to finish it?", "Which part can you send me today?"],
  workshops: ["Điều phối viên buổi đào tạo", "Xác nhận buổi học và hỏi một thông tin cần chuẩn bị.", "We moved the workshop to next Tuesday. Can you still attend?", "What would you like us to prepare for you?"],
  schedules: ["Nhân viên đặt lịch", "Chọn giờ hẹn mới và xác nhận bước tiếp theo.", "Your appointment is at nine, but we have another opening at three. Which time works for you?", "What phone number should we use if the time changes?"],
  meetings: ["Trưởng nhóm", "Đề xuất chủ đề họp và giải thích ích lợi.", "We have ten minutes left in Friday's meeting. What should we discuss?", "What should we prepare for that discussion?"],
  correspondence: ["Đồng nghiệp", "Nêu rõ tệp còn thiếu và thời điểm bạn cần nhận.", "I just sent you the updated checklist. Did you get everything you need?", "When do you need the revised file?"],
  recruitment: ["Nhân viên tuyển dụng", "Xác nhận lịch và cách tham gia phỏng vấn.", "We can interview you on Wednesday morning or Thursday afternoon. Which time works better?", "Will you come to the office or join by video?"],
  training: ["Điều phối viên đào tạo", "Chọn buổi học và nêu kỹ năng muốn luyện.", "We have a Wednesday session in the office and an online session on Friday. Which would you prefer?", "What skill would you like to practice during the session?"],
  service: ["Khách hàng", "Phản hồi khiếu nại và đề xuất cách khắc phục.", "The coffee maker I bought stopped working. How can you help me?", "What do I need to provide to get this resolved?"],
  orders: ["Nhà cung cấp", "Chọn phương án thay thế và xác nhận số lượng.", "The black folders are out of stock. Would you take blue ones instead?", "How many folders do you need?"],
  shipping: ["Điều phối viên giao hàng", "Mô tả lỗi giao hàng và hướng dẫn giao lại.", "Our driver marked your package as delivered, but you reported a problem. What happened?", "Where should the driver bring the package?"],
  billing: ["Nhân viên thanh toán", "Nêu lỗi hóa đơn và đề nghị gửi bản sửa.", "I understand there is a problem with your invoice. Which detail should we check?", "When do you need the corrected invoice?"],
  "business-travel": ["Nhân viên lễ tân khách sạn", "Đặt xe đón và xác nhận thông tin chuyến đi.", "We can book your airport shuttle. When will you arrive?", "How many people need a seat?"],
  events: ["Ban tổ chức sự kiện", "Chọn phương án tham dự và hỏi thông tin buổi học.", "Friday's workshop is full, but there is a session on Monday. What would you like to do?", "Is there anything you need to know before the session?"],
  facilities: ["Nhân viên quản lý tòa nhà", "Mô tả khó khăn và hỏi về lối đi thay thế.", "The east elevator is out of service. Will that affect your visitor?", "What time is your visitor expected to arrive?"],
  projects: ["Quản lý dự án", "Giải thích tiến độ và cam kết một bước tiếp theo.", "The draft is due Tuesday morning. How is it coming along?", "Can you send any part of the draft before the deadline?"],
  technology: ["Nhân viên hỗ trợ kỹ thuật", "Mô tả lỗi và hỏi cách khắc phục.", "I heard you couldn't upload your report. What happens when you try?", "What error message do you see on your screen?"],
  sales: ["Nhân viên bán hàng", "Yêu cầu báo giá và nêu số lượng.", "We have light wood and black desks. Which model are you interested in?", "How many desks should I include in the quote?"],
  "workplace-policy": ["Trưởng nhóm", "Đề nghị thay đổi lịch làm việc và giải thích lý do.", "I heard you need to change your work location on Wednesday. What would you like to arrange?", "How can the team reach you during the day?"],
  catering: ["Nhân viên cung cấp suất ăn", "Xác nhận số lượng và yêu cầu ăn uống.", "We have your order for fifteen lunches. Would you like to make any changes?", "What time do you need the food to arrive?"]
};

export function dailySituation(daily) {
  const entry = situations[daily.email?.themeId] ?? situations[daily.lesson.id];
  if (entry) {
    const [role, goal, question, followUp] = entry;
    return { role, goal, question, followUp };
  }
  if (daily.email?.message) return {
    role: daily.email.sender.slice(0, 200),
    goal: "Phản hồi đúng tình huống và xác nhận bước tiếp theo.",
    question: `${daily.email.message.length <= 420 ? daily.email.message : daily.email.subject.slice(0, 160)} How would you like to proceed?`,
    followUp: "What is the best next step for us?"
  };
  return null;
}
