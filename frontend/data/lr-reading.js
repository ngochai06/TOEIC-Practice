// Each row holds the question, the key, three distractors and feedback.
const sentences = [
  ["Please send the completed form to the finance department ____ Friday.", "by", "during", "while", "within", "‘By Friday’ đặt hạn chót là thứ Sáu. ‘Within’ thường đi với khoảng thời gian như ‘within five days’."],
  ["The new software allows employees ____ their expenses online.", "to submit", "submit", "submitting", "submitted", "Cấu trúc ‘allow someone to do something’ nghĩa là cho phép ai làm gì."],
  ["All visitors must wear ____ identification badges inside the building.", "their", "them", "theirs", "they", "Trước cụm danh từ ‘identification badges’ cần tính từ sở hữu ‘their’."],
  ["The sales team exceeded its annual target ____ a slow start.", "despite", "although", "because", "even", "‘Despite’ đi với cụm danh từ ‘a slow start’. ‘Although’ cần một mệnh đề."],
  ["Ms. Ramos is responsible ____ training the new cashiers.", "for", "with", "at", "of", "Cụm cố định ‘be responsible for + V-ing’ nghĩa là chịu trách nhiệm làm gì."],
  ["The results of the customer survey ____ published yesterday.", "were", "was", "have", "are", "Chủ ngữ chính là ‘results’ số nhiều. ‘Yesterday’ yêu cầu quá khứ và ‘published’ mang nghĩa bị động."],
  ["Please read the instructions ____ before operating the machine.", "carefully", "careful", "care", "carefulness", "Trạng từ ‘carefully’ bổ nghĩa cho hành động đọc hướng dẫn."],
  ["The museum will remain closed ____ the renovations are complete.", "until", "during", "within", "by", "‘Until’ nối với mệnh đề, nêu mốc kết thúc việc đóng cửa."],
  ["We are looking for a designer ____ portfolio includes mobile applications.", "whose", "who", "whom", "which", "Hồ sơ thuộc về nhà thiết kế, vì vậy dùng ‘whose + danh từ’."],
  ["The manager recommended ____ the delivery date to avoid the holiday.", "changing", "change", "to change", "changed", "‘Recommend’ đi trực tiếp với danh động từ khi đề xuất một hành động."],
  ["The company has opened three branches ____ January.", "since", "for", "during", "while", "Hiện tại hoàn thành với ‘since’ chỉ mốc bắt đầu. ‘For’ chỉ độ dài thời gian."],
  ["The replacement parts are available at no additional ____.", "cost", "costly", "costed", "costing", "Cụm ‘at no additional cost’ nghĩa là không tính thêm phí."],
  ["If the client approves the design today, we ____ production tomorrow.", "will begin", "began", "have begun", "would have begun", "Điều kiện có thể xảy ra trong tương lai dùng ‘if + hiện tại đơn’ và ‘will + động từ’."],
  ["The hotel offers a ____ shuttle service for all registered guests.", "complimentary", "compliment", "compliments", "complimented", "‘Complimentary’ là tính từ chỉ dịch vụ được cung cấp miễn phí."],
  ["Neither the supervisor nor the technicians ____ available at the moment.", "are", "is", "was", "be", "Với ‘neither … nor’, động từ hòa hợp với thành phần gần nhất là ‘technicians’ số nhiều."],
  ["Orders placed after noon will be ____ on the next business day.", "processed", "process", "processing", "processes", "‘Will be + phân từ quá khứ’ diễn tả đơn hàng sẽ được xử lý."],
  ["The new building is considerably ____ than our previous office.", "larger", "large", "largest", "largely", "Có ‘than’ nên dùng so sánh hơn. ‘Considerably’ nhấn mạnh mức độ chênh lệch."],
  ["Each of the conference rooms ____ a video projector.", "has", "have", "having", "to have", "‘Each’ là chủ ngữ số ít dù danh từ sau ‘of’ ở số nhiều."],
  ["We apologize for any ____ caused by the delay.", "inconvenience", "inconvenient", "inconveniently", "inconveniencing", "Sau ‘any’ ở đây cần danh từ chỉ sự bất tiện."],
  ["The receptionist asked me ____ I had an appointment.", "whether", "unless", "while", "despite", "‘Whether’ dẫn lời hỏi gián tiếp dạng có hoặc không."],
  ["The director will speak ____ the opening ceremony.", "during", "while", "since", "between", "‘During’ đi với cụm danh từ chỉ sự kiện. ‘While’ thường đi với mệnh đề."],
  ["The supplier agreed to ____ a full refund for the damaged items.", "issue", "attend", "apply", "perform", "‘Issue a refund’ nghĩa là thực hiện hoàn tiền."],
  ["Our team looks forward to ____ with your organization.", "working", "work", "worked", "works", "‘To’ trong ‘look forward to’ là giới từ nên động từ sau đó thêm -ing."],
  ["The meeting room is small, ____ it has enough seats for our team.", "but", "so", "unless", "because", "Hai ý tương phản giữa phòng nhỏ và đủ chỗ được nối bằng ‘but’."]
];

