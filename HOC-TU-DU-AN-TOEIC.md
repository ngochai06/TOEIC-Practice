# Học khoa học máy tính qua TOEIC Practice Room

**Dành cho sinh viên năm 3** đã học lập trình, cấu trúc dữ liệu và SQL cơ bản. Tài liệu bám theo mã nguồn ở commit `0e81e49`. Có thể đọc cùng lúc với việc chạy app trên máy và mở DevTools của trình duyệt.

Một câu hỏi xuyên suốt tài liệu là **“Khi tôi viết sai một câu trên laptop, sửa lại theo góp ý rồi mở điện thoại hai ngày sau, hệ thống cần nhớ những gì?”** Để trả lời, bạn sẽ đi qua giao diện, thuật toán so sánh, dịch vụ AI, cơ sở dữ liệu, đồng bộ nhiều thiết bị và hạ tầng chạy ứng dụng.

## 1. Chạy project và lần theo một yêu cầu

Tại thư mục chứa `package.json`, dùng Node.js từ 22.13 trở lên theo cấu hình của repo. Chạy kiểm thử trước để có mốc đối chiếu, sau đó khởi động web.

```sh
node --version
npm test
npm start
```

Mở địa chỉ in ở terminal, mặc định là `http://127.0.0.1:4174`. Trong DevTools → Network, tải lại trang và tìm `/api/learning/session`. Với một trình duyệt mới ở chế độ khách, bạn sẽ thấy phản hồi có `user: null`. Đây là lần thử đầu tiên để phân biệt **“máy chủ xác nhận đang học ở chế độ khách”** với **“trình duyệt chưa liên lạc được với máy chủ”**. Hai trường hợp dẫn đến hai cách khởi tạo dữ liệu khác nhau. [Hướng dẫn chạy](README.md) · [Khởi tạo ứng dụng](frontend/modules/start.js) · [Client cho API học tập](frontend/modules/learning-client.js)

**Bản đồ mã nguồn**

- **Trình duyệt.** Ba trang HTML phục vụ Hôm nay, Sổ luyện tập và Phòng luyện. JavaScript ES modules xử lý sự kiện, dựng DOM, ghi âm và lưu bài. Điểm vào dùng chung khôi phục tài khoản trước khi chọn vùng lưu trữ. [Hôm nay](frontend/index.html) · [Sổ luyện tập](frontend/study.html) · [Phòng luyện](frontend/practice.html)
- **Máy chủ.** `npm start` đi qua file gốc để build rồi mở HTTP server. Server chuyển yêu cầu thành `Request`, thử bộ xử lý tài khoản/học tập trước, sau đó chuyển phần còn lại cho router phục vụ tài nguyên và API gia sư. [Điểm vào](server.mjs) · [HTTP server](backend/server.mjs) · [Router](backend/router.mjs)
- **Dữ liệu và dịch vụ ngoài.** SQLite lưu dữ liệu dùng chung giữa các thiết bị. Trình duyệt giữ bản nháp, tiến độ cục bộ và bản thu theo từng chức năng. Backend giữ khóa và gửi yêu cầu tới nhà cung cấp AI khi cần. [Schema SQLite](backend/database.mjs) · [Lưu bài trên trình duyệt](frontend/storage.js) · [Bộ xử lý AI](backend/api.mjs)

**Thử lần theo một thao tác.** Tạo tài khoản thử trên máy, thiết lập mục tiêu rồi hoàn thành một từ trong danh sách hôm nay. Tìm `PATCH /api/learning/today`, đọc ngày và từ trong request, sau đó tìm nhánh `action === "today"` ở server. Một request nối được ba khái niệm trong các môn khác nhau: sự kiện UI, hợp đồng HTTP và giao dịch SQL. [API học tập](backend/learning-api.mjs) · [Cập nhật kế hoạch](backend/study-plan.mjs)

## 2. Frontend như một máy trạng thái

Nút chính của bài Speaking lần lượt mang nghĩa bắt đầu, nói ngay, kết thúc và lưu. Trong mã, cùng một sự kiện click được diễn giải theo `phase`. Đường đi thành công của một lượt ghi âm là:

```text
idle → permission → preparation → speaking → finishing → review → saving → idle
```

