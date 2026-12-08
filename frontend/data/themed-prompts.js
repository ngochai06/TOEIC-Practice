// Original TOEIC-style tasks. Each topic has a short answer, an opinion question,
// a workplace email with a sample reply, and an essay with a topic-specific outline.
const scenarios = [
  {
    theme: "schedules", terms: ["time slot", "confirm a date", "schedule change"],
    quick: ["Finding a new appointment time", "You have an appointment at two on Monday, but you will be working then. What would you say to change it?", "I won't be able to come at two on Monday because I'll be working. Is there a time slot on Tuesday morning? I can come any time before eleven."],
    opinion: ["Same time every week", "Should a team hold its weekly meeting at the same time each week?"],
    email: ["A new appointment time", "Avery Holt, Scheduling Desk", "Tuesday appointment", "Your equipment check is scheduled for Tuesday at 9 a.m. An afternoon time slot is also available at 3 p.m.", "Reply to Avery. Say which time you prefer, give a reason, and ask where to go.", "Dear Avery,\n\nCould I take the 3 p.m. slot on Tuesday? I have a team meeting at nine. Please let me know which room I should go to for the equipment check.\n\nBest regards,\nLinh"],
    essay: ["Booking appointments online", "Should a company let customers reschedule their own appointments online?", "Cho ví dụ khách đổi giờ sau khi văn phòng đóng cửa.", "Giải thích cách xác nhận lịch mới và hỗ trợ khách chưa quen dùng trang web."]
  },
  {
    theme: "meetings", terms: ["agenda", "meeting minutes", "take turns"],
    quick: ["A useful meeting habit", "What is one thing you do before a meeting to help it run well?", "I read the agenda before the meeting and write down one or two questions. That helps me follow the discussion and avoids questions the organizer has already answered."],
    opinion: ["Meetings or written updates", "Would you prefer a short weekly meeting or a written weekly update?"],
    email: ["An item for the team meeting", "Brianna Cole, Team Lead", "Friday meeting agenda", "Our Friday meeting will last thirty minutes. Please let me know if you would like to add an item to the agenda.", "Reply to Ms. Cole. Suggest one item, explain why the team needs it, and ask a question about the meeting.", "Dear Ms. Cole,\n\nCould we add a short discussion about sharing the customer inbox? We received several duplicate replies this week, and ten minutes would be enough to agree on who handles each request. Will we be able to show one example on the screen?\n\nBest,\nLinh"],
    essay: ["Making the most of meetings", "Should employers require staff to prepare an agenda for every team meeting?", "Lấy ví dụ về cuộc họp dài có nhiều quyết định.", "So sánh với cuộc trao đổi gấp mà bản chương trình ngắn có thể phù hợp hơn."]
  },
  {
    theme: "correspondence", terms: ["subject line", "attachment", "ask for clarification"],
    quick: ["Checking an unclear message", "A coworker's email does not say when a report is due. What would you do?", "I would reply to ask for the date and time. I would include the name of the report in the subject line so my coworker knows which task I mean."],
    opinion: ["Email advice for new staff", "Should companies give new employees examples of workplace emails?"],
    email: ["A missing attachment", "Jordan Singh, Operations", "Revised checklist", "Please use the new checklist during the stock count on Friday. I have attached the updated file.", "Reply to Mr. Singh. Explain what is missing, ask him to resend it, and confirm when you need it.", "Dear Mr. Singh,\n\nThank you for the update. The checklist was not included in the attachment. Could you resend the revised file by noon on Thursday so I can share it with the staff before the stock count?\n\nBest regards,\nLinh"],
    essay: ["Keeping email records", "Should employees send a short written summary after important phone calls?", "Đưa ví dụ về xác nhận hạn nộp hoặc số tiền sau cuộc gọi.", "Cân nhắc thời gian viết và cách chỉ ghi các quyết định, người phụ trách và mốc giờ."]
  },
  {
    theme: "recruitment", terms: ["interview", "job description", "contact details"],
    quick: ["Preparing for an interview", "What would you do the day before a job interview?", "I would read the job description again and prepare an example from my work experience. I would also check the interview time and confirm how to contact the company."],
    opinion: ["Choosing a reference", "Which is more useful in a job application, a reference from a coworker or a reference from a manager?"],
    email: ["Confirming a job interview", "Emilia Hart, Human Resources", "Interview for the sales assistant position", "We can meet you on Wednesday at ten or Thursday at two. Please tell us which time suits you.", "Reply to Ms. Hart. Choose one time, confirm how you will attend, and ask what to bring.", "Dear Ms. Hart,\n\nThank you for inviting me to interview. Thursday at two works for me, and I can come to your office. Should I bring a copy of my application or any other documents?\n\nKind regards,\nLinh"],
    essay: ["Trial tasks in hiring", "Should companies ask job applicants to complete a short practical task before an interview?", "Nêu cách một bài làm ngắn cho thấy kỹ năng thực tế.", "Cân nhắc thời lượng, tính công bằng và cơ hội tiếp cận công cụ của ứng viên."]
  },
  {
    theme: "training", terms: ["training course", "learning goal", "hands-on training"],
    quick: ["A skill worth learning", "Which skill would you like to learn at work, and how would you use it?", "I would like to learn how to make simple charts. I could use that skill to show changes in weekly sales without making my coworkers read a long table."],
    opinion: ["Practice or watching a demonstration", "Would you prefer to learn a new tool by trying it or by watching someone demonstrate it?"],
    email: ["Joining a training session", "Nora Patel, Training Coordinator", "Spreadsheet training", "The Wednesday session has space for ten people. The Friday session will be online.", "Reply to Ms. Patel. Choose a session, describe what you want to learn, and ask one practical question.", "Dear Ms. Patel,\n\nI would like to attend the Wednesday session. My goal is to learn how to create sales charts for our weekly report. Should I bring a laptop, or will computers be available in the training room?\n\nBest regards,\nLinh"],
    essay: ["Training for different shifts", "Should companies repeat the same in-person training session for employees who work different shifts?", "Mô tả nhân viên ca tối có thể bỏ lỡ buổi sáng.", "Tính đến thời gian của giảng viên và cách kết hợp tài liệu tự học."]
  },
  {
    theme: "service", terms: ["customer support", "replacement item", "at no extra charge"],
    quick: ["Receiving the wrong item", "You received an item you did not order. What would you say to customer support?", "I received the wrong item and would like to exchange it. My order number is 514. Could you tell me whether I need to return this item before you send the right one?"],
    opinion: ["Handling complaints", "Which is more important when handling a complaint, replying quickly or offering a detailed solution?"],
    email: ["A product that stopped working", "Casey Park, Customer", "Coffee maker not working", "The coffee maker I ordered stopped working after two days. I still have the receipt and original box.", "Reply to Casey. Acknowledge the problem, offer a solution, and ask for one detail needed to proceed.", "Dear Casey,\n\nI'm sorry the coffee maker stopped working. We can send a replacement at no extra charge. Could you confirm the order number on your receipt so we can arrange the exchange?\n\nKind regards,\nLinh"],
    essay: ["A single contact for complaints", "Should one employee handle a customer complaint from start to finish?", "Nêu tác động của việc khách phải kể lại vấn đề nhiều lần.", "Cân nhắc ca làm và thời điểm cần chuyển yêu cầu cho bộ phận chuyên môn."]
  },
  {
    theme: "orders", terms: ["order number", "in stock", "order form"],
    quick: ["Choosing a substitute item", "An item you need is out of stock. What would you ask the supplier?", "I would ask whether a similar item is in stock and whether it costs the same. I would also check that it could arrive before our workshop."],
    opinion: ["One supplier or several", "Should a small company use one supplier for office supplies or compare several suppliers every time?"],
    email: ["Changing an office supplies order", "Devin Morales, Supply Desk", "Order 3806", "The black folders are no longer in stock. We can offer blue folders at the same price, or send the black ones in two weeks.", "Reply to Devin. Choose an option, give a reason, and confirm the number of folders needed.", "Dear Devin,\n\nPlease send the blue folders instead. We need them for an event next week, so we cannot wait two weeks for the black ones. Please keep the quantity at forty folders.\n\nThank you,\nLinh"],
    essay: ["Keeping spare supplies", "Should offices keep extra supplies in storage or order them only when needed?", "Ví dụ đơn hàng gấp bị chậm nếu kho không có hàng dự phòng.", "Cân nhắc chi phí lưu kho và mặt hàng có tần suất sử dụng thấp."]
  },
  {
    theme: "shipping", terms: ["tracking number", "delivery window", "express delivery"],
    quick: ["Checking when a package will arrive", "A package should arrive today, but you have not received an update. What would you ask?", "Could you check the tracking number for me? The package was due today. If the driver is delayed, please tell me the new delivery window so someone can be at reception."],
    opinion: ["Delivery times for an office", "Should an office offer customers one fixed delivery date or several possible delivery windows?"],
    email: ["A package delivered to the wrong floor", "Maya Lane, Dispatch", "Delivery for order 721", "The courier has marked your shipment as delivered to the second floor. Please let us know if there is a problem.", "Reply to Ms. Lane. Describe the problem, give the correct location, and request a next step.", "Dear Ms. Lane,\n\nOur team has not received order 721. Our office is on the fourth floor, not the second. Could you ask the courier to check where the box was left and let me know whether it can be brought to us this afternoon?\n\nBest regards,\nLinh"],
    essay: ["Delivery updates", "Should delivery companies send automatic updates at every stage of an order?", "Đưa ví dụ thông báo khung giờ giúp người nhận chuẩn bị.", "So sánh thông tin cần thiết với nhiều tin nhắn lặp lại."]
  },
  {
    theme: "billing", terms: ["invoice number", "billing address", "payment confirmation"],
    quick: ["Clarifying an extra charge", "Your hotel bill includes a breakfast charge you do not understand. What would you say at the front desk?", "Could you explain the breakfast charge on this bill? My booking says breakfast was included. If the charge was added by mistake, could you send me a corrected bill?"],
    opinion: ["Paying bills automatically", "Would you prefer an automatic payment plan or checking each bill before paying?"],
    email: ["An invoice sent to the wrong address", "Alex Rivera, Billing", "Invoice 653", "We sent invoice 653 by email yesterday. The current billing address on file is 180 West Street.", "Reply to Alex. Identify the issue, provide the correct address, and request a corrected copy.", "Dear Alex,\n\nThe billing address on invoice 653 is outdated. The correct address is 28 Market Road, Suite 4. Please send a corrected copy by Thursday so our finance team can process the payment.\n\nThank you,\nLinh"],
    essay: ["Electronic invoices", "Should companies switch to electronic invoices for all customers?", "Ví dụ bộ phận kế toán dễ tìm số hóa đơn và ngày đến hạn.", "Cân nhắc khách gặp khó khăn với hệ thống trực tuyến và phương án hỗ trợ."]
  },
  {
    theme: "business-travel", terms: ["hotel booking", "direct flight", "airport transfer"],
    quick: ["Finding transport from an airport", "You arrive at the airport after the last train. How would you get to your hotel?", "I would ask the hotel if it offers an airport transfer. If a shuttle is not available, I would take a taxi and keep the receipt for my travel expenses."],
    opinion: ["Planning a short business trip", "For a one-day business trip, would you prefer a faster but more expensive direct flight or a cheaper trip with a connection?"],
    email: ["An airport transfer for two visitors", "Taylor Hughes, Hotel Reception", "Friday airport shuttle", "Our airport shuttle runs every half hour until 8 p.m. Send us your arrival details if you need a place.", "Reply to Taylor. State when you arrive, give the number of passengers, and ask where the shuttle stops.", "Dear Taylor,\n\nWe will arrive at 6:40 p.m. on Friday. Could you reserve two places on the next available shuttle? Please let us know where we should wait after we collect our bags.\n\nBest regards,\nLinh"],
    essay: ["Choosing when to travel for work", "Should employers hold fewer meetings that require business travel?", "Nêu chi phí và thời gian tiết kiệm khi thay một buổi cập nhật bằng họp trực tuyến.", "Lấy ví dụ về việc gặp trực tiếp có ích khi kiểm tra thiết bị hoặc đàm phán khó."]
  },
  {
    theme: "events", terms: ["event schedule", "waiting list", "register online"],
    quick: ["A full workshop", "You want to attend a workshop, but all the seats have been taken. What would you do?", "I would ask to join the waiting list. I would also check whether the organizer plans to hold another session or share a recording."],
    opinion: ["Holding questions until the end", "Should event organizers take questions during a presentation or reserve time at the end?"],
    email: ["A workshop on the waiting list", "Morgan Tran, Events Team", "Friday workshop registration", "The workshop is full. We can add you to a waiting list, or you can join the same workshop on Monday.", "Reply to Morgan. Choose one option, explain your choice, and ask one question about the session.", "Dear Morgan,\n\nI would like to join Monday's workshop. I can attend for the whole session on Monday, so I would prefer that to waiting for a Friday seat. Could you confirm the starting time and location?\n\nBest regards,\nLinh"],
    essay: ["Recording professional events", "Should conferences make recordings available to people who could not attend in person?", "Ví dụ người ở múi giờ khác vẫn xem được bài trình bày.", "Đề cập quyền của diễn giả và cách chia sẻ nội dung phù hợp."]
  },
  {
    theme: "facilities", terms: ["staff entrance", "report a problem", "repair work"],
    quick: ["Helping a visitor find another entrance", "The main entrance is closed for repairs. How would you direct a visitor to another way in?", "The main entrance is closed this morning. Please walk around the building to the entrance beside the parking lot. It has a reception desk where someone can help you."],
    opinion: ["Planning work around repairs", "Should companies schedule office repairs at night or during regular hours?"],
    email: ["An elevator that is out of service", "Parker Mills, Facilities", "Elevator on the east side", "The elevator on the east side will be out of service until noon tomorrow. Let us know if this affects a scheduled visit.", "Reply to Parker. Explain how the closure affects your visitor, ask about an alternative, and give the visitor's arrival time.", "Dear Parker,\n\nOur visitor arrives at 10 a.m. and needs an elevator to reach the third floor. Could she use the west elevator during the repairs? Please let me know which entrance I should tell her to use.\n\nThank you,\nLinh"],
    essay: ["Reporting office problems", "Should employees use an online form or call the facilities team directly when reporting a problem?", "Cho ví dụ sự cố khẩn cấp cần gọi điện ngay.", "So sánh khả năng theo dõi và phân công những yêu cầu thường qua biểu mẫu."]
  },
  {
    theme: "projects", terms: ["project update", "project timeline", "behind schedule"],
    quick: ["Giving a short project update", "Your team is behind schedule because a file arrived late. What would you tell your manager?", "The project is one day behind because the supplier sent the file late. We have it now, and I expect to finish the first draft by Thursday afternoon."],
    opinion: ["Sharing progress on a project", "Would you prefer a daily written project update or one longer update each week?"],
    email: ["Moving a review deadline", "Jamie Ross, Project Manager", "First draft review", "Please send the first draft on Tuesday morning. We plan to review it on Wednesday.", "Reply to Jamie. Give a reason for the delay, suggest a new time, and state what you will send first.", "Dear Jamie,\n\nCould I submit the full draft by 3 p.m. Tuesday? I will receive the final data at noon. I can send the first two sections in the morning so you can start reviewing them.\n\nBest,\nLinh"],
    essay: ["Making deadlines visible", "Should project teams put all internal deadlines on a shared calendar?", "Đưa ví dụ một nhóm thấy được hạn của bước trước để tránh chờ đợi.", "Cân nhắc cập nhật lịch, các mốc riêng tư và cách ghi rõ người phụ trách."]
  },
  {
    theme: "technology", terms: ["error message", "technical support", "software update"],
    quick: ["Asking for help with a login problem", "Your password no longer works. What would you tell the support team?", "I cannot log in with my usual password. I first noticed the problem this morning. Could you send me a password reset link or tell me what to do next?"],
    opinion: ["Learning a new program", "Would you rather receive a one-page guide or a short video when learning a new workplace program?"],
    email: ["Reporting an attachment error", "Riley Hayes, Technical Support", "Online report portal", "The portal should now accept PDF files. If it still fails, please send us the file size and the error message.", "Reply to Riley. Describe when the error happens, provide the requested details, and ask about another way to send the report.", "Dear Riley,\n\nI tried to upload a 2 MB PDF this morning. When I select Upload, I see the message Upload failed. May I send the report by email while the problem is being fixed?\n\nThank you,\nLinh"],
    essay: ["Rolling out workplace software", "Should a company test a new program with a small group before giving it to all staff?", "Ví dụ nhóm thử nhận ra lỗi khi dùng máy in đời cũ.", "Cân nhắc chi phí tổ chức thử so với lợi ích giảm gián đoạn."]
  },
  {
    theme: "sales", terms: ["price quote", "compare prices", "special offer"],
    quick: ["Comparing two prices", "Two suppliers offer the same chair at different prices. What else would you check before choosing?", "I would check the delivery fee and the warranty. The cheaper chair may cost more overall if delivery is expensive or if the supplier does not offer replacements."],
    opinion: ["Discounts for returning customers", "Should businesses give larger discounts to returning customers or to first-time customers?"],
    email: ["Requesting a price quote for desks", "Rowan Brooks, Furniture Sales", "Desk prices", "The light wood desk and the black desk are both available. We can deliver in the first week of next month.", "Reply to Rowan. Choose a model, give the quantity, and ask what the price includes.", "Dear Rowan,\n\nCould you send a quote for twelve light wood desks? Please tell me whether the price includes taking the desks upstairs and assembling them. A delivery in the first week of next month works for us.\n\nBest regards,\nLinh"],
    essay: ["How long discounts should last", "Should small businesses use frequent short promotions or keep their prices stable?", "So sánh khả năng thu hút khách mới với sự tin tưởng về giá.", "Đưa ví dụ hàng theo mùa hoặc hàng cần bán nhanh và giải thích ngoại lệ."]
  },
  {
    theme: "workplace-policy", terms: ["work hours", "paid leave", "company policy"],
    quick: ["Requesting a day off", "You need a day off next Friday. What would you ask your manager?", "Could I take next Friday off for a personal appointment? I will finish my report on Thursday. A colleague has agreed to answer urgent calls while I am away."],
    opinion: ["Setting common hours", "Should employees all work the same hours, or should they be allowed to choose when to start and finish?"],
    email: ["Asking to work from home", "Lee Jordan, Team Supervisor", "Wednesday staffing", "Everyone is currently on the office schedule for Wednesday. Please tell me in advance if you need to change your work location.", "Reply to Lee. Request to work from home, give a reason, and explain how the team can reach you.", "Dear Lee,\n\nCould I work from home on Wednesday? A repair worker is scheduled to come to my apartment that morning. I will join the team meeting online and can answer calls and messages during regular work hours.\n\nBest,\nLinh"],
    essay: ["Making flexible hours fair", "Should an employer offer flexible starting times to employees whose duties differ?", "Nêu ví dụ lợi ích khi tránh giờ cao điểm.", "Giải thích cách giữ đủ người trực ở vị trí cần tiếp khách hoặc trả lời điện thoại."]
  },
  {
    theme: "catering", terms: ["reserve a table", "vegetarian option", "food allergy"],
    quick: ["Ordering lunch for a group", "You need to order lunch for ten coworkers. What would you check before ordering?", "I would ask whether anyone has a food allergy and whether we need a vegetarian option. I would also confirm the delivery time so the food arrives during our lunch break."],
    opinion: ["Serving lunch at a workshop", "Should a workshop offer the same lunch to everyone or let attendees choose their meals in advance?"],
    email: ["Changing a catering order", "Ellis Zhao, Catering", "Thursday lunch order", "We have reserved fifteen standard lunches for Thursday. You may change quantities or meal choices until Tuesday.", "Reply to Ellis. Confirm the total, request a vegetarian option for two guests, and ask when the meals will arrive.", "Dear Ellis,\n\nThe total remains fifteen lunches. Could you make two of them vegetarian and keep thirteen as standard meals? Please let me know whether the order can arrive by 11:45 a.m. on Thursday.\n\nThank you,\nLinh"],
    essay: ["Providing lunch for staff", "Should companies provide a free group lunch once a month?", "Nêu ví dụ về cơ hội gặp đồng nghiệp từ nhóm khác.", "Cân nhắc chi phí, ca làm và cách chọn món đáp ứng nhu cầu ăn uống."]
  }
];

