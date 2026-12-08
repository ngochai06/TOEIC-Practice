# TOEIC Practice Room

Phòng luyện Speaking & Writing có đồng hồ, ghi âm, lịch sử bài và gia sư hội thoại. Sổ luyện tập có flashcard, luyện nói từ vựng, dịch câu, điền cụm từ, chép chính tả, nhại theo, đề mini và lộ trình cá nhân. Đề và ví dụ do project biên soạn dựa trên cấu trúc và tình huống công việc của bài thi. [Cấu trúc TOEIC Speaking & Writing của ETS](https://www.ets.org/toeic/about/speaking-writing.html)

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

- **Danh sách từ** có 176 từ và cụm từ kèm IPA tiếng Anh Mỹ, nghĩa tiếng Việt và ví dụ. Học theo chủ đề, đánh dấu từng mục, lọc **Đã học** hoặc chuyển sang **Ôn từ đã học bằng flashcard**. Các từ từng được đánh giá trong flashcard cũng xuất hiện trong danh sách đã học.
- **Từ vựng hôm nay** chọn 6 cụm theo một tình huống công việc. Khi đánh dấu xong 6 cụm, chọn **Học viết email** hoặc **Học Speaking** để xem cách dùng cụm từ, lỗi thường gặp, bài mẫu và đề có bấm giờ. Hai bài hướng dẫn cũng mở trực tiếp từ menu Sổ luyện tập.
- **Học viết email** hướng dẫn chia 10 phút, tách từng yêu cầu, tổ chức email và sửa câu thiếu rõ ràng hoặc thiếu lịch sự. **Học Speaking** có hướng dẫn cho cả năm dạng câu, bài mẫu và checklist tự rà soát. [Tiêu chí ETS trong sổ tay thí sinh](https://www.eu.ets.org/pdfs/toeic/toeic-speaking-writing-examinee-handbook.pdf)
- **Flashcard** có hai chiều và phạm vi ôn tất cả từ hoặc chỉ từ đã học. Nhấn `Enter` để lật hoặc qua thẻ, `Ctrl` để nghe và `Alt` để xem đáp án. Khi nhấn `Ctrl` hay `Alt`, nhấn rồi thả riêng phím đó. Qua thẻ bằng `Enter` hoặc **Bỏ qua** giữ nguyên lịch ôn của thẻ.
- **Luyện nói từ** dùng giọng tiếng Anh của trình duyệt để đọc từ và câu mẫu. Cần HTTPS hoặc localhost và quyền micro để ghi âm. Bản ghi dùng để nghe lại trong phiên luyện. Khi có cấu hình Groq, bạn có thể chọn gửi bản ghi để đối chiếu lời chép với từ đang luyện.
- **Luyện dịch câu** có 96 câu dùng được theo cả hai chiều Anh–Việt và Việt–Anh. Tự đối chiếu với bản dịch tham khảo rồi đánh dấu câu cần ôn.
- **Điền cụm từ** dùng 176 câu ví dụ. Câu làm sai hoặc đã xem gợi ý hay đáp án được lưu trong mục **Ôn câu sai**. Trả lời đúng khi tự nhớ được cụm từ để bỏ câu khỏi danh sách.
- **Nghe và nhại** có 96 câu, ba tốc độ và danh sách giọng tiếng Anh do trình duyệt cung cấp. Bài chép chính tả so khớp thứ tự từ và bỏ qua hoa thường, dấu câu. Có thể ghi âm giọng nhại và nghe lại trong phiên.
- **Phòng luyện có bấm giờ** có 20 đề Speaking và 20 đề Writing. Speaking có ba dạng đọc thành tiếng, trả lời câu hỏi và nêu ý kiến. Writing có email 10 phút và bài luận 30 phút. Các đề mới có bài mẫu hoặc dàn ý để xem lại sau khi nộp.
- **Đề mini TOEIC** có hai bộ Speaking và hai bộ Writing. Từng câu tự nộp khi hết giờ, sau đó có thể so với bài mẫu và tiêu chí tự kiểm tra khi kết thúc đề. Writing dùng thời lượng rút gọn. Bài làm và bản ghi đề mini được giữ trong lần mở trang hiện tại.

Bài viết, bản ghi của phòng bấm giờ, bản chép lời và nhận xét đã lưu nằm trong IndexedDB. Danh sách từ đã học, lịch ôn thẻ, đánh dấu bài dịch, lộ trình và hội thoại được lưu trên cùng trình duyệt. Lộ trình 1–8 tuần phân bổ thời gian cho từ vựng và bài thực hành. AI nhận xét nội dung bài nói qua bản chép lời.

### Ảnh trong giao diện

Ảnh tiêu đề `frontend/assets/study-desk.jpg` được tạo bằng công cụ ImageGen tích hợp.

> Create a clean, premium editorial still-life photograph for the right side of a TOEIC study dashboard banner. On a solid very pale lavender studio tabletop, arrange matte violet over-ear headphones lying beside two blank off-white vocabulary flashcards and the cropped corner of a light notebook. Use a slightly elevated three-quarter view, soft daylight from the upper left, realistic materials, and gentle shadows. Attractive but quiet and uncluttered, with a controlled violet and off-white palette. Landscape crop, objects centered toward the right, suitable at small sizes. No people, screens, letters, numbers, typography, logos, watermarks, or borders.

Ảnh `frontend/assets/office-supply-room.jpg` được tạo bằng công cụ ImageGen tích hợp.

> Create one realistic landscape educational photo for an original English workplace picture-description exercise. In a bright office supply room, two adult coworkers stand side by side at a counter. One is opening a cardboard box and the other is checking a clipboard. Clearly visible shelves hold stacked cardboard boxes in the background. Show the people, their actions, and shelves clearly in a medium-wide eye-level composition. Natural daylight, neutral colors, no readable text, logos or watermark.