`permission` là lúc trình duyệt còn chờ người dùng cấp quyền. `finishing` là lúc đã yêu cầu dừng nhưng còn chờ dữ liệu ghi âm cuối cùng. Nếu gộp hai thời điểm “bấm dừng” và “đã có Blob để lưu”, người dùng có thể lưu một bản thu chưa hoàn chỉnh. Bài học về **máy trạng thái hữu hạn** ở đây là mỗi trạng thái xác định hành động hợp lệ và điều kiện để chuyển tiếp. [Bộ điều khiển buổi luyện](frontend/app.js) · [Giao diện phòng luyện](frontend/practice.html)

Đồng hồ cũng liên quan đến trạng thái. Hàm `remainingSeconds(deadline, now)` lấy chênh lệch giữa thời điểm kết thúc và thời điểm hiện tại, làm tròn lên và chặn kết quả ở 0. Khi trình duyệt giảm tần suất callback ở tab nền, giao diện vẫn có thể tính lại thời gian còn lại từ deadline. **Tự kiểm tra:** với deadline bằng 10.000 ms, hàm trả gì ở thời điểm 8.001 ms và 10.500 ms? Đáp án lần lượt là 2 và 0. [Hàm tính thời gian](frontend/modules/clock.js)

Khi gia sư đang trả lời, người dùng có thể hủy hoặc chuyển bài. Mỗi lượt nhận xét có một `AbortController`. Sau các bước bất đồng bộ, mã kiểm tra tín hiệu hủy trước khi cập nhật DOM. Bản nhận xét cũng gắn với nội dung đã gửi. Khi sửa câu trả lời, ứng dụng nhận biết góp ý cũ đã hết hiệu lực với bản mới. Đây là ví dụ về **race condition** ngay cả khi JavaScript trên trang chỉ chạy một luồng chính. [Nhận xét tại chỗ](frontend/modules/inline-coach.js)

**Khả năng tiếp cận và giao diện di động.** Mở phần thử lại bằng bàn phím. Khi khung mới xuất hiện, mã chuyển focus tới ô viết, nút ghi hoặc ô nhập lời nói tùy khả năng của thiết bị. Thông báo đang xử lý và đã lưu dùng `role="status"` để công cụ hỗ trợ có thể đọc thay đổi. Ở màn hình hẹp, CSS xếp hai bản so sánh thành một cột. Bài tập là hoàn thành cùng một tác vụ với bàn phím, màn hình hẹp và micro bị từ chối, ghi lại điểm nào khiến bạn khó biết phải làm gì tiếp theo. [Khung thử lại](frontend/modules/retry-answer.js) · [Bố cục so sánh](frontend/comparison.css)

## 3. Chọn nơi lưu dữ liệu và thiết kế schema

Để chọn nơi lưu, hãy hỏi ba điều: dữ liệu lớn đến đâu, cần tồn tại bao lâu và phải xuất hiện trên những thiết bị nào?

- **Bộ nhớ trong phiên** giữ các đối tượng đang hoạt động như stream micro, timer và yêu cầu mạng. Khi chuyển bài phải dừng hoặc giải phóng từng tài nguyên đúng lúc. [Ghi âm trong truyện](frontend/modules/story-speaking.js)
- **localStorage** phù hợp với những mục nhỏ được tuần tự hóa thành JSON, chẳng hạn nháp Writing, sổ lỗi và hàng đợi đồng bộ. Khóa có tiền tố theo tài khoản hoặc chế độ khách. Thao tác ghi đồng bộ có thể thất bại khi trình duyệt giới hạn bộ nhớ. [Tiện ích lưu trữ](frontend/modules/common.js) · [Nháp Writing](frontend/modules/writing-drafts.js)
- **IndexedDB** chứa bài làm, kể cả `Blob` âm thanh. `saveAttempt` dùng giao dịch đọc–ghi và chờ sự kiện hoàn tất. Database trên máy được chọn theo người dùng. Bài Writing được đưa vào cơ chế đồng bộ tài khoản, còn âm thanh Speaking được giữ trên thiết bị đã thu. [Kho bài làm](frontend/storage.js)
- **SQLite** là nguồn dữ liệu phía server cho tài khoản, phiên đăng nhập, kế hoạch, tiến độ và các bản ghi đồng bộ. Hai thiết bị đăng nhập cùng tài khoản có thể lấy về cùng một sổ lỗi dù mỗi máy có kho IndexedDB riêng. [Schema](backend/database.mjs) · [Đồng bộ tài khoản](frontend/modules/account-sync.js)

