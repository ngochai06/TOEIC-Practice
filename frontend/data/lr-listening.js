// Original drills. The first choice is the key; the session shuffles choices before display.
const pictures = [
  ["office-supply-room", "Kho vật tư", "A man is looking into a cardboard box.", "A woman is hanging a picture on the wall.", "Some shelves are being dismantled.", "Both workers are wearing gloves.", "Người đàn ông đang nhìn vào thùng carton mở trên bàn. Người phụ nữ cầm bảng kẹp."],
  ["news-library", "Quầy cho mượn", "A power tool is lying in an open case.", "A woman is putting a drill on a shelf.", "All the lockers are empty.", "A man is carrying a ladder.", "Máy khoan nằm trong hộp đang mở. Lưu ý ‘case’ ở đây nghĩa là hộp đựng."],
  ["news-highline", "Trong thành phố", "People are walking beside a planted area.", "A train is pulling into a station.", "A worker is cutting down a tree.", "Several bicycles are parked against a railing.", "Người đi bộ ở cạnh dải cây xanh. Có đường ray nhưng không có tàu đang đến."],
  ["news-repair", "Góc sửa chữa", "Two people are working on a lamp together.", "Some lamps are being packed for shipping.", "A man is installing a ceiling fan.", "A woman is cleaning a window.", "Hai người đang cùng sửa đèn bàn. Chụp đèn được tháo ra đặt bên cạnh."],
  ["study-desk", "Bàn học", "A pair of headphones has been placed near some cards.", "Several books are stacked on a chair.", "Someone is writing a note.", "The cards are in a drawer.", "Tai nghe đặt gần các tấm thẻ. ‘Has been placed’ diễn tả trạng thái sau khi đồ vật được đặt xuống."],
  ["museum", "Trong bảo tàng", "A light is being directed at a display case.", "A visitor is winding a clock.", "A glass cabinet is being moved.", "A woman is sweeping the floor.", "Nhân vật đang chiếu đèn vào tủ trưng bày. Đồng hồ ở phía sau, không ai lên dây cót."],
  ["dock", "Khu bốc dỡ", "A ramp has been lowered to the floor.", "Workers are stacking chairs.", "All the doors of the vehicle are closed.", "Plants are being removed from a cart.", "Cầu dẫn từ khoang hàng đã hạ xuống sàn. Phân biệt trạng thái đã hạ với hành động đang dỡ cây."],
  ["orbit", "Phòng trồng cây", "Plants are growing beneath a light.", "The window is being washed.", "A person is watering a tree outside.", "A robot is closing a curtain.", "Các cây mọc bên dưới đèn chiếu. ‘Beneath’ đồng nghĩa với ‘under’."]
];

