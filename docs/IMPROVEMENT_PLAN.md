# Kế hoạch cải thiện TOEIC Practice Room

Thực hiện trên mã hiện có, dùng cơ sở dữ liệu tạm để kiểm thử. Giữ nguyên bản ghi người học và chờ phê duyệt triển khai.

- [x] Đọc cấu trúc ứng dụng, chạy bộ kiểm thử gốc và kiểm tra các trang khách trên Railway.
- [x] P0 · Tách lỗi đọc IndexedDB khỏi trạng thái phiên đăng nhập. Kiểm tra khả năng đọc dữ liệu cũ, thử lại và trạng thái khi dữ liệu chưa sẵn sàng.
- [x] P0 · Kiểm tra cách lưu nháp, đồng bộ tiến độ, cách ly tài khoản và giới hạn API AI.
- [x] P1 · Dùng thông tin đã ghi trong lịch sử, sổ lỗi và lịch ôn để giải thích gợi ý học. Giữ giới hạn buổi 5, 15 và 30 phút.
- [x] P1 · Đối chiếu định dạng ETS, đưa các dạng còn thiếu vào phòng luyện riêng và thêm khôi phục thi thử.
- [x] P1 · Kiểm tra hợp đồng phản hồi AI theo dữ liệu nguồn, lưu lỗi có thể luyện lại và ghi rõ giới hạn đo âm thanh.
- [x] P2 · Kiểm tra giao diện theo kích thước màn hình và viết hướng dẫn triển khai, khôi phục.
- [x] P0 · Dựng ảnh Docker, kiểm tra healthcheck và thử khởi động lại trên volume kiểm thử riêng.
- [x] P0 · Xóa dữ liệu học theo tài khoản sau xác nhận mật khẩu. Thu hồi phiên thiết bị cũ, tách vùng lưu và chặn hàng đợi cũ tải dữ liệu lên lại.
- [x] P0 · Giữ ngân sách AI chung, bổ sung hạn mức riêng theo tài khoản đã xác thực và hạn mức chung cho khách.
- [x] P1 · Lưu/sync tóm tắt nhiều phiên thi, kiểm thử toàn bộ số câu và đồng hồ bằng thời gian tăng tốc. Dùng câu đã bỏ trống để bổ sung lý do gợi ý luyện tập.
- [x] P1 · Mở lại khoảng ngắt ước tính từ tín hiệu, hiện tốc độ theo từ Azure nhận dạng khi đủ mốc thời gian, và thêm nhóm lỗi cùng ghi chú cách dùng cho các cụm từ phổ biến.

## Việc còn lại theo thứ tự

- [ ] **P0 · Xác nhận trên Railway staging.** Dùng tài khoản thử, bản sao SQLite phù hợp và secrets staging. Kiểm tra healthcheck, phục hồi snapshot và lỗi IndexedDB trên thiết bị từng gặp lỗi nếu lỗi xuất hiện lại. Duyệt triển khai riêng sau QA.
- [ ] **P0 · Lưu giữ bản sao và hạn mức.** Xác nhận thời hạn snapshot trên Railway và chính sách lưu dữ liệu của nhà cung cấp AI. Kiểm tra cách dọn thiết bị đang offline khi đăng nhập lại. Đo tải trước khi chọn hạn mức phân tán cho nhiều tiến trình.
- [ ] **P1 · Đánh giá Speaking và Writing.** Kiểm tra micro thật trên iOS Safari và Groq/Azure thật. Azure cho đoạn đọc dài/bài nói tự do cần adapter phù hợp. Đếm filler, lặp từ và tự sửa khi provider có dữ liệu xác thực. Xây tập bài mẫu có người chấm để hiệu chỉnh trước khi công bố điểm luyện ước lượng.
- [ ] **P1 · Đề thi và hồ sơ.** Chạy đủ hai đề theo thời gian thực với micro thật. Mở rộng ngân hàng ảnh/đề độc lập. Đồng bộ điểm tiếp tục đang làm giữa thiết bị cần quyết định lưu và quyền riêng tư cho audio. Mở rộng cá nhân hóa theo độ khó và bằng chứng nhất quán ở từng dạng câu.
- [ ] **P1 · Từ vựng và sổ lỗi.** Mở rộng ghi chú cách dùng ra ngoài 24 mục đầu tiên và lưu chuỗi sự kiện ôn theo từ. Bổ sung bài luyện từ nguồn âm thanh có căn cứ và kiểm tra cách gộp lỗi gần nghĩa. Hoàn thiện thẻ tương tác và đồng bộ kho cụm từ đã lưu từ báo/truyện.
- [ ] **P2 · Phân tích và trải nghiệm.** Mở rộng tổng kết theo nguồn dữ liệu, biểu đồ tiến bộ sau khi có đánh giá chuẩn hóa, hỗ trợ trình đọc màn hình và kiểm tra luồng bàn phím toàn diện. Thử thời lượng 5/15/30 phút với người học ở nhiều trình độ trước khi hiệu chỉnh các ước tính.

Các việc còn lại và tiêu chí nghiệm thu chi tiết được theo dõi trong [kiểm toán sản phẩm](PRODUCT_AUDIT.md). Kiểm thử tài khoản dùng dữ liệu cục bộ theo lựa chọn của chủ dự án.