export function themedPromptId(mode, theme, kind) {
  return `${mode === "speaking" ? "s" : "w"}-${theme}-${kind}`;
}

export const themedSpeaking = scenarios.flatMap(({ theme: themeId, terms, quick, opinion }) => [{
  id: themedPromptId("speaking", themeId, "quick"), kind: "quick", level: "A2", themeId, terms,
  title: quick[0], question: quick[1], sample: quick[2],
  instruction: "Answer directly and give one or two useful details."
}, {
  id: themedPromptId("speaking", themeId, "opinion"), kind: "opinion", level: "B1", themeId, terms,
  title: opinion[0], question: opinion[1],
  instruction: "State your choice or opinion. Explain your reasons and give a specific example.",
  outline: ["Trả lời bằng một lựa chọn rõ ngay câu đầu.", "Nêu một lý do và gắn với ví dụ cụ thể trong công việc.", "Chốt lại bằng điều kiện hoặc lợi ích quan trọng nhất."]
}]);

export const themedWriting = scenarios.flatMap(({ theme: themeId, terms, email, essay }) => [{
  id: themedPromptId("writing", themeId, "email"), kind: "email", level: "A2", themeId, terms,
  title: email[0], sender: email[1], subject: email[2], message: email[3], instruction: email[4], sample: email[5]
}, {
  id: themedPromptId("writing", themeId, "essay"), kind: "essay", level: "B2", themeId, terms,
  title: essay[0], question: essay[1],
  instruction: "State your position and support it with reasons and specific examples.",
  outline: ["Nêu rõ quan điểm và phạm vi áp dụng.", essay[2], essay[3], "Kết lại bằng phương án bạn chọn và lý do chính."]
}]);