**Đọc mô hình quan hệ từ một yêu cầu thật.** Mỗi người có tối đa một kế hoạch cho mỗi ngày. Vì vậy `study_days` dùng khóa chính ghép `(user_id, day)`. Các từ được giao nằm trong `study_words` với khóa `(user_id, day, term)` và khóa ngoại về ngày học. Trong khi đó, `learned_words` dùng `(user_id, term)` vì số lần tiến bộ và lần ôn kế tiếp phải theo từ qua nhiều ngày. Thử bỏ cột `day` khỏi khóa của `study_words` trên giấy: một từ xuất hiện lại vào thứ Sáu sẽ đụng bản ghi của thứ Hai. [Schema và ràng buộc](backend/database.mjs)

**Bài SQL chỉ đọc.** Chạy truy vấn sau trên **cơ sở dữ liệu local có kế hoạch học** bằng công cụ SQLite bạn dùng ở trường. `done` nhận 0 hoặc 1 nên tổng của cột là số mục đã hoàn thành.

```sql
SELECT day, COUNT(*) AS assigned, SUM(done) AS completed
FROM study_words
WHERE user_id = (SELECT id FROM users WHERE email = 'student@example.com')
GROUP BY day
ORDER BY day DESC;
```

Thay email mẫu bằng tài khoản thử của bạn. Đánh dấu thêm một từ đã học rồi chạy lại. Với cùng một ngày, `completed` tăng một còn `assigned` giữ nguyên. Nếu truy vấn rỗng, kiểm tra tài khoản đã có hồ sơ và đã mở kế hoạch ngày chưa.

**Giao dịch và nâng cấp dữ liệu.** Việc cập nhật tiến độ có thể tác động đến cả từ được giao lẫn lịch ôn tương lai. Các thao tác liên quan được bao trong `BEGIN IMMEDIATE`, `COMMIT` và `ROLLBACK`. Khi nâng cấp schema, mã kiểm tra `PRAGMA table_info(study_words)` trước khi bổ sung cột `reason`, nhờ vậy có thể mở lại database của phiên bản cũ. Hãy tìm một đường xử lý lỗi và chỉ ra những thay đổi nào phải cùng thành công hoặc cùng bị hủy. [Giao dịch tiến độ](backend/study-plan.mjs) · [Khởi tạo và nâng cấp schema](backend/database.mjs)

## 4. Đồng bộ nhiều thiết bị và xử lý xung đột

Giả sử laptop và điện thoại cùng mở bản nháp ở revision 8. Laptop gửi nội dung A với `base = 8`, server ghi thành một revision mới. Điện thoại vẫn gửi nội dung B với `base = 8`. Server so phiên bản gốc với bản hiện tại và trả thông tin xung đột. Client giữ nội dung nháp khác biệt trong **Bài đã lưu** trước khi nhận bản từ server. Đây là **kiểm soát đồng thời lạc quan**: cho phép làm việc độc lập, kiểm tra khi ghi. Revision là số thứ tự do server cấp, có thể nhảy nhiều đơn vị giữa hai lần sửa cùng một nháp. [Phía client](frontend/modules/account-sync.js) · [Phía server](backend/learning-api.mjs)

Ba chi tiết đáng mang sang đồ án khác:

1. **Gửi lại an toàn.** Nếu phản hồi bị mất sau khi server đã ghi, client có thể gửi lại. Với payload trùng bản đã lưu, server trả revision hiện có. Đây là tính *idempotent* của thao tác ghi trong trường hợp này.
2. **Đồng bộ tăng dần.** Client lưu một con trỏ revision, yêu cầu các thay đổi sau con trỏ và đọc theo từng lô. Chỉ mục `(user_id, revision)` phục vụ kiểu truy vấn đó. Một bản nháp đã xóa vẫn cần để lại dấu xóa với payload `null` để thiết bị khác biết phải dọn bản cục bộ.
3. **Thứ tự có ý nghĩa.** Client ưu tiên xuất bản bài Writing hoàn chỉnh trước khi gửi thao tác xóa nháp. Hàng đợi lưu trên trình duyệt giúp lần sau tiếp tục nếu mạng ngắt giữa hai bước. [Chu trình đồng bộ](frontend/modules/account-sync.js) · [Kiểm thử xung đột](tests/learning.test.mjs)

