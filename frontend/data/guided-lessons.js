import { miniTests } from "./mini-tests.js";
import { vocabulary } from "./vocabulary.js";

const byTerm = new Map(vocabulary.map(item => [item.term, item]));

export function guidedVocabulary(entries) {
  return entries.map(([term, usage, usageExample]) => ({ ...byTerm.get(term), usage, usageExample }));
}

export const guidedLessons = [
  {
    id: "schedule", label: "Đổi lịch và xác nhận thời gian",
    email: {
      promptId: "w3",
      requirements: ["Giải thích vì sao không có người nhận hàng sáng thứ Năm.", "Đề xuất ngày và khung giờ khác, đủ cụ thể để nhà cung cấp sắp lịch.", "Hỏi rõ người nhận có xác nhận được lịch mới không."],
      vocabulary: [
        ["due to a scheduling conflict", "Dùng sau mệnh đề chính để nêu lý do trùng lịch. Thêm một chi tiết nếu đề yêu cầu giải thích cụ thể.", "No one will be at reception on Thursday morning due to a scheduling conflict with our staff training."],
        ["propose a new time", "Khi đổi lịch, nêu một khung giờ người nhận có thể đồng ý ngay. Dùng could + chủ ngữ + động từ nguyên mẫu để hỏi lịch sự.", "Could you deliver the equipment on Friday between 2 and 4 p.m. instead?"],
        ["please let me know", "Dùng please let me know + if/whether + mệnh đề để yêu cầu xác nhận. Sau if, đặt chủ ngữ trước động từ.", "Please let me know if that delivery window works for you."]
      ],
      sample: "Dear Ms. Patel,\n\nThank you for arranging the delivery. No one will be at reception on Thursday morning because our team will be attending a training session.\n\nCould you deliver the equipment on Friday between 2 and 4 p.m. instead? I will be at reception during that time. Please let me know if this window works for your team.\n\nBest regards,\nAlex Nguyen",
      annotation: "Đoạn đầu giải thích vì sao không nhận được hàng. Đoạn sau đề xuất một khung giờ, cho biết ai sẽ nhận và chốt bằng câu hỏi xác nhận.",
      correction: ["Please confirm if can you deliver on Friday.", "Please confirm whether you can deliver on Friday between 2 and 4 p.m.", "Câu hỏi gián tiếp dùng trật tự you can. Khung giờ cụ thể giúp người nhận xác nhận ngay."]
    },
    speaking: {
      type: "quick", promptId: "s15",
      vocabulary: [
        ["the earliest available time", "Dùng khi người nghe cần biết giờ trống sớm nhất. Theo sau bằng is và giờ cụ thể.", "The earliest available time I have is ten tomorrow morning."],
        ["would it be possible to", "Đề nghị lịch sự với would it be possible to + động từ nguyên mẫu.", "Would it be possible to meet tomorrow at ten?"],
        ["could you confirm", "Dùng trước if/whether hoặc một cụm danh từ để hỏi chốt lịch.", "Could you confirm whether ten works for you?"]
      ],
      sample: "I'm tied up this afternoon. Would it be possible to meet tomorrow at ten? If you need a decision today, please send me a short message. I'll read it after my meeting.",
      annotation: "Câu đầu trả lời đúng tình huống. Câu hai đưa giờ thay thế. Hai câu cuối thêm phương án hữu ích khi việc gấp. Khi nói, nhấn this afternoon, tomorrow at ten và today."
    }
  },
  {
    id: "customers", label: "Xử lý phản hồi của khách hàng",
    email: {
      promptId: "w5",
      requirements: ["Thừa nhận đèn của đơn 742 đến nơi trong tình trạng hư hỏng.", "Đề xuất một giải pháp đáp ứng nhu cầu có đèn trước hoặc trong ngày thứ Tư.", "Hỏi một thông tin cần thiết để thực hiện phương án."],
      vocabulary: [
        ["thank you for bringing this to our attention", "Dùng khi khách vừa báo một sai sót. Nhắc lại vấn đề cụ thể ngay sau lời cảm ơn.", "Thank you for bringing this to our attention. I'm sorry the lamp arrived damaged."],
        ["arrange a replacement", "Dùng với for + sản phẩm cần đổi. Nêu cách gửi và mốc đến để giải pháp đủ thông tin.", "We can arrange a replacement and have it delivered by Wednesday."],
        ["delivery address", "Hỏi địa chỉ giao hàng khi cần xác minh nơi gửi. Nếu có địa chỉ cũ, hỏi liệu có thể dùng lại không.", "Could you confirm the delivery address for the replacement?"]
      ],
      sample: "Dear Mr. Reed,\n\nThank you for bringing this to our attention. I'm sorry the lamp from order 742 arrived with a damaged base.\n\nWe can arrange a replacement at no charge and send it by express delivery so it arrives by Wednesday. Could you confirm whether we should use the delivery address from your original order?\n\nKind regards,\nAlex Nguyen",
      annotation: "Lời xin lỗi nhắc đúng đơn 742. Cách xử lý kèm chi phí và hạn giao. Câu hỏi cuối chỉ xin thông tin cần để gửi hàng.",
      correction: ["We will look into the matter soon.", "We can send a replacement at no charge so it arrives by Wednesday.", "Câu mới cho khách biết giải pháp, chi phí và thời điểm nhận hàng."]
    },
    speaking: {
      type: "opinion", promptId: "s12",
      vocabulary: [
        ["collect feedback", "Dùng collect feedback from + người góp ý hoặc about + vấn đề cần nhận xét. Feedback thường là danh từ không đếm được.", "Stores can collect feedback from customers after a purchase."],
        ["increase customer satisfaction", "Giải thích cơ chế dẫn đến hài lòng hơn, chẳng hạn thay đổi cách theo dõi giao hàng sau khi nhận phản hồi.", "Clear delivery updates can increase customer satisfaction."],
        ["a potential drawback", "Dùng để thừa nhận một hạn chế rồi đưa cách giảm hạn chế đó.", "A potential drawback is that frequent surveys can annoy customers."]
      ],
      sample: "I think businesses should ask for feedback regularly, but sending a survey after every purchase can be excessive. A short survey can help a store find problems that customers rarely report directly. For example, if several customers say they could not track their orders, the store can add a tracking link to the confirmation email. A potential drawback is that frequent surveys can annoy people who shop every week. I would send one short survey after a customer's first purchase and then ask again only occasionally.",
      annotation: "Lập trường có điều kiện ngay đầu. Lý do đi kèm ví dụ thay đổi cụ thể. Phần hạn chế dẫn đến chính sách gửi khảo sát rõ ràng."
    }
  },
  {
    id: "deadlines", label: "Xin gia hạn và cập nhật tiến độ",
    email: {
      promptId: "w6",
      requirements: ["Nêu lý do chưa thể hoàn thành bản báo cáo vào trưa thứ Sáu.", "Đề xuất hạn mới và vẫn cân nhắc buổi thuyết trình thứ Hai.", "Nêu một phần việc hữu ích có thể gửi trước hạn mới."],
      vocabulary: [
        ["request an extension", "Dùng request an extension until + mốc mới hoặc an extension of + khoảng thời gian cần thêm.", "I'd like to request an extension until 3 p.m. on Friday."],
        ["a brief update", "Dùng send/provide a brief update on + đầu việc. Nêu cả phần đã xong và thời điểm gửi.", "I can send a brief update on the charts by noon."],
        ["meet a deadline", "Dùng meet với nghĩa hoàn thành đúng hạn. Khi xin đổi hạn, nêu mốc nào vẫn sẽ đáp ứng được.", "This change will still allow us to meet the deadline for Monday's presentation."]
      ],
      sample: "Dear Ms. Ford,\n\nI'd like to request an extension until 3 p.m. on Friday for the data report. The finance team will receive the final sales figures at noon, so I need the afternoon to check them.\n\nI can send the completed charts by noon so you can start preparing the slides. The full report will still be ready before Monday's presentation. Please let me know if 3 p.m. works for you.\n\nBest regards,\nAlex Nguyen",
      annotation: "Câu đầu xin gia hạn và nêu hạn mới. Lý do gắn với thời điểm nhận số liệu. Đoạn sau cho thấy quản lý vẫn có biểu đồ để bắt đầu làm slide.",
      correction: ["I need more time until next week.", "Could I send the full report by 3 p.m. Friday? I can send the completed charts by noon.", "Đề xuất mốc cụ thể và giúp người nhận vẫn chuẩn bị kịp thuyết trình thứ Hai."]
    },
    speaking: {
      type: "opinion", promptId: "s8",
      vocabulary: [
        ["touch base", "Dùng trong trao đổi công việc tương đối thân mật. Mẫu thường gặp là touch base with someone about something.", "I'd touch base with the project manager about the change."],
        ["a prompt response", "Prompt ở đây nghĩa là nhanh chóng. Nêu vì sao cần phản hồi nhanh và việc nào đang bị chặn.", "A quick call is more likely to get a prompt response when the deadline is close."],
        ["in my experience", "Dùng để giới thiệu một quan sát cá nhân. Nối tiếp bằng một ví dụ có bối cảnh.", "In my experience, a quick call can prevent a long exchange of emails."]
      ],
      sample: "I would make a quick call when I need a prompt response. In my experience, it helps when someone else is waiting for a decision. For example, a supplier once asked me to confirm the delivery address before noon. I called my coworker, checked the address in less than a minute, and replied before the deadline. I would still send a short email afterward if we needed a written record of the decision.",
      annotation: "Mở bằng lựa chọn gọi điện. Ví dụ có người liên quan, hạn trước trưa và kết quả. Câu cuối cho biết khi nào email vẫn hữu ích."
    }
  },
  {
    id: "workshops", label: "Xác nhận thông tin buổi đào tạo",
    email: {
      promptId: "w11",
      requirements: ["Chọn sáng thứ Năm hoặc chiều thứ Sáu.", "Giải thích một ràng buộc về lịch có liên quan đến lựa chọn.", "Hỏi một chi tiết thiết thực như phòng, dụng cụ hoặc giờ bắt đầu."],
      vocabulary: [
        ["I am writing to confirm", "Dùng ở mở đầu nếu mục đích chính là xác nhận. Thêm danh từ hoặc mệnh đề that có ngày và giờ rõ ràng.", "I am writing to confirm that Thursday morning works for our team."],
        ["confirm the revised date", "Revised date nhấn mạnh lịch đã thay đổi. Nêu thứ hoặc ngày cụ thể để tránh nhầm với lịch cũ.", "Could you confirm the revised date in the calendar invitation?"],
        ["provide further details", "Dùng provide further details about + chủ đề. Hỏi một chi tiết có ích để người nhận dễ trả lời.", "Could you provide further details about where we should meet?"]
      ],
      sample: "Dear Avery,\n\nI am writing to confirm that Thursday morning works best for our team. Our customer support staff need to cover calls on Friday afternoon, so they won't be able to attend then.\n\nCould you let us know whether Thursday's session will still be held in Room 203? I can let the team know once the room is confirmed.\n\nBest regards,\nAlex Nguyen",
      annotation: "Email chốt buổi sáng thứ Năm trước, giải thích xung đột ca trực rồi hỏi đúng một chi tiết về phòng. Người điều phối có thể trả lời trong một lần.",
      correction: ["I confirm Thursday and I want to know more information.", "Thursday morning works for our team. Could you confirm whether the session is still in Room 203?", "Câu mới có buổi cụ thể và một câu hỏi mà người tổ chức có thể trả lời trực tiếp."]
    },
    speaking: {
      type: "aloud", promptId: "s18",
      vocabulary: [
        ["registration deadline", "Phân biệt lúc mở đăng ký với hạn chót. Khi đọc thông báo, nhấn ngày hoặc giờ hạn chót.", "The registration deadline is Friday at five."],
        ["be held in", "Dùng với phòng hoặc không gian tổ chức. Khi đọc lịch, giữ liền cụm will be held in rồi nhấn tên phòng.", "The morning session will be held in Room Two Twelve."],
        ["according to the schedule", "Dùng khi trả lời dựa trên lịch có sẵn. Đọc liền cụm mở đầu rồi ngắt nhẹ trước thông tin chính.", "According to the schedule, the afternoon session starts at two." ]
      ],
      annotation: "Nhấn April eighth, before Friday và tên hai phòng. Ngắt nhẹ sau câu thứ hai và khi chuyển sang thông tin buổi chiều. Đọc đủ số phòng và âm cuối của từ khóa."
    }
  }
];

