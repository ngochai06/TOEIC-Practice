# TOEIC Practice Room

Web luyện Speaking và Writing bằng tiếng Việt, với đề luyện tự soạn bằng tiếng Anh.

## Chạy ở máy

Cần Node.js 20 trở lên. Mở terminal trong thư mục này và chạy:

```powershell
node server.mjs
```

Mở <http://127.0.0.1:4173>. Trình duyệt yêu cầu cấp quyền micro khi bắt đầu Speaking.

## Luồng luyện tập

- **Speaking — Express an opinion:** 45 giây chuẩn bị, sau đó tự bắt đầu ghi âm tối đa 60 giây. Nghe lại và bấm **Lưu bài**.
- **Writing — Respond to a written request:** làm bài trong 10 phút. Khi hết giờ hoặc bấm **Nộp bài**, ô soạn thảo khóa để bạn xem lại và lưu.
- **Bài đã lưu:** xem đề gốc, ngày giờ và câu trả lời hoặc bản ghi. Bộ lọc cho phép chọn từng kỹ năng.

Bản ghi và bài viết nằm trong IndexedDB của trình duyệt, theo từng địa chỉ web. Đổi trình duyệt, đổi địa chỉ hoặc xóa dữ liệu trang sẽ ảnh hưởng đến việc mở các bài đã lưu.

Mã nguồn trang tĩnh ở thư mục `dist/`, chạy trực tiếp với Node và không cần cài dependency.

Tham khảo [cấu trúc đề của ETS](https://www.ets.org/toeic/about/speaking-writing.html).