const completion = [
  ["Thông báo nội bộ", "New bicycle parking", `Starting on May 1, cyclists can leave their bicycles in a covered area behind the office. The new facility was [1] in response to staff suggestions.

Entry requires an employee card. [2] If you lose your card, contact Security for a replacement.

Please remember to [3] your bicycle to a rack. The company is not responsible for any [4] items.`, [
    ["built", "build", "building", "builds", "Công trình được xây nên dùng ‘was built’."],
    ["Hold it against the reader at the gate.", "The cafeteria opens at noon.", "Buses will arrive earlier.", "The rent will increase every month.", "‘It’ nối với thẻ nhân viên ở câu trước. Câu sau cũng nói về thẻ."],
    ["lock", "locked", "locking", "locks", "‘Remember to lock’ là nhớ thực hiện việc khóa xe."],
    ["missing", "miss", "misses", "missed", "‘Missing items’ là đồ bị mất. ‘Missed’ thường diễn tả việc bỏ lỡ."]
  ]],
  ["Thư khách hàng", "An update on your order", `Dear Mr. Mills,

Thank you for choosing Elm Furniture. We have received your payment and will ship your desk [1] two business days.

Our driver will call you before arriving. [2] If the number you provided is no longer [3], please contact us today.

We appreciate your [4] and look forward to serving you again.`, [
    ["within", "while", "until", "since", "Trong vòng hai ngày làm việc dùng ‘within’."],
    ["Please make sure we have your current phone number.", "The desk is made of oak.", "Our showroom is closed for repairs.", "Your check has not arrived.", "Tài xế sẽ gọi trước, câu kế tiếp nhắc lại số liên hệ nên cần xác nhận số điện thoại."],
    ["valid", "validity", "validate", "validly", "Sau ‘is no longer’ cần tính từ ‘valid’ nghĩa là còn dùng được."],
    ["business", "busy", "busily", "busier", "‘We appreciate your business’ là cách cảm ơn khách hàng đã sử dụng dịch vụ."]
  ]],
  ["Tuyển dụng", "Weekend tour assistants", `Greenway Gardens is seeking assistants to welcome weekend visitors. Successful applicants must be comfortable [1] to large groups.

No prior experience is needed. [2] The first training session [3] on July 8, two weeks from today.

Send a short letter and your contact details to our office. Only candidates selected for an interview will receive a [4].`, [
    ["speaking", "speak", "spoke", "spoken", "‘Be comfortable doing something’ nghĩa là thấy thoải mái khi làm gì."],
    ["We provide all necessary training.", "Our store will close permanently.", "Only experienced guides may apply.", "Parking permits have expired.", "Không cần kinh nghiệm vì có đào tạo. Câu tiếp theo đưa lịch đào tạo."],
    ["will take place", "took place", "has taken place", "had taken place", "‘Two weeks from today’ xác định thời điểm tương lai."],
    ["response", "respond", "responsive", "responsively", "Sau mạo từ ‘a’ cần danh từ đếm được số ít ‘response’."]
  ]],
  ["Dịch vụ trực tuyến", "System maintenance", `Our booking website will be unavailable from midnight to four on Sunday morning [1] we install an update.

You can still make reservations by phone. [2] Please have your membership number ready when you [3].

After the update, the website will load more [4] on mobile devices.`, [
    ["while", "during", "despite", "throughout", "Sau chỗ trống có chủ ngữ và động từ nên chọn ‘while’ để chỉ hai việc đồng thời."],
    ["Our call center will stay open all night.", "All telephone lines will be disconnected.", "The update was canceled.", "Please print your boarding pass.", "Tổng đài mở cả đêm giải thích vì sao vẫn có thể đặt qua điện thoại."],
    ["call", "called", "calling", "will call", "Mệnh đề thời gian bắt đầu với ‘when’ chỉ tương lai thường dùng hiện tại đơn."],
    ["quickly", "quick", "quicker", "quickness", "‘Load’ cần trạng từ. ‘More quickly’ là dạng so sánh hơn."]
  ]],
  ["Bản tin công ty", "A new location", `After ten years on Rose Lane, Corner Bakery has moved to King Street. The new shop is twice as [1] as the old one.

For the first time, customers can eat inside. [2] We have also added a menu of sandwiches [3] soups.

We invite you to visit this Saturday and receive a free coffee with any [4].`, [
    ["large", "largest", "largely", "larger", "Cấu trúc so sánh gấp đôi là ‘twice as + tính từ + as’."],
    ["There are tables for thirty guests.", "The shop no longer serves food.", "The building has no indoor space.", "Rose Lane will be renamed.", "Số chỗ ngồi giải thích việc nay khách có thể ăn trong cửa hàng."],
    ["and", "so", "because", "although", "Hai danh từ cùng nhóm món ăn được nối bằng ‘and’."],
    ["purchase", "purchasing", "purchased", "purchases made yesterday", "‘With any purchase’ nghĩa là khi mua bất kỳ món nào trong chương trình thứ Bảy."]
  ]]
];

