# Kiến trúc TOEIC Practice Room

## Điểm vào và lưu trữ

- `frontend/index.html` mở bảng Hôm nay. `frontend/study.html` dùng fragment cho kho bài, từ vựng, hướng dẫn, tin, truyện, hồ sơ và thi thử. `frontend/practice.html` xử lý luyện riêng theo ID đề và lịch sử. `frontend/modules/start.js` khởi tạo trạng thái phiên, kho nội dung và đồng bộ.
- `server.mjs` gọi trình dựng trước khi khởi động Node. Docker dựng một lần rồi chạy `backend/server.mjs`. `scripts/build.mjs` ghép tài nguyên tĩnh và tuyến AI thành `dist/server/index.js`. Worker phục vụ tài nguyên và AI ở chế độ khách. Node bổ sung `/api/learning/*` và `/api/health`.
- Tài khoản dùng cookie HttpOnly/SameSite=Lax, token ngẫu nhiên băm SHA-256 và mật khẩu scrypt. Mỗi truy vấn dữ liệu học dùng ID từ phiên. Đặt `PUBLIC_ORIGIN` và `COOKIE_SECURE=1` cho HTTPS phía sau reverse proxy.
- SQLite giữ hồ sơ, kho bài, lịch ôn, tiến độ đến ngày thi và bản sao đồng bộ Writing/sổ lỗi. `study_words`, `learned_words` và `recall_reviews` có khóa theo tài khoản và khóa tự nhiên của từ. IndexedDB giữ bài làm và âm thanh theo hồ sơ trình duyệt. LocalStorage giữ nháp, hàng đợi đồng bộ, cấu hình khách và điểm tiếp tục đề trên thiết bị.
- Đồng bộ Writing/note/draft dùng revision từ `learning_records`. Cập nhật có `base`, trả xung đột nếu có bản mới hơn và dùng tombstone cho nháp đã nộp. Đối với cùng ID nháp và ID trình duyệt, máy chủ nhận revision mới hơn khi phản hồi ghi cũ còn đang chờ và từ chối revision đến muộn. Câu trả lời đã nộp đi trước lệnh xóa nháp, gồm cả khi rời trang. Khi hai thiết bị sửa cùng nháp khác nhau, một bản sao xung đột xuất hiện trong Bài đã lưu và được loại khỏi số liệu hoàn thành.
- Đồng bộ cũng có bản ghi `exam` chỉ gồm ID phiên, loại đề, thời điểm và trạng thái từng câu. Máy chủ kiểm tra số câu và chỉ giữ các trường tóm tắt. Thiết bị giữ 50 tóm tắt gần nhất để đọc nhanh. Writing đã lưu tiếp tục dùng loại bản ghi của phòng luyện.

## Xóa dữ liệu học

Trang Tài khoản yêu cầu mật khẩu và xác nhận trước khi gửi `DELETE /api/learning/data`. Máy chủ dùng một giao dịch để tăng `users.learning_generation`, xóa tiến độ, mục tiêu, xếp lớp, lịch ôn, các bản ghi học và phiên cũ. Tài khoản giữ thông tin đăng nhập và chỉ yêu cầu hiện tại nhận phiên thay thế. Các yêu cầu sửa dữ liệu kiểm tra lại phiên sau khi đọc body, gồm yêu cầu đang gửi từ thiết bị cũ. Hàng đợi cùng trình duyệt mang `X-TOEIC-Learning-Generation`, nên tab cũ bị từ chối dù đã thấy cookie mới.

Client dùng hậu tố `-gN` sau mỗi lần xóa để bản lưu cũ tự tách khỏi phiên học mới. Khi mở ứng dụng bằng tài khoản đã xóa, trình duyệt dọn khóa localStorage và IndexedDB của các phiên cũ mà thiết bị biết đến. Thiết bị offline còn giữ dữ liệu tại chỗ đến khi đăng nhập lại hoặc người dùng xóa bộ nhớ trình duyệt. Bản sao lưu Railway và dữ liệu đã gửi dịch vụ AI thực hiện theo vòng đời riêng của từng hệ thống.

## Học và ôn