const dayMs = 86400000;

export function dailySession(date = new Date(Date.now())) {
  const calendar = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (calendar - Date.UTC(2026, 11, 7)) / dayMs;
  const index = ((offset % guidedLessons.length) + guidedLessons.length) % guidedLessons.length;
  const lesson = guidedLessons[index];
  return {
    date: new Date(calendar).toISOString().slice(0, 10),
    lesson,
    words: guidedVocabulary([...lesson.email.vocabulary, ...lesson.speaking.vocabulary])
  };
}

export const speakingGuides = {
  quick: {
    label: "Câu 5–7 · Trả lời câu hỏi",
    time: "3 giây chuẩn bị mỗi câu · 15 giây cho câu 5–6 và 30 giây cho câu 7",
    goal: "Trả lời đúng trọng tâm, đủ từng phần đề hỏi và phát âm rõ để người nghe hiểu ngay.",
    steps: [
      ["Bắt đúng từ để hỏi", "Where và when cần địa điểm hoặc thời gian cụ thể. Which cần một lựa chọn. Nếu có Why, thêm lý do."],
      ["Đưa đáp án trước", "Nói câu trả lời ngay ở câu đầu. Với câu ngắn, thêm một chi tiết trực tiếp thay vì mở bài dài."],
      ["Dùng thời gian bổ sung đúng chỗ", "Ở câu 30 giây, thêm một lý do, ví dụ hoặc phương án thay thế tùy yêu cầu."]
    ],
    promptId: "s15",
    vocabulary: guidedLessons[0].speaking.vocabulary,
    annotation: "Nói rõ là bạn không rảnh, đề xuất giờ thay thế rồi cho biết người nghe có thể làm gì nếu việc gấp.",
    correction: ["Maybe later. I'm busy.", "I'm unavailable this afternoon. Would it be possible to meet tomorrow at ten?", "Câu mới đưa ra giờ cụ thể để đồng nghiệp có thể trả lời ngay."],
    checks: ["Tôi trả lời đúng loại thông tin đề hỏi.", "Tôi nêu đủ các phần của câu hỏi và một chi tiết phù hợp.", "Tôi nói rõ thời điểm, con số hoặc từ khóa quan trọng."]
  },
  opinion: {
    label: "Câu 11 · Nêu ý kiến",
    time: "45 giây chuẩn bị · 60 giây nói",
    goal: "Hướng tới mức 5/5 của dạng này bằng một lập trường rõ, lý do có phát triển, ví dụ cụ thể và lời nói dễ hiểu, có nhịp.",
    steps: [
      ["Chốt ý trong phần chuẩn bị", "Ghi lựa chọn, một hoặc hai lý do và một ví dụ. Ghi từ khóa để có thể nói tự nhiên."],
      ["Mở bằng lập trường", "Trả lời thẳng trong câu đầu. Sau mỗi lý do, nói thêm vì sao nó quan trọng hoặc đưa một tình huống minh họa."],
      ["Kết trong thời gian còn lại", "Dùng một câu chốt gắn với lập trường. Ngắt nhẹ giữa các ý và nhấn từ mang thông tin."]
    ],
    promptId: "s12",
    vocabulary: guidedLessons[1].speaking.vocabulary,
    sample: guidedLessons[1].speaking.sample,
    annotation: guidedLessons[1].speaking.annotation,
    correction: ["I agree because it is very good and very useful.", "I would ask for feedback after a first purchase because it can reveal problems with delivery.", "Nêu lựa chọn cụ thể và nối lý do với một vấn đề người nghe hình dung được."],
    checks: ["Tôi nêu rõ lựa chọn hay quan điểm ngay đầu.", "Tôi giải thích lý do và đưa một ví dụ có chi tiết.", "Các ý nối với nhau, có ngắt nghỉ và nằm trong 60 giây."]
  },
  aloud: {
    label: "Câu 1–2 · Đọc thành tiếng",
    time: "45 giây chuẩn bị · 45 giây đọc",
    goal: "Mức cao ở phần đọc yêu cầu phát âm dễ hiểu cùng cách nhấn, ngắt nghỉ và lên xuống giọng phù hợp với văn bản.",
    steps: [
      ["Nhìn trước các cụm khó", "Tìm tên riêng, ngày, số phòng và từ dài. Tập đọc riêng các cụm này trong thời gian chuẩn bị."],
      ["Ngắt theo nhóm ý", "Dừng ngắn ở dấu phẩy và rõ hơn ở dấu chấm. Giữ liền các cụm như will be held in Room 212."],
      ["Nhấn thông tin chính", "Nhấn từ chỉ giờ, địa điểm và yêu cầu. Giữ nhịp đều để đọc hết văn bản với âm cuối rõ."]
    ],
    promptId: "s18",
    vocabulary: guidedLessons[3].speaking.vocabulary,
    annotation: guidedLessons[3].speaking.annotation,
    correction: ["The MORNING / session WILL / be HELD / in ROOM / Two Twelve.", "The morning session will be held in / Room Two Twelve.", "Đọc theo nhóm có nghĩa. Dấu / đánh dấu một chỗ ngắt nhẹ và Room Two Twelve là thông tin cần nhấn."],
    checks: ["Tôi đọc đủ câu, ngày và số phòng theo văn bản.", "Tôi ngắt theo nhóm ý và nhấn thông tin chính.", "Tôi giữ tốc độ đều, âm cuối rõ và hoàn thành trong 45 giây."]
  },
  picture: {
    label: "Câu 3–4 · Mô tả ảnh",
    time: "45 giây chuẩn bị · 30 giây nói",
    goal: "Nêu các chi tiết nhìn thấy theo thứ tự dễ theo dõi, dùng từ chỉ vị trí và cấu trúc mô tả hành động rõ ràng.",
    steps: [
      ["Mở bằng bối cảnh", "Nói ảnh chụp ở đâu nếu có căn cứ hoặc bắt đầu bằng The picture shows…"],
      ["Mô tả hai chi tiết chính", "Chọn hai người hoặc vật nổi bật. Dùng be + V-ing cho hành động đang diễn ra."],
      ["Thêm một vị trí hoặc chi tiết nền", "Dùng on the left, next to hoặc in the background giúp người nghe hình dung bố cục."]
    ],
    miniTask: miniTests.find(set => set.id === "speaking").questions[1],
    vocabulary: [
      ["side by side", "Dùng để tả hai người hoặc vật ở cạnh nhau.", "Two coworkers are standing side by side at the counter."],
      ["be stacked on", "Đổi be thành is hoặc are theo chủ ngữ, rồi nêu bề mặt đặt đồ.", "Several boxes are stacked on metal shelves."]
    ],
    annotation: "Bài mẫu đi từ bối cảnh chung đến người bên trái, người bên phải rồi chi tiết phía sau. Các hành động và vị trí đều có thể đối chiếu với ảnh.",
    correction: ["The woman stands and the man open a box.", "The woman is checking a clipboard while the man is opening a box.", "Hiện tại tiếp diễn và chi tiết clipboard mô tả chính xác việc đang diễn ra."],
    checks: ["Tôi mở đầu bằng một câu tóm tắt cảnh trong ảnh.", "Tôi nêu hai chi tiết quan sát được và ít nhất một vị trí.", "Tôi dùng cấu trúc tả hành động rõ và dừng đúng giờ."]
  },
  information: {
    label: "Câu 8–10 · Trả lời theo thông tin cho sẵn",
    time: "45 giây đọc thông tin · 3 giây chuẩn bị mỗi câu · trả lời 15 hoặc 30 giây",
    goal: "Tra đúng dòng dữ liệu và truyền đạt chính xác giờ, địa điểm, điều kiện hoặc các mục mà câu hỏi yêu cầu.",
    steps: [
      ["Quét tài liệu trước", "Xác định tiêu đề, các cột giờ, tên hoạt động và địa điểm. Chú ý sự kiện bị thay đổi hoặc hủy."],
      ["Khoanh thông tin cần trả lời", "Nếu người hỏi đến 10:30, tìm hoạt động sau giờ đó và trước mốc giới hạn trong câu hỏi."],
      ["Đọc đúng chi tiết", "Nêu tên hoạt động cùng giờ và phòng, tùy câu hỏi. Nếu cần sửa thông tin, đưa dữ kiện đúng ngay."]
    ],
    miniTask: miniTests.find(set => set.id === "speaking").questions[3],
    vocabulary: [
      ["according to the schedule", "Dùng để dẫn thông tin từ lịch. Sau đó nói dữ kiện mà người nghe cần.", "According to the schedule, the Customer Service workshop starts at eleven thirty."],
      ["be held in", "Dùng khi chỉ phòng hoặc không gian tổ chức. Với sự kiện trong tương lai, dùng will be held in.", "The workshop will be held in Room 106."]
    ],
    annotation: "Người hỏi đến sau 10:30. Bài mẫu tìm đúng buổi 11:30 trước bữa trưa, rồi nói chính xác tên hoạt động và số phòng.",
    correction: ["There's a workshop at ten in Room 204.", "You can attend Customer Service at eleven thirty in Room 106.", "Buổi 10 giờ đã bắt đầu khi người hỏi đến. Đọc lại mốc 10:30 trước khi chọn mục."],
    checks: ["Tôi dùng đúng tên hoạt động, giờ và phòng từ dữ liệu.", "Tôi đã xét điều kiện trong câu hỏi, chẳng hạn giờ đến hoặc trước bữa trưa.", "Tôi đọc số liệu rõ ràng và trả lời đủ phần được hỏi."]
  }
};