const responses = [
  ["Where should I leave these invoices?", "In the tray next to the printer.", "I left about five.", "We ordered twelve.", "Where hỏi nơi để hóa đơn. ‘Left’ trong câu nhiễu chỉ việc rời đi."],
  ["Who ordered the new chairs?", "I think the office manager did.", "They are very comfortable.", "In alphabetical order.", "Who hỏi người đặt ghế. ‘Did’ thay cho ‘ordered the new chairs’."],
  ["Would you rather take a taxi or walk?", "It's only two blocks from here.", "I took a photo.", "He works in accounting.", "Câu trả lời gián tiếp nghiêng về đi bộ vì chỉ cách hai dãy nhà."],
  ["Didn't you send the proposal yesterday?", "I'm still waiting for approval.", "At the post office on King Street.", "It's a very sunny day.", "Đang chờ phê duyệt giải thích vì sao chưa gửi đề xuất."],
  ["How often does the shuttle run?", "Every twenty minutes.", "It takes about an hour.", "About two kilometers.", "How often hỏi tần suất, khác với thời gian đi và khoảng cách."],
  ["Why was the staff meeting postponed?", "The director's flight was delayed.", "In the conference room.", "For nearly two hours.", "Chuyến bay trễ là nguyên nhân phải hoãn họp."],
  ["Could you look over my report?", "Sure, as soon as I finish this call.", "It's a nice view.", "I reported it last year.", "‘Look over’ là xem lại. Người nghe đồng ý sau khi gọi điện xong."],
  ["When is the rental agreement due?", "Let me check the contract.", "We rented a van.", "Near the entrance.", "Người nghe cần xem hợp đồng mới xác nhận được hạn chót."],
  ["The copier is out of paper again.", "I'll get another pack.", "I sent a copy yesterday.", "It starts at nine.", "Đây là lời thông báo vấn đề. Lấy thêm giấy là phản hồi phù hợp."],
  ["How did you hear about this vacancy?", "A former colleague told me.", "Yes, the room is vacant.", "The volume is too low.", "Người hỏi muốn biết nguồn tin về vị trí tuyển dụng, không hỏi âm lượng."],
  ["Do we need to reserve a table?", "They only accept walk-ins.", "The table is wooden.", "He serves lunch at home.", "‘Walk-ins’ là khách tới trực tiếp. Quán không nhận đặt bàn."],
  ["Whose laptop is this?", "It belongs to the new intern.", "It's on the desk.", "I bought a new bag.", "Whose hỏi chủ sở hữu. ‘Belongs to’ nghĩa là thuộc về."],
  ["The delivery hasn't arrived yet, has it?", "I just signed for it downstairs.", "Yes, the driver has a license.", "We live nearby.", "Người nói vừa ký nhận hàng ở tầng dưới, nghĩa là hàng đã tới."],
  ["How much will the repairs cost?", "We haven't received an estimate yet.", "He fixed it with a wrench.", "On the top shelf.", "Chưa có báo giá nên chưa thể nói chi phí sửa chữa."],
  ["Which entrance is open after six?", "Use the one facing the parking lot.", "Six tickets, please.", "The event was entertaining.", "‘The one’ thay cho lối vào, được xác định bằng hướng nhìn ra bãi xe."],
  ["Would you mind closing the blinds?", "Not at all.", "I bought a blindfold.", "The bank closes at four.", "‘Not at all’ nghĩa là không phiền, tức đồng ý kéo rèm."],
  ["Is the workshop online or in person?", "I'll forward you the meeting link.", "I like working here.", "The shop sells clothes.", "Đường dẫn cuộc họp cho biết buổi học diễn ra trực tuyến."],
  ["Have you tried the new cafeteria?", "I usually bring my own lunch.", "It was built with steel.", "Two coffees to go, please.", "Thói quen mang cơm là lời đáp gián tiếp cho câu hỏi đã thử nhà ăn chưa."],
  ["Why don't we move the display closer to the door?", "That should attract more customers.", "I moved here in July.", "The doors are made of glass.", "‘Why don't we’ là lời đề nghị. Người nghe đồng tình vì vị trí mới sẽ thu hút khách."],
  ["Can I borrow your stapler for a minute?", "It's in my top drawer.", "The stairs are on the left.", "For about a month.", "Chỉ vị trí chiếc dập ghim là cách đồng ý cho mượn."]
];

