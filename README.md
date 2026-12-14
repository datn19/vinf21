# VINf21 – ĐỒ ÁN THIẾT KẾ WEBSITE VINFAST

**Môn học:** IE104 – Internet và Công nghệ Web  
**Trường:** Đại học Công nghệ Thông tin – ĐHQG-HCM (UIT)  
**Nhóm thực hiện:** 21

## 1. Giới thiệu

VINf21 là website mô phỏng hệ sinh thái sản phẩm và dịch vụ VinFast, được phát triển theo mô hình full-stack, tích hợp cơ sở dữ liệu, xác thực người dùng và các công cụ hỗ trợ khách hàng trực tuyến.

**Website:** https://vinf21.vercel.app

## 2. Chức năng chính

- Tra cứu danh mục, thông số kỹ thuật và hình ảnh xe 2D/3D.
- So sánh xe, dự toán chi phí lăn bánh, trả góp và chi phí sử dụng.
- Tra cứu showroom, xưởng dịch vụ và trạm sạc trên bản đồ tương tác.
- Đăng ký, đăng nhập và quản lý tài khoản cá nhân.
- Mô phỏng đặt xe, đăng ký lái thử, đặt lịch bảo dưỡng và mua phụ kiện.
- Quản lý danh sách yêu thích, lịch sử xem và đồng bộ dữ liệu đa thiết bị.
- Gửi email xác nhận giao dịch tự động.
- Hỗ trợ bốn ngôn ngữ (VI, EN, FR, DE), Light/Dark Mode và giao diện responsive.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Frontend | HTML5, CSS3, JavaScript ES Modules |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | Firebase Authentication |
| Bản đồ | MapLibre GL JS, Geolocation API |
| Hiển thị 3D | GLB, WebGL |
| Email | Gmail SMTP |
| Triển khai | Vercel, GitHub Pages |
| Quản lý mã nguồn | Git, GitHub |

## 4. Cấu trúc dự án

- `pages/` – Các trang chức năng và sản phẩm.
- `css/` – Giao diện và responsive.
- `js/` – Xử lý tương tác phía client.
- `data/` – Dữ liệu sản phẩm và tài nguyên.
- `assets/` – Hình ảnh, video, font chữ và mô hình 3D.
- `backend/` – REST API, xác thực và kết nối cơ sở dữ liệu.
- `scripts/` – Công cụ xử lý dữ liệu và build.
- `tests/` – Kiểm thử hệ thống.

## 5. Bảo mật

Hệ thống sử dụng Firebase Authentication, kiểm soát quyền truy cập theo UID, xác thực dữ liệu đầu vào, giới hạn tần suất yêu cầu và bảo vệ thông tin cấu hình thông qua biến môi trường.

## 6. Lưu ý

Đây là sản phẩm phục vụ mục đích học tập, không phải website chính thức của VinFast. Mọi thông tin sản phẩm, giá bán và giao dịch trên hệ thống chỉ mang tính tham khảo hoặc mô phỏng, không phát sinh giao dịch thương mại thực tế.
