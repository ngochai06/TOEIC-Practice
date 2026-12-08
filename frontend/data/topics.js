// Term, Vietnamese meaning, English example, optional Vietnamese sentence for translation practice.
export const topics = [
  {
    id: "office",
    label: "Văn phòng và lịch làm việc",
    words: [
      ["meet a deadline", "hoàn thành đúng hạn", "We need two more people to meet the deadline.", "Chúng ta cần thêm hai người để hoàn thành đúng hạn."],
      ["reschedule a meeting", "đổi lịch cuộc họp", "Could we reschedule the meeting for Thursday afternoon?", "Chúng ta có thể đổi lịch họp sang chiều thứ Năm được không?"],
      ["take minutes", "ghi biên bản", "I'll take minutes at today's team meeting.", "Tôi sẽ ghi biên bản trong cuộc họp nhóm hôm nay."],
      ["set priorities", "xác định các ưu tiên", "Let's set priorities before we assign the tasks.", "Hãy xác định các ưu tiên trước khi phân công nhiệm vụ."],
      ["out of the office", "vắng mặt tại văn phòng", "I will be out of the office until Monday.", "Tôi sẽ vắng mặt tại văn phòng đến thứ Hai."],
      ["book a meeting room", "đặt phòng họp", "Please book a meeting room for six people.", "Vui lòng đặt phòng họp cho sáu người."],
      ["review the agenda", "xem lại chương trình họp", "Let's review the agenda before the guests arrive."],
      ["make a recommendation", "đưa ra đề xuất", "The committee will make a recommendation next week."],
      ["delegate tasks", "phân công nhiệm vụ cho người khác", "Team leaders can delegate tasks to experienced staff."],
      ["touch base", "trao đổi nhanh để cập nhật tình hình", "I'll touch base with Finance after lunch."],
      ["office supplies", "văn phòng phẩm", "We order office supplies at the end of each month."],
      ["a brief update", "một bản cập nhật ngắn", "Please send a brief update before the call."]
    ]
  },
  {
    id: "email",
    label: "Email và trao đổi công việc",
    words: [
      ["attached document", "tài liệu đính kèm", "Please sign and return the attached document by Friday.", "Vui lòng ký và gửi lại tài liệu đính kèm trước hoặc trong ngày thứ Sáu."],
      ["request a quotation", "yêu cầu báo giá", "I'd like to request a quotation for twenty chairs.", "Tôi muốn yêu cầu báo giá cho hai mươi chiếc ghế."],
      ["clarify a point", "làm rõ một điểm", "Could you clarify one point in your proposal?", "Bạn có thể làm rõ một điểm trong đề xuất của mình được không?"],
      ["keep someone informed", "cập nhật thông tin cho ai đó", "I'll keep you informed about any changes to the schedule.", "Tôi sẽ cập nhật cho bạn về mọi thay đổi trong lịch trình."],
      ["acknowledge receipt", "xác nhận đã nhận", "Please acknowledge receipt of the revised agreement.", "Vui lòng xác nhận đã nhận bản thỏa thuận sửa đổi."],
      ["thank you for your patience", "cảm ơn bạn đã kiên nhẫn chờ đợi", "Thank you for your patience while we check the details.", "Cảm ơn bạn đã kiên nhẫn chờ trong lúc chúng tôi kiểm tra các chi tiết."],
      ["forward a message", "chuyển tiếp tin nhắn hoặc email", "Could you forward the message to the sales team?"],
      ["a prompt response", "phản hồi nhanh chóng", "Thank you for your prompt response to my inquiry."],
      ["for your reference", "để bạn tham khảo", "I've included last month's figures for your reference."],
      ["apologize for the inconvenience", "xin lỗi vì sự bất tiện", "We apologize for the inconvenience caused by the delay."],
      ["revise a proposal", "chỉnh sửa một đề xuất", "We can revise the proposal after your review."],
      ["provide further details", "cung cấp thêm chi tiết", "Our coordinator can provide further details about the venue."]
    ]
  },
  {
    id: "hiring",
    label: "Tuyển dụng và đào tạo",
    words: [
      ["job opening", "vị trí đang tuyển", "We have a job opening in the accounting department.", "Chúng tôi đang tuyển một vị trí trong bộ phận kế toán."],
      ["submit an application", "nộp hồ sơ ứng tuyển", "Applicants can submit an application through our website.", "Ứng viên có thể nộp hồ sơ qua trang web của chúng tôi."],
      ["relevant experience", "kinh nghiệm liên quan", "The position requires two years of relevant experience.", "Vị trí này yêu cầu hai năm kinh nghiệm liên quan."],
      ["attend an orientation", "tham dự buổi định hướng", "New employees will attend an orientation on their first day.", "Nhân viên mới sẽ tham dự một buổi định hướng vào ngày đầu tiên đi làm."],
      ["performance review", "buổi đánh giá hiệu suất làm việc", "Your performance review is scheduled for next Tuesday.", "Buổi đánh giá hiệu suất làm việc của bạn được lên lịch vào thứ Ba tới."],
      ["cover a shift", "làm thay một ca", "Can anyone cover my shift on Saturday morning?", "Có ai làm thay ca của tôi vào sáng thứ Bảy được không?"],
      ["shortlist candidates", "chọn ứng viên vào danh sách rút gọn", "We will shortlist candidates after the application deadline."],
      ["conduct an interview", "tiến hành phỏng vấn", "The department manager will conduct the final interview."],
      ["on-the-job training", "đào tạo trực tiếp tại nơi làm việc", "The first two weeks include on-the-job training."],
      ["probation period", "thời gian thử việc", "Employees receive regular feedback during the probation period."],
      ["staff turnover", "tình trạng nhân viên nghỉ việc và được thay thế", "The company reduced staff turnover by improving the schedule."],
      ["offer a promotion", "đề nghị thăng chức", "The company offered her a promotion after the annual review."]
    ]
  },
  {
    id: "customers",
    label: "Chăm sóc khách hàng",
    words: [
      ["issue a refund", "hoàn tiền", "We can issue a refund once we receive the item.", "Chúng tôi có thể hoàn tiền sau khi nhận được sản phẩm."],
      ["handle a complaint", "xử lý khiếu nại", "Our support team will handle your complaint today.", "Đội ngũ hỗ trợ sẽ xử lý khiếu nại của bạn hôm nay."],
      ["under warranty", "còn trong thời hạn bảo hành", "The printer is still under warranty.", "Máy in vẫn còn trong thời hạn bảo hành."],
      ["exchange a product", "đổi sản phẩm", "You can exchange the product at any of our stores.", "Bạn có thể đổi sản phẩm tại bất kỳ cửa hàng nào của chúng tôi."],
      ["resolve an issue", "giải quyết vấn đề", "We're working to resolve the issue with your account.", "Chúng tôi đang xử lý vấn đề liên quan đến tài khoản của bạn."],
      ["proof of purchase", "chứng từ mua hàng", "Please bring proof of purchase when you return the item.", "Vui lòng mang theo chứng từ mua hàng khi trả lại sản phẩm."],
      ["a replacement part", "linh kiện thay thế", "We expect the replacement part to arrive tomorrow."],
      ["request assistance", "yêu cầu hỗ trợ", "You can request assistance at the information desk."],
      ["a service charge", "phí dịch vụ", "A service charge is included in the total."],
      ["collect feedback", "thu thập phản hồi", "We collect feedback after every service call."],
      ["escalate a request", "chuyển yêu cầu lên cấp xử lý cao hơn", "I'll escalate your request to the service manager."],
      ["out of stock", "hết hàng", "The black model is out of stock at this location."]
    ]
  },
  {
    id: "travel",
    label: "Công tác và đi lại",
    words: [
      ["travel itinerary", "lịch trình chuyến đi", "I'll email the revised travel itinerary this afternoon.", "Tôi sẽ gửi lịch trình chuyến đi đã chỉnh sửa qua email chiều nay."],
      ["round-trip ticket", "vé khứ hồi", "Please book a round-trip ticket to Osaka.", "Vui lòng đặt vé khứ hồi đi Osaka."],
      ["make a reservation", "đặt chỗ", "I'd like to make a reservation for two nights.", "Tôi muốn đặt phòng trong hai đêm."],
      ["baggage claim", "khu nhận hành lý", "The driver will meet you near baggage claim.", "Tài xế sẽ đón bạn gần khu nhận hành lý."],
      ["complimentary shuttle", "xe đưa đón miễn phí", "The hotel runs a complimentary shuttle to the airport.", "Khách sạn có xe đưa đón miễn phí đến sân bay."],
      ["check in advance", "kiểm tra trước", "Please check in advance whether the hotel offers late checkout.", "Vui lòng kiểm tra trước xem khách sạn có cho trả phòng muộn không."],
      ["connecting flight", "chuyến bay nối chuyến", "We have ninety minutes to catch our connecting flight."],
      ["boarding pass", "thẻ lên máy bay", "Show your boarding pass at the gate."],
      ["estimate the fare", "ước tính tiền vé hoặc cước phí", "Can you estimate the fare for a taxi to the station?"],
      ["travel expense", "chi phí đi lại", "Keep all receipts for your travel expenses."],
      ["fully booked", "đã kín chỗ", "The hotel is fully booked during the trade show."],
      ["departure gate", "cửa khởi hành", "Please check the screen for your departure gate."]
    ]
  },
  {
    id: "logistics",
    label: "Đơn hàng và vận chuyển",
    words: [
      ["place an order", "đặt hàng", "We plan to place an order for ten laptops tomorrow.", "Chúng tôi dự định đặt mua mười máy tính xách tay vào ngày mai."],
      ["track a shipment", "theo dõi lô hàng", "Use this number to track your shipment online.", "Hãy dùng mã này để theo dõi lô hàng của bạn trực tuyến."],
      ["delivery address", "địa chỉ giao hàng", "Please confirm the delivery address before we ship the order.", "Vui lòng xác nhận địa chỉ giao hàng trước khi chúng tôi gửi đơn hàng."],
      ["check inventory", "kiểm tra hàng tồn kho", "I'll check inventory before I promise a delivery date.", "Tôi sẽ kiểm tra hàng tồn kho trước khi cam kết ngày giao hàng."],
      ["in transit", "đang được vận chuyển", "The replacement units are already in transit.", "Các thiết bị thay thế đang trên đường vận chuyển."],
      ["inspect the goods", "kiểm tra hàng hóa", "Please inspect the goods before signing for the delivery.", "Vui lòng kiểm tra hàng hóa trước khi ký nhận."],
      ["package dimensions", "kích thước kiện hàng", "We need the package dimensions to calculate the shipping fee."],
      ["a purchase order", "đơn đặt mua hàng", "Our supplier needs a purchase order before shipping."],
      ["fulfill an order", "xử lý và hoàn tất đơn hàng", "The warehouse can fulfill the order within two days."],
      ["estimated arrival", "thời điểm đến dự kiến", "The estimated arrival is Wednesday morning."],
      ["a supply shortage", "tình trạng thiếu nguồn cung", "A supply shortage has delayed production."],
      ["sign for a package", "ký nhận kiện hàng", "Someone must be at reception to sign for the package."]
    ]
  },
  {
    id: "finance",
    label: "Tài chính và thanh toán",
    words: [
      ["due date", "ngày đến hạn", "The due date for this invoice is the fifteenth.", "Hóa đơn này đến hạn thanh toán vào ngày mười lăm."],
      ["outstanding balance", "số tiền còn phải thanh toán", "Please pay the outstanding balance by the end of the month.", "Vui lòng thanh toán số tiền còn lại chậm nhất vào cuối tháng."],
      ["submit an expense claim", "nộp đề nghị hoàn trả chi phí", "You can submit an expense claim after your business trip.", "Bạn có thể nộp đề nghị hoàn trả chi phí sau chuyến công tác."],
      ["stay within budget", "chi tiêu trong phạm vi ngân sách", "We need to stay within budget this quarter.", "Chúng ta cần chi tiêu trong phạm vi ngân sách trong quý này."],
      ["payment terms", "điều khoản thanh toán", "We agreed to change the payment terms for new orders.", "Chúng tôi đã đồng ý thay đổi điều khoản thanh toán cho các đơn hàng mới."],
      ["bank transfer", "chuyển khoản ngân hàng", "The deposit can be paid by bank transfer.", "Bạn có thể thanh toán tiền đặt cọc bằng chuyển khoản ngân hàng."],
      ["estimate costs", "ước tính chi phí", "Finance will estimate costs for the office move."],
      ["an overdue payment", "khoản thanh toán quá hạn", "Please contact us about the overdue payment."],
      ["annual revenue", "doanh thu hằng năm", "Annual revenue increased after the company opened two new stores."],
      ["a price increase", "đợt tăng giá", "The price increase will take effect next month."],
      ["claim reimbursement", "yêu cầu hoàn trả chi phí", "Staff can claim reimbursement for approved travel costs."],
      ["proof of payment", "bằng chứng thanh toán", "Please email proof of payment to the billing team."]
    ]
  },
  {
    id: "events",
    label: "Sự kiện và thông báo",
    words: [
      ["registration deadline", "hạn đăng ký", "The registration deadline has been extended to Friday.", "Hạn đăng ký đã được gia hạn đến thứ Sáu."],
      ["a change of venue", "việc thay đổi địa điểm tổ chức", "We emailed all participants about a change of venue.", "Chúng tôi đã gửi email cho tất cả người tham dự về việc thay đổi địa điểm tổ chức."],
      ["keynote speaker", "diễn giả chính", "The keynote speaker will take questions after the presentation.", "Diễn giả chính sẽ nhận câu hỏi sau phần trình bày."],
      ["cater for dietary needs", "phục vụ các nhu cầu ăn uống riêng", "Please tell us how we can cater for your dietary needs.", "Vui lòng cho chúng tôi biết cách đáp ứng nhu cầu ăn uống riêng của bạn."],
      ["admission is free", "miễn phí vào cửa", "Admission is free for all registered participants.", "Tất cả người tham dự đã đăng ký đều được vào cửa miễn phí."],
      ["limited seating", "số chỗ ngồi có hạn", "Please arrive early because there is limited seating.", "Vui lòng đến sớm vì số chỗ ngồi có hạn."],
      ["a guided tour", "chuyến tham quan có hướng dẫn", "Visitors can join a guided tour at eleven."],
      ["make an announcement", "đưa ra thông báo", "We will make an announcement if the schedule changes."],
      ["open to the public", "mở cửa cho công chúng", "The exhibition will be open to the public on Saturday."],
      ["a sign-up form", "biểu mẫu đăng ký", "Fill out the sign-up form to reserve a place."],
      ["event coordinator", "người điều phối sự kiện", "Please contact the event coordinator about special equipment."],
      ["set up a booth", "dựng gian hàng", "The exhibitors can set up their booths the night before."]
    ]
  }
];