const conversations = [
  ["Đến văn phòng", [
    "Hi, I'm here to see Ms. Park in purchasing. We have a ten o'clock appointment.",
    "She's still in a budget meeting. Would you like to wait in the lobby?",
    "Actually, I need to print a revised price list first.",
    "You can use the printer in the business center, just past the elevators."
  ], [
    ["Who does the visitor want to meet?", "A purchasing employee", "A hotel manager", "A technician", "A security officer", "Khách hẹn gặp Ms. Park ở bộ phận thu mua (purchasing)."],
    ["Why is Ms. Park unavailable?", "She is attending a meeting.", "Her train is late.", "She is out for lunch.", "She is visiting a supplier.", "Cụm ‘still in a budget meeting’ cho biết cuộc họp ngân sách chưa kết thúc."],
    ["What will the visitor most likely do next?", "Print a document", "Reserve a room", "Pay an invoice", "Repair a machine", "Khách muốn in bảng giá đã chỉnh sửa trước khi gặp đối tác."]
  ]],
  ["Đơn đặt hàng", [
    "I ordered forty blue folders, but the box we received contains green ones.",
    "I'm sorry. The blue ones are out of stock until Friday. Can you wait?",
    "Our conference starts tomorrow. Do you have any gray folders?",
    "Yes. I'll send forty by courier this afternoon at no extra charge."
  ], [
    ["What is wrong with the delivery?", "The color is incorrect.", "The quantity is too small.", "The package is damaged.", "The invoice is missing.", "Đặt màu xanh dương nhưng nhận màu xanh lá."],
    ["Why can't the customer wait until Friday?", "An event begins tomorrow.", "A store is closing.", "A courier is on vacation.", "An order has been canceled.", "Hội nghị bắt đầu ngày mai nên cần bìa hồ sơ sớm."],
    ["What does the supplier offer?", "Free delivery of an alternative", "Tickets to a conference", "A full refund", "A discount on a future order", "Nhà cung cấp gửi bìa xám thay thế và không tính phí giao thêm."]
  ]],
  ["Ca làm việc", [
    "Luis, could you cover my shift on Saturday morning? I have a dentist appointment.",
    "I have a class until ten, but I could take over at ten thirty.",
    "That's fine. I'll ask Nina to open the shop at eight.",
    "Great. Please update the schedule before you leave today."
  ], [
    ["What does the first speaker request?", "Help covering a shift", "A dental referral", "A training course", "Directions to a shop", "‘Cover my shift’ là làm thay ca."],
    ["When can Luis start work?", "At 10:30", "At 8:00", "At 10:00", "At 11:30", "Lớp học kết thúc lúc 10 giờ nhưng Luis chỉ có thể bắt đầu lúc 10 giờ 30."],
    ["What does Luis ask the other speaker to do?", "Revise a schedule", "Buy supplies", "Call a dentist", "Open the shop early", "Câu cuối yêu cầu cập nhật lịch trước khi ra về."]
  ]],
  ["Chuyến công tác", [
    "Our flight to Denver leaves at seven tomorrow morning. Have you booked a taxi?",
    "I thought we could take the airport train, but the first one doesn't leave until six.",
    "That's cutting it too close. Let's share a cab.",
    "All right. I'll arrange a pickup at your building at five."
  ], [
    ["Where are the speakers going tomorrow morning?", "To an airport", "To a factory", "To a museum", "To a hospital", "Họ bàn về chuyến bay và cách đến sân bay."],
    ["What does the speaker mean by saying “That's cutting it too close”?", "There may not be enough time.", "A ticket costs too much.", "The station is nearby.", "There are too many suitcases.", "Tàu đầu tiên khởi hành chỉ một giờ trước chuyến bay nên rất dễ trễ."],
    ["What will the second speaker arrange?", "A taxi at five", "A train at six", "A flight at five", "A hotel at seven", "‘Cab’ và ‘taxi’ đồng nghĩa. Xe sẽ đón lúc năm giờ."]
  ]],
  ["Sự kiện cộng đồng", [
    "The weather report says it will rain during our outdoor book sale.",
    "We could use the library basement, but the tables won't fit through the door.",
    "The school gym is available. I spoke to the principal this morning.",
    "Perfect. I'll change the address on the website and send a note to the volunteers."
  ], [
    ["What prompted this discussion?", "A weather forecast", "A broken door", "A missing delivery", "A new school policy", "Dự báo trời mưa khiến họ phải đổi địa điểm bán sách."],
    ["Where will the sale most likely take place?", "In a school gym", "In a library basement", "In a park", "In a bookstore", "Bàn không lọt cửa tầng hầm, nên họ chọn nhà thể chất của trường."],
    ["Who will receive a message?", "Volunteers", "Teachers", "Authors", "Suppliers", "Người thứ hai sẽ gửi thông báo cho tình nguyện viên."]
  ]],
  ["Tại khách sạn", [
    "I checked out of room three twelve this morning and left my charger on the desk.",
    "Housekeeping found a white charger. Are you still in town?",
    "No, I'm back in Boston. Could you mail it to my office?",
    "Of course. Please email us your address and we'll send it tomorrow."
  ], [
    ["Why is the guest calling?", "To recover a lost item", "To extend a stay", "To order breakfast", "To dispute a bill", "Khách để quên bộ sạc khi trả phòng."],
    ["Where is the guest now?", "In Boston", "In the hotel lobby", "In room 312", "At a post office", "Khách nói ‘I'm back in Boston’."],
    ["What information does the hotel need?", "A mailing address", "A reservation code", "A room number", "A flight number", "Khách sạn cần địa chỉ gửi đồ, còn số phòng đã được cung cấp."]
  ]]
];

