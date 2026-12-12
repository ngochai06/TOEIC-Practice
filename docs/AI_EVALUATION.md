# Đánh giá phản hồi AI

## Hợp đồng thực thi

- `review` hỗ trợ nhận xét văn bản và hợp đồng có cấu trúc `withPractice`. Khi gửi `withPractice: true`, Groq dùng JSON Object Mode. Máy chủ từ chối JSON hỏng hoặc thiếu `feedback`. Trình duyệt lọc tối đa ba sửa đổi có loại được phép và đoạn trích khớp nguyên văn. `practice` cần một chỗ trống, đáp án tiếng Anh và lỗi thật đã xác định khi có danh sách sửa đổi. Trường phản hồi cũ được giữ cho lượt đã lưu và mô hình thiết bị. [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)
- `writing-v2` yêu cầu bám yêu cầu, nội dung, giọng điệu và mức phát triển ý theo dạng bài. Phân biệt ngữ pháp, chọn từ, kết hợp từ, phong cách và diễn đạt nâng cao. Nếu đủ ngữ cảnh, giao diện hiển thị chỉnh ngữ pháp tối thiểu, bản tự nhiên và bài mẫu nâng cao, kèm đối chiếu câu. Bài thiếu ý hoặc lạc đề có thể chỉ nhận hướng dẫn tiếp theo.
- Speaking từ bản chép chỉ góp ý phần diễn đạt và nội dung. Tín hiệu âm thanh cục bộ hỗ trợ quan sát cao độ và khoảng ngắt. Điểm phát âm theo mẫu, các chi tiết âm vị và mốc nghe lại chỉ hiện khi Azure trả kết quả phù hợp. Giới hạn của tích hợp Azure REST hiện tại là 30 giây, mono 16 kHz và đoạn có văn bản mẫu. Khả năng chép lời do Groq cung cấp, có cấu hình và kiểm tra lỗi. [Microsoft REST Speech](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short) · [Groq Audio API](https://console.groq.com/docs/api-reference)
- Mặc định Groq là `openai/gpt-oss-120b` và `whisper-large-v3-turbo`, cùng khả năng cấu hình model theo tài khoản. Có thể đặt `GROQ_HINT_MODEL` cho gợi ý ngắn. Cấu hình chiều dài, thời hạn và ngân sách theo tiến trình. Nội dung bài chỉ gửi khi người học yêu cầu hoặc đã bật chấm âm thanh. Nhật ký token tùy chọn chỉ có loại yêu cầu và tổng token. [Groq model và tham số](https://console.groq.com/docs/api-reference)
- Có thể nghe lại khoảng ngắt ước tính từ tín hiệu cục bộ. Với Azure, tốc độ là số từ dịch vụ nhận ra trong khoảng từ từ đầu đến cuối, và chỉ hiện từ năm từ có mốc hợp lệ nằm trong bản ghi. Hạn mức theo tài khoản dùng phiên máy chủ xác thực; yêu cầu ngoài giới hạn nhận `429` cùng `Retry-After`. [Mốc thời gian Azure](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-speech-recognition-results)

## Thiết kế kiểm thử

- **Yếu.** Một lỗi ngữ pháp có câu trích đúng phải qua bộ lọc và tạo bài ôn.
- **Trung bình.** Cách diễn đạt khác được hiển thị dạng phong cách; sổ lỗi giữ riêng các lỗi thực chất.
- **Mạnh.** Có thể giữ danh sách sửa đổi và bài ôn trống.
- **Chưa hoàn thành.** Đoạn AI tự thêm để làm trích dẫn bị bỏ.
- **Lạc đề.** Sửa đổi có loại không hợp lệ bị bỏ, kể cả khi đoạn trích khớp.
- **Hợp đồng dịch vụ.** Kiểm thử có JSON hỏng, dấu hiệu tệp audio không hợp lệ, giới hạn nguồn và ngân sách. `pronunciation.test.mjs` kiểm tra điểm Azure và trường thiếu theo fixture. Hành trình Chrome/Edge có micro tổng hợp và mock phản hồi ở ranh giới API cho luồng góp ý/thử lại.

Các phép thử trên đo hợp đồng và hành vi ứng dụng. Chất lượng ngôn ngữ, mức độ giữ nghĩa, thời gian phản hồi và chi phí từng model cần một tập mẫu do người chấm xem xét trong tài khoản staging. Điều kiện để công bố điểm luyện ước lượng gồm phiên bản rubric, nhãn nguồn, đánh giá mức sai lệch và dữ liệu đủ theo từng dạng. Bài luyện hiện chưa công bố điểm ETS 0–200 do ứng dụng quy đổi.
