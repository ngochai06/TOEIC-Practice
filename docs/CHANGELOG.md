# Thay đổi TOEIC Practice Room

## Đợt tiếp theo · Kiểm thử Docker và bảo vệ dữ liệu

- **Docker.** Compose có healthcheck. Ảnh Linux chạy trong dự án kiểm thử và volume riêng. Có kịch bản tái hiện kiểm tra dữ liệu trước và sau khi khởi động lại.
- **Đồng bộ bản nháp.** Nạp lại ngay sau khi nhập vẫn giữ nội dung và đúng đoạn văn. Máy chủ phân biệt revision đến sai thứ tự của cùng trình duyệt với các bản chỉnh sửa thật sự đến từ hai thiết bị.
- **Quyền riêng tư.** Người dùng có thể xóa dữ liệu học sau khi xác nhận mật khẩu. Phiên thiết bị cũ bị thu hồi và các bản lưu cũ được loại khỏi vùng dữ liệu hiện hành. Khóa đăng nhập được giữ.
- **AI và âm thanh.** Hạn mức theo tài khoản xác thực/khách bổ sung ngân sách chung. Thêm nghe đoạn quanh khoảng ngắt và tốc độ dựa trên mốc Azure hợp lệ.
- **Thi thử.** Tóm tắt nhiều phiên Speaking/Writing đồng bộ giữa thiết bị. Gợi ý buổi ngắn biết dạng câu từng bỏ trống.
- **Từ vựng và sổ lỗi.** Thêm ghi chú cách dùng cho 24 mục, hiển thị bậc/lịch ôn, lọc sổ theo nhóm và hiển thị số lần gặp lỗi. [Kết quả kiểm thử](TEST_REPORT.md)

## Bản nâng cấp đang chờ duyệt · 12/12/2026

- **Hôm nay và đồng bộ.** Khôi phục kết nối IndexedDB, thêm nút thử đọc lại và hiển thị số liệu khi có lịch sử. Thứ tự đồng bộ giữ bản nộp trước lệnh xóa nháp. Phản hồi cũ được ngăn ghi đè tiến độ mới trên client.
- **Hồ sơ và cá nhân hóa.** Thêm điểm mục tiêu và thời lượng 5/15/30 phút. Dùng lịch sử, lỗi lặp lại đến hạn và lượt theo dạng để chọn hoạt động. Báo cáo tuần có số ngày lưu bài hoặc cập nhật sổ lỗi và so sánh số lượt theo kỹ năng khi có dữ liệu.
- **Speaking và Writing.** Thêm luyện mô tả ảnh, trả lời theo lịch và viết câu theo ảnh từ kho nội dung của dự án. Viết luận theo đoạn với khôi phục. Ghi âm dùng chung logic dừng và báo lỗi, hỗ trợ xóa một hoặc toàn bộ âm thanh cục bộ.
- **Thi thử.** Quy tắc thời gian theo nhóm câu, tách bước đọc lịch, ẩn bỏ qua chuẩn bị ở đề trọn phần. Có quay lại câu ảnh, lưu câu đã nộp và khôi phục điểm tiếp tục/kết quả theo hồ sơ thiết bị.
- **AI.** Kiểm tra JSON, phân loại điều chỉnh Writing, hiển thị ba mức sửa nếu model cung cấp, bổ sung kiểm tra chữ ký audio, ngân sách API và theo dõi token tùy chọn.
- **Triển khai và QA.** Điểm kiểm tra sức khỏe Node `/api/health`, di trú SQLite tương thích xuôi, kiểm thử hồi quy và hành trình trình duyệt với dữ liệu cục bộ. [Kiểm toán](PRODUCT_AUDIT.md) · [Kết quả kiểm thử](TEST_REPORT.md)

## Tệp thay đổi theo chức năng

- **Máy chủ, hồ sơ và triển khai** · `backend/api.mjs`, `catalog.mjs`, `database.mjs`, `learning-api.mjs`, `server.mjs`, `study-plan.mjs`, `.env.example`, `compose.yaml`.
- **Hôm nay, tài khoản và lưu trữ** · `frontend/index.html`, `storage.js`, `modules/account.js`, `account-sync.js`, `learning-client.js`, `session-budget.js`, `today.js`, `today-session.js`, `weekly-review.js`, `notebook-data.js`.
- **Phòng luyện, Writing và thi thử** · `frontend/app.js`, `prompts.js`, `practice.html`, `study.html`, `styles.css`, `data/full-tests.js`, `mini-tests.js`, `picture-and-schedule.js`, `modules/essay-guide.js`, `inline-coach.js`, `microphone.js`, `mini-test.js`, `retry-answer.js`, `study.js`, `writing-drafts.js`.
- **Kiểm thử và tài liệu** · `tests/product-upgrade.test.mjs`, `browser-journey.mjs`, `learning.test.mjs`, `study.test.mjs`, `README.md` và tài liệu trong `docs/`.