const talks = [
  ["Thông báo nhà ga", "Attention, passengers for Lake City. The eight fifteen express will depart from platform five instead of platform two due to maintenance work. The departure time remains unchanged. If you need help with luggage, please speak to an attendant wearing a yellow vest.", [
    ["Who is the announcement for?", "Train passengers", "Hotel guests", "Bus drivers", "Construction workers", "Các từ ‘express’ và ‘platform’ chỉ bối cảnh nhà ga."],
    ["What has changed?", "The departure platform", "The departure time", "The destination", "The ticket price", "Đổi từ sân ga 2 sang 5, giờ đi vẫn giữ nguyên."],
    ["How can listeners get help with their bags?", "Find someone in a yellow vest", "Call a customer hotline", "Visit a ticket office", "Go to platform two", "Nhân viên hỗ trợ hành lý mặc áo ghi lê vàng."]
  ]],
  ["Tin nhắn thoại", "Hello, Ms. Li. This is Omar at Parkside Dental. Your appointment on Monday has been moved to the clinic on Hill Street because we're replacing the floors at our main office. You can park behind the pharmacy for free. Please call before Friday to confirm that the location works for you.", [
    ["Where does Omar work?", "At a dental clinic", "At a pharmacy", "At a parking garage", "At a flooring company", "Omar giới thiệu mình thuộc Parkside Dental."],
    ["Why is the appointment being moved?", "An office is being renovated.", "A dentist is ill.", "A patient is traveling.", "A parking lot is full.", "Sàn ở cơ sở chính đang được thay mới."],
    ["What should Ms. Li do before Friday?", "Confirm a location", "Pick up medicine", "Pay a parking fee", "Schedule a checkup", "Khách cần gọi xác nhận địa điểm mới phù hợp."]
  ]],
  ["Quảng cáo địa phương", "Looking for fresh vegetables without a trip to the market? Valley Farm delivers a seasonal produce box to your home every Tuesday. Join before June first and your first box is half price. Visit our website to see this week's selection and choose a box size.", [
    ["What is being advertised?", "A produce delivery service", "A cooking class", "A gardening tool", "A market tour", "‘Seasonal produce box’ là hộp nông sản theo mùa giao tận nhà."],
    ["How often are boxes delivered?", "Once a week", "Every day", "Twice a month", "Once a month", "‘Every Tuesday’ nghĩa là mỗi thứ Ba, tức một lần mỗi tuần."],
    ["What do early subscribers receive?", "A discount on the first box", "A free cookbook", "Extra vegetables each month", "A free annual membership", "Ưu đãi nửa giá chỉ áp dụng cho hộp đầu tiên."]
  ]],
  ["Tham quan nhà máy", "Welcome to our chocolate factory. Before we enter the production area, please put on a hairnet from the basket by the door. Photography is allowed in the lobby only. At the end of the tour, our chef will show you how to decorate a chocolate bar, and you can take yours home.", [
    ["Who is most likely speaking?", "A tour guide", "A news reporter", "A photographer", "A grocery cashier", "Người nói đón khách và hướng dẫn trình tự tham quan."],
    ["What must listeners do first?", "Cover their hair", "Check their bags", "Taste a product", "Buy a ticket", "Khách phải đội lưới trùm tóc trước khi vào khu sản xuất."],
    ["What will the chef demonstrate?", "How to decorate chocolate", "How to weigh ingredients", "How to package a gift", "How to clean a machine", "Đầu bếp sẽ hướng dẫn trang trí thanh sô-cô-la ở cuối chuyến đi."]
  ]],
  ["Họp đầu tuần", "Thanks for coming in early. Online orders have doubled since we launched our spring campaign. To keep up, we're hiring three temporary packers next week. In the meantime, please spend the last hour of each shift helping the shipping team. You'll find updated packing instructions on the notice board.", [
    ["What has caused an increase in orders?", "A marketing campaign", "A new store", "A shipping discount", "An employee referral", "Đơn hàng tăng gấp đôi sau chiến dịch mùa xuân."],
    ["What will happen next week?", "Temporary staff will join.", "The office will move.", "A campaign will end.", "The staff will take a test.", "Ba nhân viên đóng gói thời vụ sẽ được tuyển."],
    ["Where are the revised instructions?", "On a notice board", "On the company website", "In a handbook", "In an email", "‘Updated packing instructions’ được dán trên bảng thông báo."]
  ]],
  ["Bản tin giao thông", "This is your evening traffic update. A fallen tree has closed Oak Avenue between First Street and River Road. Crews expect to reopen the road by nine tonight. Drivers heading downtown should use Pine Street. City buses will follow their regular routes because the affected section has no bus stops or bus traffic.", [
    ["What has blocked Oak Avenue?", "A fallen tree", "A parade", "Road construction", "A stalled bus", "Cây đổ làm phong tỏa một đoạn Oak Avenue."],
    ["Which street is recommended for motorists?", "Pine Street", "First Street", "Oak Avenue", "River Road", "Người đi về trung tâm nên đi Pine Street."],
    ["What is said about buses?", "They will keep their usual routes.", "They will stop at nine.", "They will use a new station.", "They will run more frequently.", "‘Follow their regular routes’ là tiếp tục đi theo tuyến thường lệ."]
  ]]
];

export const listeningGroups = [
  ...pictures.map(([photo, title, ...row]) => ({ part: 1, title, photo, rows: [["Chọn mô tả đúng với hình.", ...row]] })),
  ...responses.map(([line, ...row]) => ({ part: 2, title: "Hỏi đáp", audio: [line], rows: [["Chọn lời đáp phù hợp nhất.", ...row]] })),
  ...conversations.map(([title, audio, rows]) => ({ part: 3, title, audio, rows })),
  ...talks.map(([title, line, rows]) => ({ part: 4, title, audio: [line], rows }))
];
