# LỚP HỌC THẦY LINH – Ứng dụng giao bài Ngữ văn

## Truy cập ứng dụng

- Học sinh và giáo viên: https://linhtuoc9901.github.io/Nguyen-Linh/
- Mã nguồn: https://github.com/Linhtuoc9901/Nguyen-Linh

## Quy trình sử dụng

### Giáo viên
1. Mở ứng dụng và đăng nhập bằng Google.
2. Chọn **Tạo bài tập mới**.
3. Nhập tên bài, lớp/nhóm và hạn nộp (nếu có).
4. Tải đề Word `.docx`. Có thể tải thêm file đáp án/barem riêng.
5. Chọn **Đọc đề và tự tách câu**, kiểm tra số câu, thứ tự, phương án A–D, đáp án và điểm.
6. Mở phần cần chỉnh sửa; sau đó chọn **Giao bài – lấy mã và link**.
7. Gửi mã hoặc đường dẫn cho học sinh.
8. Tại danh sách bài đã giao, chọn **Xem bài nộp và chấm điểm** để xem bài, chốt điểm và trả kết quả.
9. Xuất kết quả Word hoặc CSV (mở bằng Excel).

### Học sinh
1. Mở đường dẫn thầy cô gửi hoặc vào trang chủ và nhập mã bài.
2. Nhập họ tên, lớp.
3. Làm trắc nghiệm hoặc viết tự luận trong ô trả lời.
4. Nộp bài và xem kết quả khi giáo viên trả điểm.

## Các chức năng hiện có

- Đọc đề Word và nhận diện câu hỏi theo cấu trúc; giáo viên phải kiểm tra lại trước khi giao.
- Trắc nghiệm A–D được trình bày từng dòng; đáp án đúng được lưu riêng cho giáo viên.
- Tự luận có ô viết dài, không đặt giới hạn số từ ở giao diện.
- Nhận diện/nhập điểm từng câu và xác nhận điểm bởi giáo viên.
- Giao bài bằng mã và đường dẫn.
- Theo dõi bài nộp, chấm và trả điểm.
- Sửa thông tin bài đã giao; sửa nội dung đề tạo phiên bản/mã mới.
- Lưu trữ/khôi phục đề; bài làm và điểm cũ được giữ lại.
- Xuất bảng kết quả Word và CSV.

## Cấu trúc mã nguồn

- `index.html`: giao diện và luồng hoạt động của ứng dụng.
- `firebase-config.js`: cấu hình kết nối Firebase Web.
- `firestore.rules`: quy tắc bảo vệ dữ liệu Firestore.
- `firebase.json`: cấu hình Firebase Hosting và Firestore.
- `functions/grading.js`: tiện ích chuẩn bị và kiểm tra kết quả chấm theo barem.
- `functions/grading.test.js`: kiểm thử tiện ích chấm.

## Firebase và phân quyền giáo viên

Ứng dụng dùng Firebase Authentication và Cloud Firestore. Tài khoản giáo viên phải được cấp quyền bằng một tài liệu trong collection `teachers` có Document ID đúng bằng Firebase Auth UID của giáo viên. Không chia sẻ khóa bí mật hoặc thông tin đăng nhập trong mã nguồn công khai.

## Lưu ý quan trọng về chấm tự luận

Phiên bản mã nguồn hiện tại **chưa tích hợp lời gọi Gemini API từ máy chủ**. Phần gợi ý điểm tự luận trong giao diện hiện dùng đối chiếu cụm từ/ý trong barem, có thể bỏ sót cách diễn đạt tương đương và không thay thế việc đọc bài. Giáo viên vẫn là người quyết định và xác nhận điểm. Tệp `functions/grading.js` hiện là tiện ích kiểm tra dữ liệu, chưa phải một Cloud Function Gemini đã triển khai.

Muốn bật AI chấm văn Gemini thực sự cần bổ sung Cloud Function phía máy chủ, lưu API key bằng Firebase Secret Manager, tích hợp lời gọi từ ứng dụng và triển khai Functions. Không đưa Gemini API key vào `index.html` hoặc `firebase-config.js`.

## Cập nhật và triển khai

- GitHub Pages: nếu Pages đang cấu hình lấy từ nhánh `main`, commit mới sẽ tự kích hoạt cập nhật trang sau khi GitHub hoàn tất build.
- Firebase Hosting: dùng Firebase CLI đã đăng nhập đúng dự án, sau khi kiểm thử mới chạy `firebase deploy --only hosting`.
- Firestore Rules: chỉ triển khai khi có thay đổi quy tắc; không cần sửa rules cho lần tinh gọn giao diện này.
- Thay đổi giao diện lần này chỉ cập nhật `index.html`; không thay đổi cấu trúc collection hoặc dữ liệu bài tập hiện có.
