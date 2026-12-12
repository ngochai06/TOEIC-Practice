# Báo cáo kiểm thử · 12/12/2026

## Đã đạt

- **`npm test`** · 55/55, 0 lỗi trên Node.js 24.15.0. Bản gốc đạt 43/43 và đợt đầu đạt 50/50. Hồi quy mới bao gồm IndexedDB, gợi ý dựa trên lịch sử và múi giờ, phản hồi tiến độ đến sai thứ tự, di trú hồ sơ cũ, thời lượng ETS, phản hồi AI lỗi và hạn mức. Các bài bổ sung kiểm tra chặn ghi khi xóa dữ liệu, revision bản nháp đến muộn, tách hạn mức khách/tài khoản, kiểm tra mốc âm thanh và ghi chú cách dùng từ.
- **`npm run build`** · Thành công. Tạo `dist/server/index.js`. Playwright cũng khởi động máy chủ Node từ sản phẩm đã dựng và xác minh `/api/health`.
- **`node --check`** · Tệp ứng dụng, script và test hợp lệ cú pháp. `git diff --check` đạt. Repository hiện chưa khai báo lệnh lint hoặc typecheck riêng.
- **`docker compose config --quiet`** · Đạt kiểm tra cấu hình Compose.
- **Docker Desktop 29.5.2 / Compose 5.1.3** · Ảnh Linux dựng thành công và container `toeic-qa-1212-app-1` báo `healthy`. Kiểm tra `/api/health`, `/api/learning/session` và `/study.html` trả `200`. Tiến trình PID 1 dùng UID 1000 và SQLite được tạo tại `/data/toeic.sqlite`.
- **`node tests/docker-persistence.mjs`** · Đạt cả hai lần khởi động lại dự án kiểm thử. Lần đầu giữ phiên, Writing và từ đã học. Lần thứ hai giữ trạng thái đã xóa và phiên thay thế. Các lệnh kiểm thử chỉ thao tác trên `toeic-qa-1212`. Lần kiểm tra cuối, container của `toeic-practice` đang dừng với mã 0 và volume của nó vẫn hiện diện.

## Hành trình Playwright trên Chrome và Edge

Playwright 1.66.0 đạt toàn bộ hành trình trên Chrome và Edge ở 1440×1050, 810×1080 và 390×844. Đợt đầu dùng Node và SQLite trong bộ nhớ. Bản cuối chạy cả hai trình duyệt với container kiểm thử, tài khoản thử và múi giờ `Asia/Ho_Chi_Minh`. Kịch bản nằm tại `tests/browser-journey.mjs`.

- Đăng ký, đặt hồ sơ và điểm mục tiêu, kiểm tra thời lượng mặc định 5 phút và chuyển giữa 5/15/30 phút. Đánh dấu một mục từ và xác nhận trạng thái đã ghi qua API.
- Nhập Writing và tải lại lấy đúng bản nháp. Nộp vào lịch sử, tạo lỗi từ quy tắc đóng gói, luyện lại bằng một tình huống mới. Bản nháp viết theo đoạn giữ đúng đoạn thân bài và toàn văn khi cố tình giữ phản hồi ghi bản rỗng đến sau lúc tải lại.
- Thi thử Writing dùng thời hạn chung cho nhóm ảnh. Tải lại ở câu 2, quay về câu 1, kiểm tra ảnh hiển thị đúng, nộp và mở lại kết quả đã lưu.
- Luyện Speaking với chuẩn bị linh hoạt, thu bằng micro tổng hợp và kiểm tra trình phát xuất hiện. Mock chép lời và góp ý ở ranh giới API, thu lần thử lại và lưu vào lịch sử. Kiểm tra xóa bản ghi đơn lẻ và xóa toàn bộ audio của hồ sơ trên máy.
- Kiểm tra không tràn ngang ở Hôm nay, Kho bài, Báo, Truyện và phòng luyện ở chiều rộng 390 px. Đăng xuất thì lịch sử tài khoản không xuất hiện ở chế độ khách. Đăng nhập lại giữ mục tiêu. Một browser context mới tải được Writing đã đồng bộ và không có bản ghi Speaking cục bộ của context cũ.
- Tạo một IndexedDB phiên bản 4 có lượt Writing cũ thiếu dữ liệu đề. Hôm nay đọc thành công, đếm lượt và ẩn cảnh báo khi lịch sử đã sẵn sàng.
- Chuyển từ Từ hôm nay về danh sách có thể tìm kiếm. Mở ghi chú cách dùng của `invoice`. Dùng bộ lọc Dạng từ khi ôn lỗi Writing.
- Đọc tóm tắt Writing từ một browser context mới. Thao tác xóa dữ liệu giữ ID tài khoản, tăng thế hệ dữ liệu, thu hồi phiên thứ hai, dọn đúng vùng localStorage/IndexedDB cũ và để lịch sử hiện hành trống.
- Chạy qua 11/11 câu Speaking và 8/8 câu Writing bằng đồng hồ Playwright tăng tốc. Kiểm tra bước đọc lịch Speaking, câu hỏi cuối nhóm được đọc lặp trong fixture trình duyệt, nhóm 5 ảnh Writing dùng chung hạn và kết quả chỉ mở sau khi nộp.

Ảnh Chrome được lưu cùng chat dưới tên `toeic-dashboard-desktop.jpg`, `toeic-exam-tablet.jpg`, `toeic-writing-mobile.jpg`, `toeic-notebook-categories.jpg` và `toeic-synced-exam-history.jpg`.

## Giới hạn kiểm thử

- **Nhà cung cấp thật.** Chưa gửi câu trả lời hay audio thử đến Groq/Azure. Các fixture xác minh hợp đồng và hồi phục lỗi. Độ chính xác, độ trễ, hạn mức thật và các giọng đọc thiết bị còn cần QA staging.
- **Thi thử.** Chưa chạy hai đề theo thời gian thực với giọng đọc và tín hiệu micro thật. Chưa kiểm tra iOS Safari hoặc tình huống trình duyệt thu hồi quyền giữa bài.
- **Railway công khai.** Đã duyệt giao diện khách và không gặp cảnh báo lịch sử ở phiên kiểm toán. Theo lựa chọn của chủ dự án, kiểm tra đăng nhập thực hiện tại localhost. Chưa kiểm tra biến runtime, đường dẫn SQLite, backup hoặc healthcheck trên Railway.