`backend/study-plan.mjs` lập danh sách theo CEFR, chủ đề, giai đoạn đến kỳ thi và mốc ôn 1/3/7/14 ngày. Ngày học được tính theo múi giờ của hồ sơ. `daily-vocabulary.js` nối kế hoạch tài khoản hoặc lộ trình khách với dữ liệu từ. `session-budget.js` ưu tiên từ cần ôn và giữ một đề cùng buổi. Khi có hai kỹ năng phù hợp, bộ chọn nhìn vào lượt đã hoàn thành trong ngày, lỗi lặp lại đến hạn gắn với đề và số lượt theo dạng trong 14 ngày. Lý do chọn xuất hiện cạnh bài luyện.

Sổ lỗi, lịch sử, bản chép lời và tiêu chí của đề được giữ ở dạng dữ liệu riêng để phục vụ ôn và đối chiếu lần làm. Gợi ý buổi ngắn dùng thêm dạng câu học viên đã để trống trong đề gần đây. Lượt Speaking thực hiện không ghi âm được giữ là trạng thái riêng. Báo và truyện dùng nội dung Anh–Việt biên soạn và audio có mốc câu. Cân bằng thời lượng là ước tính dựa trên số mục và giới hạn làm bài Writing, với khoảng đệm để đọc đề và xem lại.

## Phòng luyện và đề trọn phần

Phòng luyện riêng dùng các loại đề trong `prompts.js`. `picture-and-schedule.js` dùng chung nội dung cho phòng luyện và đề mini. Bài luận có bản nháp chuẩn là toàn văn, và có thể lưu vị trí theo năm phần khi viết theo từng đoạn. Phiên thi thử `mini-test.js` dùng các hạn tuyệt đối. `full-tests.js` áp dụng thời lượng tại thời điểm mở đề, nên kho SQLite đã tạo trước vẫn dùng các quy tắc mới. Điểm tiếp tục giữ câu hiện tại, hạn, câu trả lời văn bản và ID bản ghi. Bài đã nộp có thể mở lại sau tải trang. Âm thanh chưa hoàn tất ở lúc đóng trang có thể mất. Kiểm tra thi thử dùng kết quả câu đã nộp, câu hết giờ và tự đối chiếu. [Chuẩn thời lượng và tiêu chí ETS](https://www.me.ets.org/pdfs/toeic/toeic-speaking-writing-examinee-handbook.pdf)

## AI và âm thanh

`frontend/modules/coach.js` là điểm gọi cho phản hồi văn bản và chép lời. `backend/api.mjs` xác thực yêu cầu, gọi Groq và tách riêng chấm đoạn đọc bằng Azure. `microphone.js` quản lý ghi âm trình duyệt. `pronunciation.js` và `voice-audio.js` đo tín hiệu trên thiết bị, hoặc hiển thị kết quả có căn cứ từ Azure kèm điểm nghe lại khi provider trả mốc thời gian. Bản chép lời giúp nhận xét nội dung, ngữ pháp và từ vựng. [Hợp đồng và phạm vi đánh giá AI](AI_EVALUATION.md)

## Di trú và cấu hình

`openDatabase()` thêm `speaking_target`, `writing_target`, `daily_minutes` dạng nullable, trong giao dịch. Lặp lại lần khởi động vẫn giữ dữ liệu. `PUT profile` từ client cũ có thể bỏ ba trường và giữ giá trị đã lưu. Kho mẫu thêm ba ID mới bằng cơ chế seed hiện có, giữ nguyên bản ghi trùng ID. Kho IndexedDB giữ tên và object store; mở phiên bản đang có.

Di trú bổ sung `users.learning_generation` mặc định 0. Hạ phiên bản sau khi đã dùng xóa dữ liệu cần giữ mã kiểm tra thế hệ dữ liệu để các thiết bị cũ không thể đưa bản lưu từ trước lần xóa trở lại.

Biến AI gồm `GROQ_HINT_MODEL` tùy chọn, `AI_REQUESTS_PER_MINUTE` mặc định 60, `AI_REQUESTS_PER_ACCOUNT` mặc định 12, `AI_GUEST_REQUESTS_PER_MINUTE` mặc định 20 và `AI_LOG_USAGE` mặc định tắt. Node lấy ID tài khoản từ phiên đã xác thực. Worker chỉ có giới hạn dành cho khách và giới hạn toàn bộ tiến trình. `PUBLIC_ORIGIN` và `COOKIE_SECURE` là biến có sẵn được đưa vào tệp mẫu. [Khởi động, triển khai và quay lui](../README.md)