**Tiêu chí tự đánh giá.** Bạn giải thích được ba sự cố khác nhau: hai máy sửa đồng thời, một máy gửi lại cùng request, và một máy quay lại sau khi nháp đã được hoàn thành ở máy kia. Với mỗi sự cố, chỉ ra dữ liệu nào sẽ được giữ.

## 5. HTTP, xác thực và ranh giới tin cậy

`GET /api/learning/session` giúp frontend biết ai đang đăng nhập. `PUT /api/learning/profile` lưu mục tiêu. `PATCH /api/learning/today` cập nhật một phần tiến độ. Ví dụ, nếu để tab mở qua nửa đêm rồi gửi kết quả với ngày cũ, server đối chiếu ngày theo múi giờ trong hồ sơ và trả `409`. Người học được yêu cầu mở lại danh sách của ngày mới. Đây là trường hợp request có đúng cấu trúc nhưng trạng thái nghiệp vụ đã thay đổi. [Các route học tập](backend/learning-api.mjs) · [Ngày học và múi giờ](backend/study-plan.mjs)

**Mật khẩu và phiên đăng nhập có vòng đời riêng.** Khi đăng ký, server sinh salt ngẫu nhiên, dẫn xuất giá trị bằng `scrypt` và lưu salt cùng kết quả. Khi đăng nhập, server so sánh bằng `timingSafeEqual`. Đăng nhập thành công tạo token ngẫu nhiên cho cookie. Bảng `sessions` lưu hash của token và hạn dùng, nhờ đó việc đăng xuất có thể thu hồi một phiên cụ thể. Khi kiểm tra một phiên còn hiệu lực qua endpoint session, hệ thống gia hạn cả cookie lẫn bản ghi phía server. [Luồng xác thực](backend/learning-api.mjs) · [Test hai thiết bị và hết hạn](tests/learning.test.mjs)

**Liên hệ với bảo mật web.** `HttpOnly` hạn chế JavaScript đọc cookie, `SameSite=Lax` điều tiết việc gửi cookie liên trang, còn `Secure` dành cho kết nối HTTPS. Backend kiểm tra nguồn yêu cầu ghi, giới hạn kích thước payload và dùng truy vấn có tham số cho dữ liệu người dùng. Với API AI, khóa dịch vụ nằm ở backend. Khi trình bày đồ án, hãy ghép mỗi biện pháp với chính tài sản nó bảo vệ, ví dụ cookie phiên, nội dung tài khoản hoặc khóa nhà cung cấp. [API tài khoản](backend/learning-api.mjs) · [API gia sư](backend/api.mjs) · [Tên biến cấu hình mẫu](.env.example)

## 6. Ba thuật toán có thể phân tích trong môn giải thuật

### Chọn từ B1 cho buổi học hôm nay

`selectDailyVocabulary` nhận kho từ, trần trình độ, chủ đề, mục tiêu số từ, giai đoạn ôn và lịch sử từng từ. Hàm lọc ứng viên phù hợp, tách từ mới và từ đến hạn, rồi sắp xếp mỗi nhóm bằng các tiêu chí khác nhau. Từ từng sai và đã đến hạn được ưu tiên trong nhóm ôn. Với từ mới, độ gần trình độ, chủ đề và khả năng dùng ngay trong bài đều tham gia xếp thứ tự. Cách này cho phép giải thích vì sao một từ xuất hiện. [Thuật toán chọn từ](frontend/data/vocabulary-recommendations.js) · [Kiểm thử đề xuất](tests/vocabulary-recommendations.test.mjs)

**Tính tay.** Mục tiêu 8 từ ở giai đoạn *Vận dụng*, có 3 từ đến hạn và đủ từ mới. Hạn mức dành cho ôn là `ceil(8 × 1/2) = 4`; hệ thống lấy 3 từ ôn hiện có và 5 từ mới. Nếu chỉ còn 2 từ mới nhưng có 8 từ đến hạn, các vị trí trống được bù bằng từ ôn. Với (n) mục từ và số bậc trình độ cố định, bước sắp xếp chi phối chi phí, thông thường phân tích ở mức **O(n log n)** thời gian và **O(n)** bộ nhớ phụ cho các nhóm ứng viên.

