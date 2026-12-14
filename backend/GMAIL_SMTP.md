# Email VINf21 qua Gmail SMTP

Tài khoản gửi là `vinf21.notification@gmail.com`. Backend kết nối `smtp.gmail.com:465` qua TLS. Địa chỉ nhận đến từ Firebase ID token có email đã xác minh.

## Localhost

Chạy `npm ci --prefix backend` nếu chưa cài dependency. Thêm các biến sau vào `backend/.env` và khởi động lại backend.

```dotenv
MAIL_MODE=live
GMAIL_APP_PASSWORD=<app-password-cua-tai-khoan-gui>
```

Dùng App Password 16 ký tự của Google. Backend tự bỏ khoảng trắng nếu Google hiển thị mật khẩu theo nhóm. Giữ mật khẩu trong `.env` hoặc kho bí mật của Vercel. Có thể bỏ các biến Resend cũ sau khi chuyển đổi.

## Vercel và GitHub Pages

Trong Vercel → Project Settings → Environment Variables, đặt `MAIL_MODE=live` và thêm `GMAIL_APP_PASSWORD` dưới dạng Sensitive cho Production. Bản deploy tiếp theo sẽ dùng các biến mới. GitHub Pages tiếp tục gọi URL backend đã cấu hình và không cần biến SMTP.

## Kiểm tra

Từ thư mục gốc, chạy `node backend/scripts/check-mail.js` để kiểm tra kết nối và xác thực. Thêm `--send` để gửi một thư về chính hộp thư gửi, sau đó kiểm tra Gmail và Spam. Gmail chấp nhận thư qua SMTP chưa xác nhận thư đã vào hộp thư đến.

Các thao tác ghi và hủy trong MongoDB chỉ kích hoạt gửi thư một lần cho mỗi sự kiện. Backend không tự thử lại SMTP khi kết quả chưa rõ vì Gmail có thể đã nhận thư. Lỗi gửi không hoàn tác đơn hoặc lịch đã lưu. Gmail áp dụng giới hạn gửi và có thể từ chối kết nối từ vị trí lạ.

## Kiểm tra tài khoản trên production

- Giữ `FIREBASE_PROJECT_ID=vinf21-9fd1e` và `FIREBASE_CHECK_REVOKED=true`. Đặt `FIREBASE_CLIENT_EMAIL` và `FIREBASE_PRIVATE_KEY` cho Production từ cùng một service account đang hoạt động. Tài khoản này cần quyền `firebaseauth.users.get`. Đặt private key dưới dạng Sensitive, gồm cả hai dòng BEGIN/END, dùng xuống dòng thực hoặc `\n`.
- Giữ `https://datn19.github.io` trong `API_ALLOWED_ORIGINS` và giữ cấu hình MongoDB hiện tại. Firebase Authorized domains cần có `datn19.github.io` và `vinf21.vercel.app`.
- Sau khi deploy, đăng nhập trên từng website và kiểm tra `POST /api/auth/sync` cùng `GET /api/users/me` trả 200. Nếu API xác thực trả 503, xem Vercel Runtime Logs theo cụm `Firebase token verification failed` để kiểm tra credential hoặc quyền. Health 200 chỉ xác nhận kết nối Atlas.
- Tạo một lịch lái thử mô phỏng với email đã xác minh. Kiểm tra mã lịch trong hồ sơ, trạng thái Gmail đã tiếp nhận và hộp thư đến hoặc Spam.
- Kiểm tra thêm bốn danh sách `orders?page=1`, `test-drives?page=1`, `service-bookings?page=1` và `accessory-orders?page=1` từ cả hai website. Mỗi API cần trả HTTP 200, kể cả khi tài khoản chưa có bản ghi. Bản sửa nằm ở backend Vercel nên GitHub Pages nhận bản sửa API qua URL hiện tại. Nếu muốn cập nhật dòng trạng thái thư Gmail trên GitHub Pages, xuất bản frontend mới riêng.
