# TOEIC Practice Room

Phòng luyện Speaking & Writing có đồng hồ, ghi âm, lịch sử bài, gia sư hội thoại, thẻ từ vựng và lộ trình cá nhân. Đề và ví dụ do project biên soạn dựa trên [cấu trúc TOEIC Speaking & Writing của ETS](https://www.ets.org/toeic/about/speaking-writing.html).

## Chạy trên máy

Dùng Node.js 22.9 trở lên. Mở terminal tại thư mục project và chạy `npm start`. Mở <http://127.0.0.1:4173>. Project dùng các API tích hợp trong Node và trình duyệt. Chạy `npm test` để kiểm tra các tuyến AI và logic tạo lịch, hoặc `npm run build` để tạo Worker triển khai.

## Kết nối GroqCloud

Tạo khóa cho project cá nhân trên [Groq Console](https://console.groq.com/keys). Chọn gói Free và xem hạn mức của tài khoản trong [Groq Console Limits](https://console.groq.com/settings/limits). Chat, gợi ý và sửa Writing dùng `openai/gpt-oss-120b`. Speaking dùng `whisper-large-v3-turbo` để chép tiếng Anh.

### Chạy trên máy

1. Mở PowerShell ở thư mục project. Chạy `if (!(Test-Path .env)) { Copy-Item .env.example .env }`, sau đó `notepad .env`.
2. Dán khóa sau dấu bằng trong dòng `GROQ_API_KEY=` và lưu tệp. Tệp `.env` đã được Git bỏ qua. Hai biến tùy chọn `GROQ_CHAT_MODEL` và `GROQ_TRANSCRIBE_MODEL` cho phép đổi model.
3. Khởi động lại bằng `npm start`. Mở [Gia sư AI trên máy](http://127.0.0.1:4173/study.html#tutor) và gửi một tin nhắn để kiểm tra.

### Dùng website đã triển khai

Cấu hình biến môi trường runtime của Site TOEIC với tên `GROQ_API_KEY`, lưu giá trị dưới dạng **secret**, rồi triển khai lại phiên bản đã lưu để áp dụng. Nếu đang làm việc trong Codex, bạn có thể điền khóa vào tệp `.env` trên máy và yêu cầu Codex chuyển biến đó thành secret của Site rồi triển khai lại. Chỉ lưu khóa tại máy chủ hoặc trong tệp `.env` riêng.

### Dùng gia sư

- Mở **Sổ luyện tập → Gia sư AI** để chat. Vào **Bài đã lưu → Mở bài với gia sư AI** để sửa Writing theo đề gốc.
- Với bài Speaking đã lưu, chọn **Chép lời bằng Groq** để gửi âm thanh và lưu bản chép. Đọc hoặc sửa lời chép rồi gửi nhận xét. Khi đã có lời chép, lần gửi nhận xét dùng văn bản. Bạn cũng có thể yêu cầu góp ý ngay để web tự chép lời trước.
- Nếu chưa cấu hình Groq và trình duyệt đã có mô hình tương thích với Chrome Prompt API, gia sư trên thiết bị dùng tiếng Anh và nhận bản chép do bạn nhập.

## Cấu trúc thư mục

- `frontend/` chứa các trang, giao diện phòng luyện và kho IndexedDB tương thích với lịch sử cũ.
- `frontend/modules/` chứa từng tính năng từ vựng, lộ trình, hội thoại và kết nối AI.
- `frontend/data/` chứa cụm từ và câu mẫu được nhóm theo dạng câu hỏi.
- `backend/api.mjs` kiểm tra đầu vào và gọi dịch vụ AI. `backend/router.mjs` định tuyến Worker. `backend/server.mjs` chạy ứng dụng trên localhost.
- `scripts/build.mjs` đóng gói frontend và backend thành Worker tại `dist/server/index.js`.
- `tests/` kiểm tra hợp đồng API bằng dịch vụ giả lập và kiểm tra lộ trình.

## Dữ liệu luyện tập

Bài viết, bản ghi, bản chép lời và nhận xét đã lưu nằm trong IndexedDB. Thẻ đến hạn, lịch học và hội thoại được lưu trên cùng trình duyệt. Lịch 1–8 tuần phân bổ thời gian cho từ vựng và bài thực hành. Phòng bấm giờ tập trung vào Speaking câu 11 và Writing câu 6–7. Bộ thẻ bao phủ cả 8 dạng câu. AI nhận xét nội dung bài nói qua bản chép lời.