### So khớp lời chép bằng quy hoạch động

`dictationDifference` chuẩn hóa chữ hoa, dấu câu và dấu nháy, rồi dựng bảng độ dài **dãy con chung dài nhất** (LCS) theo thứ tự từ. Từ bảng này có thể lần lại để tìm từ thiếu và từ thừa. Chẳng hạn đáp án là *“Please confirm the meeting time”*, người học gõ *“Please confirm meeting time”*. Các từ sau *the* vẫn khớp; kết quả chỉ ra đúng một từ thiếu. Với (m) và (n) từ, bản cài đặt xây cả bảng nên dùng **O(mn)** thời gian và bộ nhớ. [Mã so khớp](frontend/modules/english-answer.js) · [Test chép chính tả](tests/study.test.mjs)

Thử trực tiếp từ thư mục gốc:

```sh
node --input-type=module -e "import { dictationDifference } from './frontend/modules/english-answer.js'; console.log(dictationDifference('Please confirm meeting time', 'Please confirm the meeting time'))"
```

### So sánh hai email theo câu

`sentenceChanges` tách câu, lập `Map` từ nội dung câu sang danh sách vị trí ở bản sau và dùng các câu trùng theo thứ tự làm mốc. Giữa hai mốc, các câu được ghép thành phần sửa, thêm hoặc bỏ. Cách làm này tạo lời giải thích mà người học đọc được ngay. Với câu bị di chuyển, nhãn thay đổi phụ thuộc vào các mốc tìm được. Đây là dịp phân biệt một thuật toán phục vụ giao diện với bài toán tìm kịch bản chỉnh sửa ngắn nhất. [So sánh bài làm](frontend/modules/attempt-comparison.js) · [Các ca giữ, sửa, thêm, bỏ](tests/practice-review.test.mjs)

**Bài tập.** Dùng hai email đều có câu *“Thank you.”* ở nhiều vị trí. Dự đoán cặp câu nào được giữ, chạy hàm rồi đối chiếu. Giải thích vì sao một bảng ánh xạ chỉ giữ đúng một vị trí cho mỗi nội dung câu sẽ mất thông tin.

## 7. Tích hợp AI vào một tính năng có thể kiểm chứng

Theo chân câu *“Please confirmation the date.”* qua chức năng Writing:

1. Trình duyệt gửi đề và câu trả lời để xin nhận xét. Với Speaking, nếu có bản ghi và còn thiếu bản chép lời, luồng dùng server có thêm bước chép âm thanh thành văn bản. [Điểm gọi gia sư](frontend/modules/inline-coach.js) · [Lựa chọn dịch vụ](frontend/modules/coach.js)
2. Backend yêu cầu nhận xét mức đáp ứng đề, chỗ nên sửa và bản gợi ý. Khi client yêu cầu bài ôn, kết quả có trường `feedback` và `practice`. Một bài đã diễn đạt tốt có thể có `practice: null`. [Chỉ dẫn và định dạng phản hồi](backend/api.mjs)
3. Trước khi ghi lỗi, client kiểm tra các trường, đoạn trích có thật trong bài, phần sửa khác đoạn gốc và câu luyện có một chỗ trống. Lỗi hợp lệ tạo một mục ôn theo tài khoản, mặc định sau hai ngày. Việc xác nhận đoạn trích chỉ chứng minh câu đó có trong bài; chất lượng sửa và mức độ tự nhiên của ví dụ vẫn cần đánh giá chuyên môn. [Kiểm tra phản hồi và lên lịch](frontend/modules/notebook-data.js)
4. Nút **Thử lại sau góp ý** giữ bản đầu để so với lượt mới. Khi nhận xét lượt sau hoàn tất và lưu thành công, Writing có phần so sánh câu, Speaking có thể phát lại hai bản ghi. Mục **Hôm nay** chỉ đánh dấu lỗi đã sửa khi câu trả lời cho bài ôn khớp đáp án. [Lượt thử lại](frontend/modules/retry-answer.js) · [Ôn lỗi hôm nay](frontend/modules/today-mistakes.js)

