// Each row pairs two terms with distinct workplace situations and a usage note.
const contrasts = {
  schedules: [
    ["hour", "minute", "Bạn có 60 phút để ăn trưa.", "Khách chỉ cần chờ 60 giây.", "Một hour bằng 60 minutes."],
    ["postpone", "cancel an appointment", "Dời cuộc hẹn sang lúc muộn hơn.", "Hủy hẳn cuộc hẹn, không tổ chức nữa.", "Postpone vẫn để ngỏ việc diễn ra sau đó. Cancel hủy cuộc hẹn hiện tại."],
    ["tentative date", "confirm a date", "Ngày này mới dự kiến và có thể đổi.", "Bạn cần xác nhận ngày để các bên chốt lịch.", "Tentative date là một ngày dự kiến. Confirm a date là hành động xác nhận ngày."]
  ],
  meetings: [
    ["talk", "listen", "Bạn trình bày đề xuất với đồng nghiệp.", "Bạn chú ý nghe người khác trình bày.", "Talk là nói. Listen là chủ động lắng nghe."],
    ["agenda", "meeting minutes", "Bạn gửi danh mục cần thảo luận trước buổi họp.", "Sau buổi họp, bạn gửi bản ghi các quyết định.", "Agenda định hướng cuộc họp. Meeting minutes ghi lại nội dung và quyết định sau cuộc họp."],
    ["summary", "action item", "Bạn tóm tắt các ý chính cho người vắng mặt.", "Bạn phân công An gửi báo cáo trước thứ Sáu.", "Summary tóm tắt nội dung. Action item là một việc cần thực hiện."]
  ],
  correspondence: [
    ["message", "letter", "Bạn nhắn nhanh cho đồng nghiệp qua ứng dụng chat.", "Bạn gửi một lá thư có địa chỉ và phong bì.", "Message có thể là lời nhắn ngắn. Letter là một lá thư."],
    ["sender", "recipient", "Bạn kiểm tra xem ai gửi email này.", "Bạn kiểm tra xem email sẽ được gửi cho ai.", "Sender gửi đi. Recipient nhận nội dung."],
    ["subject line", "attachment", "Bạn viết vài chữ mô tả email ở dòng trên cùng.", "Bạn thêm một tệp PDF để gửi kèm thư.", "Subject line là dòng tiêu đề. Attachment là tệp đính kèm."]
  ],
  recruitment: [
    ["learn", "study", "Bạn muốn học được cách sử dụng một công cụ mới.", "Bạn theo học ngành kinh doanh vào buổi tối.", "Learn nhấn vào việc tiếp thu. Study thường nói về việc học một môn hoặc chủ động nghiên cứu."],
    ["job description", "job offer", "Bạn đọc danh sách nhiệm vụ trước khi nộp hồ sơ.", "Công ty chính thức mời bạn nhận việc sau buổi phỏng vấn.", "Job description mô tả vị trí. Job offer là lời mời nhận vị trí đó."],
    ["work experience", "employment history", "Bạn kể kỹ năng và kinh nghiệm tích lũy khi làm việc.", "Bạn liệt kê các nơi từng làm và thời gian làm ở từng nơi.", "Work experience chú trọng kinh nghiệm. Employment history ghi lại quá trình làm việc theo từng nơi hoặc công việc."]
  ],
  training: [
    ["lesson", "course", "Hôm nay bạn học riêng bài đầu tiên trong giáo trình.", "Bạn đăng ký một chương trình gồm nhiều bài học.", "Lesson là một bài học. Course thường gồm một chuỗi bài hoặc buổi."],
    ["demonstration", "hands-on training", "Giảng viên thao tác mẫu để cả lớp quan sát.", "Mỗi học viên tự thao tác trên thiết bị thật.", "Demonstration cho người học xem cách làm. Hands-on training cho họ trực tiếp thực hành."]
  ],
  service: [
    ["broken", "wrong", "Máy pha cà phê đúng mẫu nhưng không hoạt động.", "Máy hoạt động bình thường nhưng cửa hàng giao sai mẫu.", "Broken là hỏng. Wrong mô tả thứ không đúng yêu cầu."],
    ["refund request", "replacement item", "Khách đề nghị cửa hàng trả lại số tiền đã thanh toán.", "Cửa hàng gửi một sản phẩm khác để thay cho cái bị hỏng.", "Refund trả lại tiền. Replacement thay bằng một món khác."],
    ["product defect", "proof of damage", "Một lỗi sản xuất khiến thiết bị không bật được.", "Khách gửi ảnh các vết nứt để chứng minh món hàng bị hư hại.", "Product defect là lỗi ở sản phẩm. Proof of damage là bằng chứng cho thấy món hàng bị hỏng."]
  ],
  orders: [
    ["size", "color", "Bạn cần chọn kích cỡ M hay L.", "Bạn cần chọn xanh hay đen.", "Size chỉ kích cỡ. Color chỉ màu sắc."],
    ["model number", "order number", "Bạn đọc mã trên nhãn để xác định mẫu máy.", "Bạn đọc mã trên email xác nhận để tra đơn đã đặt.", "Model number xác định mẫu sản phẩm. Order number xác định một đơn mua hàng."],
    ["in stock", "back order", "Cửa hàng có sẵn hàng để gửi ngay.", "Bạn vẫn đặt dù hiện chưa có hàng và sẽ nhận khi hàng về.", "In stock nghĩa là có hàng sẵn. Back order là đơn phải đợi bổ sung hàng."]
  ],
  shipping: [
    ["arrive", "leave", "Xe tải đến kho lúc 9 giờ.", "Xe tải rời kho lúc 9 giờ.", "Arrive chỉ đến nơi. Leave chỉ rời đi."],
    ["package", "delivery", "Bạn cầm một bưu kiện trên tay.", "Bạn hỏi việc giao hàng sẽ diễn ra lúc nào.", "Package là kiện hàng. Delivery là việc giao hàng."],
    ["tracking number", "shipping label", "Bạn nhập mã để xem kiện hàng đang ở đâu.", "Bạn dán nhãn có thông tin gửi nhận lên kiện hàng.", "Tracking number dùng để theo dõi. Shipping label là nhãn dán trên kiện."]
  ],
  billing: [
    ["card", "cash", "Bạn đưa thẻ cho nhân viên thanh toán.", "Bạn đưa tiền giấy và nhận tiền thừa.", "Card chỉ thẻ. Cash chỉ tiền mặt."],
    ["cost", "total", "Bạn hỏi chi phí riêng của việc giao hàng.", "Bạn cộng toàn bộ các khoản để ra số cuối cùng.", "Cost là chi phí. Total là tổng sau khi cộng các khoản."],
    ["invoice", "payment confirmation", "Nhà cung cấp gửi chứng từ yêu cầu bạn thanh toán.", "Sau khi trả tiền, bạn nhận thông báo giao dịch thành công.", "Invoice yêu cầu thanh toán. Payment confirmation xác nhận đã thanh toán."]
  ],
  "business-travel": [
    ["trip", "travel", "Bạn nói về một chuyến công tác cụ thể.", "Bạn nói chung về việc di chuyển khi đi công tác.", "Trip thường đếm được theo chuyến. Travel dùng cho việc đi lại nói chung."],
    ["ticket", "passport", "Bạn đưa vé đã mua để lên tàu.", "Bạn xuất trình hộ chiếu khi qua kiểm soát biên giới.", "Ticket cho phép sử dụng dịch vụ. Passport là giấy tờ đi lại quốc tế."],
    ["direct flight", "flight delay", "Bạn chọn chuyến bay không cần đổi máy bay.", "Máy bay khởi hành muộn hơn lịch công bố.", "Direct flight nói về hành trình. Flight delay nói về sự chậm trễ."]
  ],
  events: [
    ["guest", "visitor", "Bạn mời một người tham dự buổi tiệc của công ty.", "Một người ghé xem khu trưng bày trong giờ mở cửa.", "Guest thường là người được tiếp đón hoặc mời. Visitor chỉ người đến thăm nói chung."],
    ["seat reservation", "waiting list", "Ban tổ chức đã giữ ghế cho bạn.", "Bạn đăng ký chờ nếu có người nhường chỗ.", "Seat reservation giữ một chỗ. Waiting list chưa xác nhận bạn sẽ có chỗ."]
  ],
  facilities: [
    ["floor", "wall", "Bạn yêu cầu quét bề mặt dưới chân trong phòng.", "Bạn yêu cầu sơn lại bức tường phòng họp.", "Floor là sàn hoặc tầng nhà. Wall là tường."],
    ["entrance", "exit", "Bạn tìm lối để đi vào tòa nhà.", "Bạn tìm lối để đi ra khỏi tòa nhà.", "Entrance là lối vào. Exit là lối ra."],
    ["power outage", "out of service", "Một khu vực của tòa nhà mất điện.", "Thang máy hiện không sử dụng được.", "Power outage chỉ sự mất điện. Out of service chỉ thiết bị hoặc dịch vụ đang ngừng hoạt động."]
  ],
  projects: [
    ["project", "task", "Bạn lập kế hoạch cho toàn bộ dự án triển khai phần mềm.", "Bạn giao riêng việc kiểm tra một biểu mẫu cho đồng nghiệp.", "Project là công việc tổng thể gồm nhiều bước. Task là một việc cụ thể."],
    ["first step", "last day", "Bạn nói điều đầu tiên nhóm cần làm.", "Bạn ghi ngày cuối cùng của chương trình.", "First step là bước mở đầu. Last day là ngày cuối."],
    ["behind schedule", "ahead of schedule", "Nhóm chậm hơn kế hoạch hai ngày.", "Nhóm làm nhanh hơn kế hoạch hai ngày.", "Behind schedule là chậm tiến độ. Ahead of schedule là sớm hơn tiến độ."]
  ],
  technology: [
    ["mouse", "keyboard", "Bạn dùng thiết bị để di chuyển con trỏ và nhấp.", "Bạn dùng thiết bị để gõ văn bản.", "Mouse điều khiển con trỏ. Keyboard dùng để gõ."],
    ["download", "open a file", "Bạn lấy tệp từ cổng thông tin về máy.", "Tệp đã có trên máy và bạn muốn xem nội dung.", "Download chuyển tệp về thiết bị. Open a file là mở tệp để xem hoặc chỉnh sửa."],
    ["reset a password", "log in", "Bạn đặt lại mật khẩu vì đã quên mật khẩu cũ.", "Bạn dùng thông tin đăng nhập để vào tài khoản.", "Reset a password đổi mật khẩu qua quy trình đặt lại. Log in là đăng nhập."]
  ],
  sales: [
    ["low price", "high price", "Khách chọn sản phẩm vì giá thấp.", "Khách từ chối vì giá cao.", "Low price chỉ mức giá thấp. High price chỉ mức giá cao."],
    ["price quote", "discount", "Nhà cung cấp gửi số tiền dự kiến cho đơn đặt hàng.", "Cửa hàng giảm 10% so với giá ban đầu.", "Price quote là báo giá. Discount là phần giảm giá."],
    ["sales forecast", "profit margin", "Bạn dự đoán doanh số quý sau.", "Bạn tính tỷ lệ lợi nhuận trên doanh thu.", "Sales forecast dự báo bán hàng. Profit margin thể hiện tỷ lệ lợi nhuận."]
  ],
  "workplace-policy": [
    ["break", "day off", "Bạn nghỉ mười phút giữa ca rồi quay lại.", "Bạn được nghỉ cả ngày thứ Sáu.", "Break là khoảng nghỉ ngắn. Day off là một ngày nghỉ làm."],
    ["paid leave", "sick leave", "Bạn hỏi loại nghỉ nào vẫn nhận lương.", "Bạn xin nghỉ vì đang bị bệnh.", "Paid leave nhấn vào chế độ lương. Sick leave nhấn vào lý do sức khỏe và cũng có thể được trả lương."],
    ["policy", "team rule", "Bạn đọc chính sách áp dụng cho cả công ty.", "Bạn đọc quy tắc do nhóm đặt ra cho các buổi họp nội bộ.", "Policy thường là chính sách chính thức. Team rule là quy tắc trong phạm vi nhóm."]
  ],
  catering: [
    ["meal", "menu", "Bạn nhận phần thức ăn được phục vụ.", "Bạn đọc danh sách món để chọn.", "Meal là bữa ăn. Menu là thực đơn."],
    ["meal preference", "food allergy", "Một khách nói họ thích ăn chay.", "Một khách cần tuyệt đối tránh đậu phộng vì lý do sức khỏe.", "Meal preference là sở thích hoặc lựa chọn. Food allergy là dị ứng cần được xử lý nghiêm túc."]
  ],
  schedule: [
    ["propose a new time", "could you confirm", "Bạn đưa ra một khung giờ khác để mọi người xem xét.", "Bạn hỏi lịch sự xem người kia có thể xác nhận giờ đã bàn không.", "Propose đưa đề xuất mới. Could you confirm yêu cầu xác nhận một thông tin."],
    ["due to a scheduling conflict", "the earliest available time", "Bạn nêu trùng lịch là nguyên nhân không tham dự được.", "Bạn muốn biết thời điểm sớm nhất còn trống.", "Due to mở đầu lý do. The earliest available time gọi tên khung giờ sớm nhất còn trống."]
  ],
  customers: [
    ["arrange a replacement", "collect feedback", "Bạn sắp xếp gửi món khác thay cho món bị hỏng.", "Bạn thu thập ý kiến của khách để cải thiện dịch vụ.", "Arrange a replacement giải quyết trường hợp cụ thể. Collect feedback thu thập ý kiến để đánh giá."]
  ],
  deadlines: [
    ["request an extension", "meet a deadline", "Bạn xin thêm thời gian vì chưa thể nộp đúng hạn.", "Bạn hoàn thành công việc chậm nhất vào thời điểm đã định.", "Request an extension là xin dời hạn. Meet a deadline là đáp ứng hạn hiện tại."],
    ["a brief update", "a prompt response", "Bạn gửi vài câu tóm tắt tiến độ.", "Bạn trả lời email nhanh sau khi nhận được.", "Brief nói về độ ngắn của nội dung. Prompt nói về việc phản hồi kịp thời."]
  ],
  workshops: [
    ["registration deadline", "confirm the revised date", "Bạn cho học viên biết hạn chót để đăng ký.", "Bạn xác nhận ngày mới sau khi buổi học được đổi lịch.", "Registration deadline là hạn đăng ký. Confirm the revised date là xác nhận ngày mới."],
    ["be held in", "according to the schedule", "Bạn cần diễn đạt buổi học được tổ chức tại một căn phòng.", "Bạn dẫn thông tin từ lịch đã công bố.", "Be held in chỉ nơi tổ chức. According to the schedule dẫn nguồn là lịch."]
  ]
};

export const contrastsFor = theme => contrasts[theme] ?? [];