const passages = [
  ["Email", [["Subject: Revised room assignment", `Hi everyone,

The product demonstration on Tuesday will take place in Room 402. Our usual room, 208, is being painted. The session will still begin at 9:30, but please arrive fifteen minutes early to set up your equipment. I have already reserved a projector for the team.

Maya`]], [
    ["What is the main purpose of the email?", "To announce a change of venue", "To cancel a demonstration", "To request a projector", "To change a start time", "Phòng đổi từ 208 sang 402, giờ bắt đầu vẫn giữ nguyên."],
    ["When should the recipients arrive?", "At 9:15", "At 9:00", "At 9:30", "At 9:45", "Đến trước 9 giờ 30 đúng 15 phút là 9 giờ 15."],
    ["What has Maya already done?", "Booked equipment", "Painted a room", "Printed a manual", "Invited customers", "‘Reserved a projector’ tương ứng với ‘booked equipment’."]
  ]],
  ["Quảng cáo", [["Riverside Fitness · Open week", `Try any morning class free from April 3 through April 9. First-time visitors should bring photo identification and arrive ten minutes early. Yoga mats are provided, but please bring a towel. Guests who sign up for an annual membership during open week pay no registration fee. Evening classes are reserved for members.`]], [
    ["What can a new visitor do for free?", "Attend a morning class", "Rent a towel", "Join an evening class", "Obtain a photo ID", "Ưu đãi áp dụng cho lớp buổi sáng trong tuần mở cửa."],
    ["What is supplied by the fitness center?", "Exercise mats", "Towels", "Water bottles", "Athletic shoes", "‘Yoga mats are provided’ cho biết trung tâm cấp thảm."],
    ["Who can avoid a registration fee?", "People buying a yearly membership during open week", "All first-time visitors", "Anyone attending yoga", "Members who bring a friend", "Phải đăng ký gói năm ngay trong tuần mở cửa."]
  ]],
  ["Tin nhắn nhóm", [["Design team · Friday", `10:05  Priya — Is the brochure ready for the printer?

10:07  Dan — Almost. The client has just changed the price on page three.

10:09  Priya — Can you make the change before noon? The printer needs two hours and our courier leaves at three.

10:10  Dan — I'm on it. I'll send you a PDF for approval in about twenty minutes.`]], [
    ["What needs to be corrected?", "A price", "A delivery address", "A telephone number", "A product name", "Khách vừa đổi giá ở trang ba."],
    ["What does Dan mean by “I'm on it”?", "He will handle the task.", "He is riding a bus.", "He has completed the delivery.", "He disagrees with the request.", "Đây là cách nói nhận xử lý một việc ngay."],
    ["What will Priya receive at about 10:30?", "A file to review", "A printed brochure", "A payment", "A courier receipt", "Lúc 10 giờ 10 Dan nói sẽ gửi PDF để duyệt sau khoảng 20 phút."]
  ]],
  ["Thông báo", [["Notice to tenants", `The east elevator will be inspected on Wednesday from 8:00 to 11:00 a.m. Please use the west elevator during this period. Deliveries of large furniture must be scheduled for the afternoon because the west elevator is too narrow. To arrange a delivery, call the building office at least one business day in advance.`]], [
    ["Why will one elevator be unavailable?", "An inspection is planned.", "A tenant is moving out.", "A power outage is expected.", "New doors are being installed.", "‘Will be inspected’ nghĩa là thang máy sẽ được kiểm tra."],
    ["Why are large deliveries restricted?", "One elevator has limited space.", "The office closes early.", "There are no loading spaces.", "The street is closed.", "Thang phía tây quá hẹp nên không chuyển được đồ lớn."],
    ["What must tenants do before a delivery?", "Contact the office in advance", "Reserve a parking space", "Pay an inspection fee", "Measure the hallway", "Cần gọi văn phòng tòa nhà trước ít nhất một ngày làm việc."]
  ]],
  ["Bài báo ngắn", [["Local market extends hours", `Starting next month, Union Market will stay open until 8 p.m. on Thursdays, two hours later than usual. The decision follows a survey in which many office workers said they could not reach the market before closing. The market will test the schedule for three months. If sales increase, the later closing time may become permanent.`]], [
    ["At what time does the market usually close on Thursdays?", "6 p.m.", "5 p.m.", "7 p.m.", "8 p.m.", "Giờ mới 8 giờ tối muộn hơn thường lệ 2 tiếng, suy ra giờ cũ là 6 giờ tối."],
    ["What led to the change?", "Feedback from potential shoppers", "A request from suppliers", "An increase in rent", "A new competitor", "Khảo sát cho thấy nhiều nhân viên văn phòng không kịp đến chợ."],
    ["What does “permanent” most nearly mean?", "Lasting", "Profitable", "Convenient", "Unexpected", "Nếu doanh số tăng, lịch thử nghiệm có thể được áp dụng lâu dài."]
  ]],
  ["Hai văn bản", [
    ["North Rail · Fare information", `Standard tickets cost $40 and can be changed for a $10 fee. Flexible tickets cost $55 and include one free change. All changes must be made at least two hours before departure. Meals are sold separately on all trains.`],
    ["Email to Customer Care", `I bought a flexible ticket for the 4 p.m. train to Marion this Friday. My meeting now ends at 5 p.m., so I would like to take the 6 p.m. train instead. I have not changed this ticket before. Can I keep my window seat?

Regards, Theo`]
  ], [
    ["What is included in a flexible ticket?", "One change at no extra cost", "A hot meal", "Unlimited changes", "A guaranteed window seat", "Bảng giá nêu rõ ‘one free change’."],
    ["Why is Theo contacting the company?", "His meeting schedule has changed.", "He missed his stop.", "He lost his ticket.", "His train was canceled.", "Cuộc họp nay kết thúc lúc 5 giờ, sau giờ tàu ban đầu."],
    ["How much should Theo pay to change his ticket in time?", "$0", "$10", "$40", "$55", "Email cho biết đây là lần đổi đầu với vé Flexible, nên phí đổi bằng 0."],
    ["What is the latest time Theo may request the change on Friday?", "2 p.m.", "3 p.m.", "4 p.m.", "5 p.m.", "Tàu gốc khởi hành lúc 4 giờ chiều. Quy định yêu cầu đổi trước ít nhất 2 giờ."],
    ["What additional information does Theo request?", "Whether he can retain his seat", "Whether a meal is available", "How to buy a ticket", "Where to find the station", "‘Keep my window seat’ là giữ lại vị trí cạnh cửa sổ."]
  ]]
];

export const readingGroups = [
  ...sentences.map(row => ({ part: 5, title: "Hoàn thành câu", rows: [row] })),
  ...completion.map(([title, heading, body, gaps]) => ({ part: 6, title, docs: [[heading, body]],
    rows: gaps.map((row, i) => ["Chỗ trống [" + (i + 1) + "]", ...row]) })),
  ...passages.map(([title, docs, rows]) => ({ part: 7, title, docs, rows }))
];