**Bài học thiết kế AI.** Một lời nhận xét cho người đọc có thể chấp nhận nhiều cách diễn đạt. Một phản hồi dùng để thay đổi trạng thái ứng dụng cần hợp đồng dữ liệu và quy tắc chấp nhận rõ ràng hơn. Hãy thử ba ca trong unit test: không có lỗi, có lỗi với trích dẫn chính xác, và có trích dẫn không xuất hiện trong đầu vào. Chỉ ca thứ hai nên tạo bài ôn. [Test sổ lỗi](tests/notebook.test.mjs)

## 8. Âm thanh số, xử lý tín hiệu và truyền media qua HTTP

**Thu âm.** `getUserMedia` cấp luồng micro, `MediaRecorder` tạo các mảnh dữ liệu, sự kiện dừng cho phép gom chúng thành `Blob`. URL tạm từ `URL.createObjectURL` giúp phần tử audio phát dữ liệu trên máy. Khi kết thúc, ứng dụng cần dừng track micro và thu hồi URL. Hai tài nguyên này có vòng đời độc lập. [Tiện ích micro](frontend/modules/microphone.js) · [Ghi lại và dọn tài nguyên](frontend/modules/retry-answer.js)

**Phân tích tín hiệu.** Mô-đun giọng nói giải mã âm thanh ở 16 kHz, gộp các kênh thành mono, tính năng lượng theo khung và ước lượng cao độ bằng phép đo độ khác biệt theo độ trễ của YIN. Cao độ được biểu diễn tương đối so với trung vị của chính bản thu. Khi thiếu khung có tiếng, hàm có thể trả `null`. Một nhánh riêng chuẩn bị WAV PCM 16-bit cho dịch vụ đánh giá phát âm Azure khi đã cấu hình. Góp ý câu chữ từ transcript và đánh giá tín hiệu âm thanh vì thế có đầu vào, ý nghĩa và sai số riêng. [Xử lý tín hiệu](frontend/modules/voice-audio.js) · [Bộ xử lý Azure](backend/api.mjs) · [Test cao độ và khoảng nghỉ](tests/pronunciation.test.mjs)

**Bài tính.** Mười giây mono PCM ở 16.000 mẫu/giây, 2 byte/mẫu chiếm `10 × 16.000 × 2 = 320.000` byte dữ liệu. Hàm ghi WAV của project thêm 44 byte đầu tệp. Từ con số này, hãy giải thích vì sao dùng IndexedDB cho bản ghi và vì sao không nên dự đoán kích thước tệp M4A bằng cùng công thức.

**Nghe từng câu trong truyện.** Trình phát ánh xạ câu tới các mốc thời gian trong một tệp M4A. Khi tua, trình duyệt có thể yêu cầu một khoảng byte. Router hỗ trợ phản hồi `206 Partial Content` với `Content-Range`, đồng thời trả `416` cho khoảng vượt quá dữ liệu. Mốc giây thuộc tầng trình phát; khoảng byte thuộc tầng HTTP. [Đồng bộ câu và âm thanh](frontend/modules/story-narration.js) · [Router hỗ trợ Range](backend/router.mjs) · [Test khớp lời và mốc](tests/story-narration.test.mjs)

## 9. Kiểm thử và kỹ nghệ phần mềm

Project dùng trình chạy `node:test` và các phép khẳng định của Node. Có thể học ba cách chọn phạm vi test:

- **Test hàm thuần.** Cho danh sách từ và lịch ôn cố định, gọi hàm đề xuất, kiểm tra thứ tự và số lượng. Loại test này thích hợp để tìm lỗi ở trường hợp ít từ, đổi trình độ hoặc gần ngày thi. [Test đề xuất](tests/vocabulary-recommendations.test.mjs)
- **Test tích hợp cục bộ.** Tạo SQLite `:memory:`, gọi API đăng ký, đăng nhập và cập nhật. Truyền hàm `now` vào API để mô phỏng phiên gần hết hạn mà không phải chờ 30 ngày. Có cả ca mở lại database trên đĩa để kiểm tra tính bền vững. [Test tài khoản và SQLite](tests/learning.test.mjs)
- **Test ranh giới dịch vụ.** Bộ xử lý AI nhận hàm gửi request có thể thay thế trong test. Có thể kiểm tra request âm thanh, lỗi hạn mức hoặc trường điểm tùy chọn bằng phản hồi giả lập. Với dữ liệu bài học, test còn kiểm tra mỗi đoạn truyện có đủ câu, cue và tệp media tương ứng. [Test API gia sư](tests/study.test.mjs) · [Test phát âm](tests/pronunciation.test.mjs) · [Test tin song ngữ](tests/news.test.mjs)

