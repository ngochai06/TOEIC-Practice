// Each row grows from one keyword into the phrase and then the sentence used in the call.
import { guidedLessons } from "./guided-lessons.js";

function chain(word, ipa, type, meaning, phrase, gloss, sentence, translation) {
  return [
    { en: word, vi: meaning, kind: "Từ mới", ipa, type },
    { en: phrase, vi: gloss, kind: "Cụm từ" },
    { en: sentence, vi: translation, kind: "Câu hoàn chỉnh" }
  ];
}

const scenarios = [
  {
    id: "schedule", title: "Đổi lịch giao hàng", icon: "truck",
    situation: "Lễ tân đi tập huấn sáng thứ Năm. Bạn có thể nhận thiết bị từ 2 đến 4 giờ chiều thứ Sáu.",
    call: "Our driver can be there on Thursday morning. Will someone be available to receive the equipment?",
    reply: "I'm afraid our team has a training session on Thursday morning. Could we move the delivery to Friday afternoon, between two and four? Please confirm the new time.",
    rows: [
      chain("training", "ˈtreɪnɪŋ", "Danh từ", "việc đào tạo", "a training session", "một buổi tập huấn", "Our team has a training session on Thursday.", "Nhóm chúng tôi có một buổi tập huấn vào thứ Năm."),
      chain("delivery", "dɪˈlɪvəri", "Danh từ", "việc giao hàng", "move the delivery", "dời lịch giao hàng", "Could we move the delivery to Friday afternoon?", "Chúng ta có thể dời lịch giao hàng sang chiều thứ Sáu không?"),
      chain("confirm", "kənˈfɝm", "Động từ", "xác nhận", "confirm the new time", "xác nhận giờ mới", "Please confirm the new time.", "Vui lòng xác nhận giờ mới.")
    ]
  },
  {
    id: "customers", title: "Đổi sản phẩm bị hỏng", icon: "box",
    situation: "Đèn của khách bị hỏng khi giao. Bạn có thể gửi đèn mới miễn phí đến trước hoặc trong ngày thứ Tư nếu khách xác nhận địa chỉ.",
    call: "The lamp from order 742 arrived with a broken base. I need it by Wednesday. Can you help?",
    reply: "I'm sorry the lamp arrived damaged. We can arrange a replacement at no charge and deliver it by Wednesday. Could you confirm your delivery address?",
    rows: [
      chain("damaged", "ˈdæmɪdʒd", "Tính từ", "bị hỏng", "arrived damaged", "bị hỏng khi đến nơi", "I'm sorry the lamp arrived damaged.", "Tôi rất tiếc vì đèn bị hỏng khi đến nơi."),
      chain("replacement", "rɪˈpleɪsmənt", "Danh từ", "sản phẩm thay thế", "arrange a replacement", "thu xếp đổi sản phẩm", "We can arrange a replacement at no charge.", "Chúng tôi có thể thu xếp đổi sản phẩm miễn phí."),
      chain("address", "ˈædres", "Danh từ", "địa chỉ", "your delivery address", "địa chỉ giao hàng của bạn", "Could you confirm your delivery address?", "Bạn có thể xác nhận địa chỉ giao hàng không?")
    ]
  },
  {
    id: "deadlines", title: "Xin gia hạn báo cáo", icon: "chart",
    situation: "Đến trưa thứ Sáu bạn mới có số liệu cuối cùng. Bạn có thể gửi biểu đồ trước và hoàn tất báo cáo lúc 3 giờ cùng ngày.",
    call: "I need the report by noon on Friday to prepare for Monday's presentation. How is it coming along?",
    reply: "The final figures won't be ready until noon. Could I request an extension until three on Friday? I can send the completed charts by noon so you can start the slides.",
    rows: [
      chain("figures", "ˈfɪɡjɚz", "Danh từ số nhiều", "số liệu", "the final figures", "số liệu cuối cùng", "We're waiting for the final figures.", "Chúng tôi đang chờ số liệu cuối cùng."),
      chain("extension", "ɪkˈstenʃən", "Danh từ", "sự gia hạn", "request an extension", "xin gia hạn", "Could I request an extension until Friday afternoon?", "Tôi có thể xin gia hạn đến chiều thứ Sáu không?"),
      chain("charts", "tʃɑrts", "Danh từ số nhiều", "biểu đồ", "the completed charts", "các biểu đồ đã hoàn thành", "I can send the completed charts by noon.", "Tôi có thể gửi các biểu đồ đã hoàn thành chậm nhất vào buổi trưa.")
    ]
  },
  {
    id: "workshops", title: "Xác nhận buổi đào tạo", icon: "calendar",
    situation: "Nhóm bạn phải trực điện thoại vào chiều thứ Sáu. Hãy chọn buổi sáng thứ Năm và hỏi thêm về địa điểm.",
    call: "We can run the training on Thursday morning or Friday afternoon. Which session would your team prefer?",
    reply: "Thursday morning works best for our team because we have to cover calls on Friday. Could you confirm the room number?",
    rows: [
      chain("morning", "ˈmɔrnɪŋ", "Danh từ", "buổi sáng", "Thursday morning", "sáng thứ Năm", "Thursday morning works best for our team.", "Sáng thứ Năm phù hợp nhất với nhóm chúng tôi."),
      chain("calls", "kɔlz", "Danh từ số nhiều", "các cuộc gọi", "cover calls", "trực điện thoại", "We have to cover calls on Friday.", "Chúng tôi phải trực điện thoại vào thứ Sáu."),
      chain("room", "rum", "Danh từ", "phòng", "the room number", "số phòng", "Could you confirm the room number?", "Bạn có thể xác nhận số phòng không?")
    ]
  }
];

export const sentenceLessons = scenarios.map(({ rows, ...scenario }, index) => {
  const { email } = guidedLessons.find(lesson => lesson.id === scenario.id);
  return { ...scenario, email, index, items: rows.flat(), phrases: rows.map(row => row[1]) };
});
