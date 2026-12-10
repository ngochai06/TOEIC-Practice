export const stories = [
  {
    id: "suitcase", title: "Hai chiếc vali giống hệt nhau", english: "The red ribbon", place: "Sảnh khách sạn · 08:10",
    lines: [
      ["At ten past eight, Linh opened her suitcase in the hotel lobby and pulled out a chef’s jacket.", "Tám giờ mười, Linh mở vali ở sảnh khách sạn và lấy ra một chiếc áo đầu bếp."],
      ["Someone had picked up her navy suitcase by mistake. Hers had a red ribbon on the handle and a USB drive in the front pocket.", "Ai đó đã cầm nhầm chiếc vali xanh đậm của cô. Vali của Linh có ruy băng đỏ ở quai và một chiếc USB trong ngăn trước."],
      ["She could reschedule the meeting, but Maya, her client, had a train to catch at eleven.", "Cô có thể dời lịch họp, nhưng Maya, khách hàng của cô, phải bắt chuyến tàu lúc mười một giờ."],
      ["A luggage tag on the chef’s bag read “Minh Tran, Harbour Kitchen”. The clock above the front desk struck a quarter past eight.", "Trên thẻ hành lý của đầu bếp có ghi “Minh Tran, Harbour Kitchen”. Đồng hồ phía trên quầy lễ tân điểm tám giờ mười lăm."]
    ],
    words: [
      ["by mistake", "do nhầm lẫn", "I picked up your bag by mistake."],
      ["front pocket", "ngăn trước", "The USB drive is in the front pocket."],
      ["reschedule the meeting", "dời lịch họp", "Could we reschedule the meeting for 9:30?"],
      ["luggage tag", "thẻ hành lý", "The luggage tag has the owner's name on it."]
    ],
    paths: [
      { id: "desk", choice: "Nhờ lễ tân tìm vali", person: "Jo · Lễ tân", opening: ["What does your suitcase look like?", "Vali của bạn trông như thế nào?"], say: "Mô tả dấu hiệu nhận biết, nói thứ bạn cần lấy và nhờ Jo liên hệ chủ chiếc vali kia.", starter: "I think someone picked up my bag by mistake. Mine has…", follow: ["Where should we bring it when it turns up?", "Khi tìm được thì chúng tôi mang vali đến đâu?"],
        turn: ["Minh has your bag. He can bring it to reception at 9:15.", "Minh đang giữ vali của bạn. Anh có thể mang đến quầy lễ tân lúc 9:15."], to: "Maya Chen", subject: "A later start", email: "Explain the mix-up, suggest meeting at 9:30 instead of 9:00 and ask Maya to confirm the new time.",
        ending: ["9:30 works. I’ll meet you downstairs. Bring the red ribbon — I’d love to hear that story!", "9:30 được nhé. Tôi sẽ gặp bạn ở tầng dưới. Nhớ mang theo chiếc ruy băng đỏ nhé, tôi muốn nghe chuyện này!"] },
      { id: "client", choice: "Báo trước cho khách hàng", person: "Maya · Khách hàng", opening: ["We still have the room at nine. Can we make a start?", "Chúng ta vẫn có phòng lúc chín giờ. Mình bắt đầu được chứ?"], say: "Nói vì sao bạn chưa mở được slide, đề xuất phần có thể trình bày trước và hỏi ý Maya.", starter: "My slides are on a USB drive, but we could start with…", follow: ["Which part can we discuss without the slides?", "Chúng ta có thể bàn phần nào mà chưa cần slide?"],
        turn: ["Let’s start with your idea at nine. I can stay for the slides until ten.", "Chín giờ ta bắt đầu với ý tưởng của bạn. Tôi có thể ở lại xem slide đến mười giờ."], to: "Minh Tran", subject: "Could we exchange our bags?", email: "Tell Minh how to recognize your bag, arrange an exchange at reception before ten and ask him to confirm.",
        ending: ["I see the ribbon! I’ll leave your bag with Jo at nine and collect my jacket there.", "Tôi thấy chiếc ruy băng rồi! Chín giờ tôi sẽ gửi vali của bạn cho Jo và tới đó lấy áo."] }
    ]
  },
  {
    id: "tasting", title: "Chiếc ghế thứ mười ba", english: "One more seat", place: "Bếp Harbour · 12:20",
    lines: [
      ["After the meeting, Minh invited Linh to a tasting. Twelve little bowls stood in a circle around a pot of pumpkin soup.", "Sau cuộc họp, Minh mời Linh đến buổi thử món. Mười hai chiếc bát nhỏ xếp thành vòng tròn quanh nồi súp bí đỏ."],
      ["The guest list showed twelve names, but a woman at the door was holding a thirteenth invitation.", "Danh sách khách mời có mười hai tên, nhưng một phụ nữ ở cửa lại cầm tấm thiệp mời thứ mười ba."],
      ["Her invitation mentioned a vegetarian option. The soup on the table contained chicken stock.", "Thiệp của cô ấy có ghi lựa chọn món chay. Nồi súp trên bàn lại nấu bằng nước dùng gà."],
      ["Minh could make a fresh batch in twenty minutes. Next door, a quiet table was already set for two.", "Minh có thể nấu một mẻ mới trong hai mươi phút. Ngay phòng bên, một bàn yên tĩnh đã được dọn sẵn cho hai người."]
    ],
    words: [
      ["guest list", "danh sách khách mời", "Could you check the guest list?"],
      ["vegetarian option", "lựa chọn món chay", "We can offer a vegetarian option at 12:40."],
      ["chicken stock", "nước dùng gà", "This soup contains chicken stock."],
      ["a fresh batch", "một mẻ mới", "Minh is preparing a fresh batch of soup."]
    ],
    paths: [
      { id: "kitchen", choice: "Bàn phương án với Minh", person: "Minh · Đầu bếp", opening: ["We have one extra guest. What should I prepare?", "Chúng ta có thêm một khách. Tôi nên chuẩn bị gì?"], say: "Nêu nhu cầu của khách, giải thích vấn đề với súp và đề nghị một giờ có thể phục vụ.", starter: "Our guest needs a vegetarian option. Could you…", follow: ["What can we offer her while she waits?", "Ta có thể mời khách dùng gì trong lúc đợi?"],
        turn: ["I’ll have pumpkin soup with vegetable stock ready at 12:40. There’s bread on the side table.", "Súp bí đỏ dùng nước rau củ sẽ sẵn sàng lúc 12:40. Trên bàn phụ có bánh mì."], to: "Nora Bell", subject: "Your tasting dish", email: "Apologize to Nora for the wait, tell her what dish will be ready at 12:40 and ask whether this arrangement suits her.",
        ending: ["Pumpkin is my favourite. I’ll wait by the kitchen window so I can watch Minh work.", "Bí đỏ là món tôi thích. Tôi sẽ đợi bên cửa sổ nhà bếp để xem Minh nấu."] },
      { id: "guest", choice: "Ra cửa đón vị khách", person: "Nora · Khách mời", opening: ["Is this invitation for the wrong day?", "Có phải thiệp của tôi ghi nhầm ngày không?"], say: "Trấn an Nora rằng thiệp đúng ngày, mời cô sang bàn bên cạnh và hỏi cô có thể đợi món chay không.", starter: "You’re here on the right day. Would you mind…", follow: ["Can my colleague sit with me?", "Đồng nghiệp của tôi có thể ngồi cùng không?"],
        turn: ["My colleague and I can wait until 12:40. We’d love the table next door.", "Tôi và đồng nghiệp có thể đợi đến 12:40. Chúng tôi muốn ngồi bàn ở phòng bên."], to: "Jo Ellis", subject: "Two seats for the tasting", email: "Ask Jo to reserve the table next door for two, explain why Nora is waiting and confirm when her vegetarian dish will be ready.",
        ending: ["Table reserved. I’ll take two menus over there and tell Minh where to send the soup.", "Tôi đã giữ bàn. Tôi sẽ mang hai thực đơn sang và báo Minh mang súp đến đó."] }
    ]
  },
  {
    id: "launch", title: "Tấm biển quay ngược", english: "The sign points east", place: "Sảnh hội nghị · 16:35",
    lines: [
      ["An hour before the food fair, Linh spotted Nora carrying yesterday’s invitation and following a sign to the east entrance.", "Một giờ trước hội chợ ẩm thực, Linh thấy Nora cầm thiệp hôm qua và đi theo tấm biển chỉ về lối vào phía đông."],
      ["The east entrance was temporarily closed. The revised schedule listed the west hall, but the printed invitations still said east.", "Lối vào phía đông tạm đóng. Lịch đã cập nhật ghi sảnh phía tây, nhưng thiệp in vẫn ghi phía đông."],
      ["Jo had a mailing list. Minh had a trolley, a thick marker and the back of a very large menu.", "Jo có danh sách email. Minh có một chiếc xe đẩy, bút dạ nét to và mặt sau của một tờ thực đơn rất lớn."],
      ["They had fifteen minutes to reach the early guests. Linh asked Jo to confirm the new time before anyone sent a message.", "Họ có mười lăm phút để thông báo cho những khách đến sớm. Linh nhờ Jo xác nhận giờ mới trước khi ai đó gửi thông báo."]
    ],
    words: [
      ["east entrance", "lối vào phía đông", "The east entrance is closed today."],
      ["temporarily closed", "tạm thời đóng cửa", "This doorway is temporarily closed."],
      ["revised schedule", "lịch đã cập nhật", "Please check the revised schedule before you leave."],
      ["confirm the new time", "xác nhận giờ mới", "Could you confirm the new time before I email the guests?"]
    ],
    paths: [
      { id: "sign", choice: "Dẫn khách sang sảnh mới", person: "Nora · Khách đến sớm", opening: ["The door is locked. Have I missed the fair?", "Cửa khóa rồi. Tôi đến muộn hội chợ rồi à?"], say: "Trấn an Nora, giải thích vì sao cửa đóng và chỉ cô đến sảnh phía tây.", starter: "You haven’t missed it. The east entrance is…", follow: ["What should I tell the people behind me?", "Tôi nên nói gì với những người đang đi sau?"],
        turn: ["I’ll guide this group west. Jo says the doors open at 5:20 and the welcome talk starts at 5:35.", "Tôi sẽ dẫn nhóm này sang phía tây. Jo nói 5:20 mở cửa và 5:35 bắt đầu phát biểu chào mừng."], to: "Harbour volunteers", subject: "Please update the entrance signs", email: "Tell the volunteers which entrance is closed, where to send guests, and when the doors and the welcome talk start.",
        ending: ["Both signs now point west. The first guest through the doors is carrying a red ribbon on her bag.", "Cả hai biển đã chỉ về phía tây. Vị khách đầu tiên qua cửa có chiếc ruy băng đỏ trên quai túi."] },
      { id: "notify", choice: "Gọi Jo để báo toàn bộ khách", person: "Jo · Điều phối viên", opening: ["I can email the guests. Which details must I check first?", "Tôi có thể gửi email cho khách. Tôi cần kiểm tra những thông tin nào trước?"], say: "Nêu điểm mâu thuẫn giữa lịch và thiệp, hỏi Jo xác nhận sảnh mới và giờ mở cửa.", starter: "The revised schedule says west, but the invitations say…", follow: ["How will we reach guests who are already outside?", "Làm sao báo cho những khách đã đứng ngoài cửa?"],
        turn: ["West hall is correct. Doors open at 5:20. Minh will wait at the east entrance with a sign.", "Đúng là sảnh phía tây. Cửa mở lúc 5:20. Minh sẽ cầm biển đứng chờ ở lối phía đông."], to: "Harbour Fair guests", subject: "A change to your arrival instructions", email: "Explain the entrance change, give the opening time and tell guests arriving at the old entrance who can help.",
        ending: ["Nora replies from the west hall: “Found it! That menu makes a wonderful sign.” Minh bows as if he has just served dessert.", "Nora hồi âm từ sảnh phía tây: “Tìm thấy rồi! Tờ thực đơn làm biển chỉ dẫn thật tuyệt.” Minh cúi chào như vừa phục vụ xong món tráng miệng."] }
    ]
  }
];

export const storyPromptId = (story, path) => "story-" + story.id + "-" + path.id;
export function storyTask(story, path, mode, advanced = false) {
  const scene = story.lines.map(line => line[0]).join(" ");
  const title = story.title + " · " + path.choice;
  if (mode === "speaking") return { id: storyPromptId(story, path), title, text: scene,
    question: path.person + " — " + path.opening[0], instruction: "Bạn là " + (story.hero ?? "Linh") + ". " + path.say + (advanced ? " " + path.follow[0] : "") };
  return { id: storyPromptId(story, path), title, kind: "email", sender: story.hero ?? "Linh", subject: path.subject,
    message: "To: " + path.to + "\n" + scene + "\n" + path.turn[0], instruction: path.email };
}
