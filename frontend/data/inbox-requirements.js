import { guidedLessons } from "./guided-lessons.js";
import { themedWriting } from "./themed-prompts.js";

const themedRequirements = {
  schedules: ["Chọn và nêu ngày giờ bạn muốn.", "Giải thích vì sao giờ đó phù hợp.", "Hỏi rõ bạn cần đến phòng hoặc khu vực nào."],
  meetings: ["Đề xuất một mục cụ thể để thêm vào chương trình họp.", "Giải thích vì sao cả nhóm cần bàn mục đó.", "Đặt một câu hỏi về buổi họp."],
  correspondence: ["Nêu tên tệp hoặc thông tin đang thiếu.", "Nhờ người gửi gửi lại tệp.", "Nêu thời hạn bạn cần nhận được tệp."],
  recruitment: ["Chọn một trong hai khung giờ phỏng vấn.", "Xác nhận bạn sẽ tham gia bằng cách nào.", "Hỏi cần mang theo giấy tờ hoặc vật dụng gì."],
  training: ["Chọn một trong hai buổi đào tạo.", "Nêu kỹ năng cụ thể bạn muốn học.", "Hỏi một chi tiết để chuẩn bị cho buổi học."],
  service: ["Xác nhận vấn đề khách gặp phải.", "Đề xuất cách xử lý cụ thể.", "Hỏi một chi tiết cần để xử lý, chẳng hạn mã đơn."],
  orders: ["Chọn một trong hai phương án nhận hàng.", "Giải thích vì sao chọn phương án đó.", "Xác nhận số bìa kẹp tài liệu cần nhận."],
  shipping: ["Mô tả sự cố giao hàng.", "Cho biết vị trí nhận hàng chính xác.", "Đề nghị người gửi thực hiện một bước tiếp theo."],
  billing: ["Nêu vấn đề với hóa đơn.", "Cung cấp địa chỉ thanh toán đúng.", "Đề nghị gửi hóa đơn đã sửa."],
  "business-travel": ["Cung cấp ngày và giờ đến.", "Nêu số hành khách cần đặt chỗ.", "Hỏi vị trí đón xe."],
  events: ["Chọn vào danh sách chờ hoặc dự buổi thứ Hai.", "Giải thích lựa chọn bằng một lý do cụ thể.", "Hỏi một chi tiết về buổi hội thảo."],
  facilities: ["Giải thích việc đóng thang máy ảnh hưởng thế nào đến khách.", "Hỏi về lối đi hoặc thang máy thay thế.", "Cung cấp thời gian khách đến."],
  projects: ["Giải thích lý do nộp bản nháp muộn.", "Đề xuất thời điểm nộp mới, gồm ngày hoặc giờ.", "Nêu phần bạn có thể gửi trước."],
  technology: ["Mô tả lúc xảy ra lỗi khi tải tệp lên.", "Cung cấp kích thước tệp và nội dung thông báo lỗi.", "Hỏi cách khác để gửi báo cáo."],
  sales: ["Nêu mẫu bàn muốn mua.", "Cho biết số lượng cần mua.", "Hỏi báo giá đã bao gồm những dịch vụ nào."],
  "workplace-policy": ["Xin làm việc tại nhà và nói rõ ngày.", "Giải thích lý do thay đổi nơi làm việc.", "Cho biết đồng nghiệp có thể liên lạc với bạn bằng cách nào."],
  catering: ["Xác nhận tổng số suất ăn.", "Yêu cầu số suất chay theo đề.", "Hỏi giờ giao đồ ăn."]
};

export function inboxRequirements(prompt) {
  const guided = guidedLessons.find(lesson => lesson.email.promptId === prompt.id)?.email;
  if (guided) return guided.requirements;
  const original = themedWriting.find(item => item.kind === "email" && item.id === prompt.id && item.instruction === prompt.instruction);
  return themedRequirements[original?.themeId] ?? [prompt.instruction];
}