Chạy riêng một ca để thấy quy trình sửa lỗi ngắn hơn:

```sh
node --test tests/notebook.test.mjs
node --test tests/learning.test.mjs
npm run build
```

**Thực hành theo lỗi hồi quy.** Chọn quy tắc “nhận xét cùng lỗi hai lần chỉ tạo một bài ôn đang chờ”. Dự đoán kết quả cho hai người dùng khác nhau, cho hai kỹ năng khác nhau và cho một lỗi đã sửa nhưng xuất hiện lại. Đọc test hiện có, ghi rõ trường hợp đã được kiểm tra và viết thêm đúng một trường hợp còn thiếu trên nhánh thực hành của bạn. [Quy tắc lưu lỗi](frontend/modules/notebook-data.js)

**Quản lý nội dung cũng cần kiểm thử.** Bộ từ, đề bài và bài thi mini có thể xuất ra JSON rồi nhập lại bằng công cụ catalog. Mã kiểm tra cấu trúc đầu vào và ghi trong giao dịch. Khi biên tập, giữ ổn định ID của đề và khóa của từ vì tiến độ đã lưu đang tham chiếu tới chúng. Dùng một bản xuất thử trên máy để phân biệt hai thay đổi có ý nghĩa khác nhau: sửa lời giải thích cho mục cũ và tạo hẳn một mục học mới. [Công cụ catalog](scripts/catalog.mjs) · [Kiểm tra và nhập dữ liệu](backend/catalog.mjs)

**Dùng Git để đọc một thay đổi xuyên nhiều tầng.** Chạy `git show --stat 0e81e49` rồi `git show 0e81e49 -- tests/notebook.test.mjs`. Lệnh đầu cho thấy phạm vi của bản cập nhật thử lại sau góp ý; lệnh sau cho thấy hành vi tác giả muốn bảo vệ. Từ một assertion, tìm hàm triển khai và nút giao diện gọi hàm đó. Đây là một cách review pull request ngay cả khi bạn mới tham gia dự án.

## 10. Docker, Railway và chẩn đoán sự cố

Dockerfile đóng gói mã và tạo tài nguyên web trong lúc build. Khi container chạy, Node lắng nghe trên `HOST` và `PORT`; đường dẫn SQLite lấy từ `DATABASE_PATH`. Docker Compose gắn volume vào `/data`. Trên Railway, tên miền công khai đưa HTTPS tới dịch vụ đang chạy; địa chỉ `0.0.0.0` trong log cho biết tiến trình đang lắng nghe trên các giao diện mạng của container. Điện thoại mở **tên miền công khai**. [Dockerfile](Dockerfile) · [Compose](compose.yaml) · [HTTP server](backend/server.mjs)

**Ca sự cố thật của project.** Log đầu tiên báo `EACCES: permission denied, mkdir '/app/data'`. Sau khi dùng `/data/toeic.sqlite`, log chuyển thành `unable to open database file`. Thông tin quyết định là thư mục `/data` thuộc `root:root`, quyền `drwxr-xr-x`, trong khi Node chạy với UID 1000. Theo quyền Unix, tiến trình này có thể đi vào thư mục nhưng thiếu quyền tạo tệp database ở đó. Tạo sẵn thư mục đúng quyền trong image cũng chưa đủ vì volume được mount lúc chạy sẽ che thư mục trong image.

**Cách đọc giải pháp trong repo.** Khi entrypoint khởi động với quyền root, script cập nhật chủ sở hữu của `/data` và các tệp SQLite liên quan đang tồn tại, sau đó dùng `setpriv` để chạy ứng dụng dưới tài khoản `node`. Lần theo chuỗi **log → thao tác hệ thống → UID → quyền thư mục → thời điểm mount** sẽ tìm đúng nguyên nhân hơn việc bấm khởi động lại nhiều lần. Có thể khảo sát luồng này trên một volume local dành riêng cho bài tập. [Entrypoint của container](scripts/container-entrypoint.sh)

