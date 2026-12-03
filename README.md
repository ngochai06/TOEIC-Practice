# TOEIC Practice Room

Phòng luyện Speaking & Writing có đồng hồ, ghi âm, lịch sử bài, gia sư hội thoại, thẻ từ vựng và lộ trình cá nhân. Đề và ví dụ do project biên soạn dựa trên [cấu trúc TOEIC Speaking & Writing của ETS](https://www.ets.org/toeic/about/speaking-writing.html).

## Chạy trên máy

Dùng Node.js 22.9 trở lên. Mở terminal tại thư mục project và chạy `npm start`. Mở <http://127.0.0.1:4173>. Project dùng các API tích hợp trong Node và trình duyệt. Chạy `npm test` để kiểm tra các tuyến AI và logic tạo lịch, hoặc `npm run build` để tạo Worker triển khai.

## Kết nối gia sư

1. Trên máy cá nhân, sao chép `.env.example` thành `.env`. Điền khóa API vào `OPENAI_API_KEY`, rồi khởi động lại máy chủ. Có thể thay model qua `OPENAI_MODEL` và `OPENAI_TRANSCRIBE_MODEL`.
2. Trên Sites, đặt `OPENAI_API_KEY` dưới dạng secret trong môi trường runtime của site, sau đó áp dụng cấu hình cho bản triển khai. Khóa chỉ được đọc ở backend. Cần tài khoản API có hạn mức cho model đã chọn.
3. Vào **Sổ luyện tập → Gia sư AI** để trò chuyện. Bấm **Gợi ý từ gia sư** ở một đề hoặc mở **Bài đã lưu** và chọn **Mở bài với gia sư AI**. Bản ghi được gửi để chép lời khi bạn yêu cầu góp ý và chưa nhập bản chép lời. Có thể chỉnh lại lời chép rồi yêu cầu nhận xét lần nữa.
4. Nếu máy chủ chưa có khóa và trình duyệt có sẵn mô hình tương thích với Chrome Prompt API, gia sư dùng mô hình trên thiết bị bằng tiếng Anh. Ở chế độ này, nhập bản chép lời khi cần sửa bài nói. Trình duyệt khác vẫn dùng được phòng luyện, từ vựng và kế hoạch.

## Cấu trúc thư mục

- `frontend/` chứa các trang, giao diện phòng luyện và kho IndexedDB tương thích với lịch sử cũ.
- `frontend/modules/` chứa từng tính năng từ vựng, lộ trình, hội thoại và kết nối AI.
- `frontend/data/` chứa cụm từ và câu mẫu được nhóm theo dạng câu hỏi.
- `backend/api.mjs` kiểm tra đầu vào và gọi dịch vụ AI. `backend/router.mjs` định tuyến Worker. `backend/server.mjs` chạy ứng dụng trên localhost.
- `scripts/build.mjs` đóng gói frontend và backend thành Worker tại `dist/server/index.js`.
- `tests/` kiểm tra hợp đồng API bằng dịch vụ giả lập và kiểm tra lộ trình.

## Dữ liệu luyện tập

Bài viết, bản ghi, bản chép lời và nhận xét đã lưu nằm trong IndexedDB. Thẻ đến hạn, lịch học và hội thoại được lưu trên cùng trình duyệt. Lịch 1–8 tuần phân bổ thời gian cho từ vựng và bài thực hành. Phòng bấm giờ tập trung vào Speaking câu 11 và Writing câu 6–7. Bộ thẻ bao phủ cả 8 dạng câu. AI nhận xét nội dung bài nói qua bản chép lời.