**Đánh đổi khi vận hành.** SQLite trên một volume giúp đồ án triển khai gọn và giữ dữ liệu qua các lần thay container có gắn lại volume đó. Volume vẫn là nơi phải sao lưu. Nếu đề xuất tăng số replica, hãy giải thích trước mỗi replica mở database nào, các thay đổi được chia sẻ ra sao và người dùng đọc dữ liệu nào sau khi request được chuyển sang replica khác. Đây là bài toán thiết kế tiếp theo khi quy mô thay đổi.

## 11. Lộ trình tự học qua bốn buổi thực hành

1. **Buổi 1 — Theo dấu một thao tác.** Chạy app local, làm một bài Writing, mở DevTools và tìm dữ liệu ở Network, Local Storage và IndexedDB. Sản phẩm là một sơ đồ tự vẽ có tên request, tên kho và người sở hữu từng dữ liệu. Đạt khi giải thích được vì sao đăng nhập trên máy mới thấy bài viết và sổ lỗi, còn bản ghi âm nằm trên máy đã thu.
2. **Buổi 2 — Chứng minh một thuật toán.** Tạo tập đầu vào nhỏ gồm từ mới, từ từng sai, từ quá trình độ và từ ôn chưa đến hạn. Tính danh sách B1 dự kiến trước khi chạy `selectDailyVocabulary`. Sản phẩm là một test chứa đầu vào, thứ tự mong đợi và lý do chọn từng từ. Đạt khi giải thích được cả trường hợp kho từ phù hợp ít hơn mục tiêu.
3. **Buổi 3 — Tái hiện xung đột nháp.** Dùng hai hồ sơ trình duyệt riêng, đăng nhập cùng tài khoản thử trên máy. Cho cả hai tải cùng nháp, ngắt mạng một bên, sửa nội dung khác nhau rồi nối lại. Kiểm tra nháp hiện hành và bản sao trong Bài đã lưu. Sản phẩm là chuỗi sự kiện có `base`, revision và kết quả sau cùng. [Đối chiếu với test](tests/learning.test.mjs)
4. **Buổi 4 — Theo trọn một vòng phản hồi.** Gửi câu có lỗi, nhận xét, thử lại và làm bài ôn ở Hôm nay. Nếu chưa cấu hình gia sư, dùng dữ liệu phản hồi mẫu trong test sổ lỗi để thực hành phần kiểm tra và lên lịch. Sản phẩm là một giải thích ngắn về đoạn trích là dữ kiện, phần sửa là đề xuất, và thao tác nào ghi nhận người học đã ôn đúng. [Bài ôn tại Hôm nay](frontend/modules/today-mistakes.js) · [Dữ liệu mẫu trong test](tests/notebook.test.mjs)

## 12. Câu hỏi tự bảo vệ đồ án

- **Vì sao không chỉ lưu mọi thứ vào localStorage?** Trả lời bằng ba ví dụ cụ thể: một nháp ngắn, một Blob âm thanh và một lỗi cần xem lại trên điện thoại.
- **Điều gì xảy ra nếu ghi database thành công nhưng mạng mất trước khi nhận phản hồi?** Lần theo thao tác gửi lại cùng payload và chỉ ra thời điểm revision được trả về.
- **Vì sao một thuật toán cần O(mn) còn bộ chọn từ thường được phân tích O(n log n)?** Chỉ ra kích thước bảng trong bài chép chính tả và các danh sách phải sắp xếp trong bài chọn từ.
- **Có thể dựa vào transcript để nhận xét ngữ điệu không?** Nêu thông tin còn lại trong văn bản, thông tin cần lấy từ sóng âm và giới hạn khi dịch vụ chép sai lời.
- **Làm sao biết một thay đổi cải thiện việc học?** Đề xuất phép đo như tỷ lệ dùng đúng cấu trúc trong một câu mới sau hai ngày. Nêu mẫu số, thời gian quan sát và cách xử lý người chưa quay lại ôn. Đây là bài tập thiết kế đánh giá; repo hiện có dữ liệu tiến độ, còn kết luận về hiệu quả cần thu thập và phân tích thêm.

Sau khi học xong, hãy quay lại câu hỏi ở đầu tài liệu và kể hành trình của *một câu sai* từ laptop tới điện thoại. Một câu trả lời trọn vẹn sẽ chỉ ra nơi lưu bản gốc, điều kiện chấp nhận lỗi do AI đề xuất, cách server nhận diện tài khoản, cơ chế truyền thay đổi sang thiết bị kia và bằng chứng cho thấy người học đã sửa đúng.
