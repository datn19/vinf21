# VINf21 · Kiểm tra ngày 13/12/2026

## Kết quả chính

- GitHub Pages **FAIL** với bản đang công bố. GET index.html và js/api.js trả 200, max-age 600, nội dung trùng mã trước sửa sau chuẩn hóa xuống dòng. js/api.js loại tên miền github.io, base bằng null và ném lỗi trước fetch. Đây là nguyên nhân không thấy auth/sync và favorites dù Firebase hoạt động. Không thấy service worker điều khiển trong phiên Edge. CORS local từ Pages trả 403 là kiểm tra riêng, không phải đường kết nối dự kiến.
- js/api-origin.js và js/api.js chọn HTTP local cổng 3000, HTTPS cùng origin trên Vercel, hoặc origin HTTPS cấu hình rõ cho datn19.github.io. Không lấy URL từ query hay localStorage. Khi chưa có URL, từ chối gọi, không ghi thành công giả. js/load-error.js hiển thị thiếu cấu hình riêng, hỗ trợ thử lại khi lỗi tải địa điểm. Thời gian chờ GET công khai 12 giây, API riêng 24 giây. backend/src/server.js kiểm tra origin cụ thể và OPTIONS. backend/.env.example minh họa danh sách. Giữ nguyên .env thật.
- **Nguyên nhân Resend tại local**. PID 17068 giữ cổng 3000 từ 19:08, tệp .env lưu lúc 19:28. Có thêm hai tiến trình chạy server.js nhưng không giữ cổng. Express 5 chuyển lỗi bind cho callback listen. Mã cũ bỏ qua đối số lỗi, in thông báo thành công và khởi tạo MongoDB ngay cả khi không phục vụ HTTP. Đã chuyển sang server.once('listening', …) và bắt error riêng. Thử khởi động trùng trả EADDRINUSE, exit 1. Đã khởi động lại backend theo xác nhận. Không khẳng định nguyên nhân từng thư cũ vì không có log từng lần.
- Thư thử độc lập **PASS**. Resend HTTP 200 kèm ID, người dùng xác nhận nhận Gmail. API đọc trạng thái 401, chưa xác định quyền đọc của khóa, chưa truy cập Dashboard. Đăng ký sau restart **PASS** với xác nhận nhận thư và Atlas tăng 4 → 5 lịch. Lịch mới nhất VF Wild có địa chỉ, tỉnh và UID khớp hồ sơ đã xác minh. Không gửi lại cho lịch cũ.
- backend/src/mail.js, booking.js, member.js và users.js chờ gửi sau ghi, dùng email_verified từ Firebase và khóa theo sự kiện, UID, ID bản ghi. Tạo lại cùng requestId không gửi thêm. Hủy chỉ chuyển từ pending, welcome dựa vào hồ sơ trước cập nhật nguyên tử. Thử lại một lần với cùng khóa khi 502/503/504, tối đa 4 giây mỗi lần. Lỗi mạng không rõ kết quả trả unknown. Phản hồi mailStatus và js/booking-card.js phân biệt tiếp nhận với lỗi. Không có hàng đợi hoặc lưu trạng thái phát thư vĩnh viễn. Không bảo đảm phát thư khi tiến trình chết giữa ghi và gửi. 9 loại × 4 ngôn ngữ qua kiểm thử mẫu, chỉ thư lái thử qua luồng thật.
- N00308 trong data/locator/showrooms.json, Atlas và đăng ký EC Van khớp Khánh Hòa. Địa chỉ là số 60 **đường Thái Nguyên**, phường Tây Nha Trang. Không đổi tên, tỉnh hoặc quy đổi địa giới. js/forms.js, service-booking.js, booking-card.js và backend/src/booking.js, simulations.js gửi và kiểm tra province theo showroomId, lấy địa chỉ nguồn, lưu snapshot, chặn sai tỉnh. Kiểm tra đọc trên Atlas với EC Van, VF 3 và Amio đều từ chối tỉnh khác bằng 400.
- EC Van có một cấu hình reference theo nguồn. VF 3 có Eco và Plus. 117 truy vấn cho 16 ô tô và 23 xe máy đều trả thành công. Mỗi ô tô có 182 điểm thử, 171 điểm nhận và 257 trung tâm bảo dưỡng. Xe máy có 105 điểm thử. Trước sửa bộ lọc pickup chỉ tìm trong Atlas, không có showroom xe máy. Nay cho chọn 105 điểm nhận **mô phỏng chưa xác minh** từ showrooms-scooter.json, lưu serviceVerified=false và cảnh báo trong giao diện, email. Bảo dưỡng xe máy vẫn không cho đặt vì không có trung tâm có bằng chứng. Không thêm địa điểm vào database.
- js/member.js, recent-vehicles.js và backend/src/member.js bỏ giới hạn 10 mẫu gần đây. Vẫn một bản ghi mỗi UID và mẫu xe, cập nhật thời điểm xem, không TTL. js/profile.js đồng bộ lại nếu hồ sơ trả 404. js/firebase-auth.js kiểm tra xác minh khi quay lại tab, làm mới token và đồng bộ lại. js/member.js không đóng hồ sơ khi cập nhật cùng UID. Thông báo lỗi tài khoản thay alert. Bản dịch thêm ở data/english.json, locales/fr.json, locales/de.json.
- data/package.json và js/package.json chỉ khai báo ESM trong hai thư mục chia sẻ. Không còn cảnh báo typeless khi import entry point. scripts/build.cjs bỏ manifest khỏi dist. vercel.json đặt thời gian tối đa 30 giây. .vercelignore loại tệp cục bộ. package.json và backend/scripts/preview.js thêm npm run preview chỉ phục vụ dist trên loopback.

## Xác thực và quyền truy cập

Trong js/navigation.js, password.value đi vào emailAuth. js/firebase-auth.js gọi trực tiếp SDK như sau.

```js
return sdk.signInWithEmailAndPassword(auth, email, password);
const { user } = await sdk.createUserWithEmailAndPassword(
  auth,
  email,
  password,
);
```

Hai đoạn thuộc hai nhánh riêng. Ghi nhớ dùng `remember ? sdk.browserLocalPersistence : sdk.browserSessionPersistence`. js/api.js gửi `Authorization: 'Bearer ' + token`. Token là bằng chứng phiên do SDK quản lý. sessionStorage.setItem(last, stamp) chỉ lưu tùy chọn. Không thấy mã ứng dụng ghi mật khẩu/hash vào storage, cookie, IndexedDB hay log. Chưa kiểm toán bộ nhớ của trình quản lý mật khẩu hoặc SDK bên thứ ba.

backend/src/auth.js gọi `verifyIdToken(token, checkRevoked)`. backend/src/users.js dùng `const filter = { firebaseUid: claims.uid }`, chỉ cập nhật tên, email, ảnh, xác minh và mốc đăng nhập. backend/src/models.js không có trường mật khẩu trong User. Không hợp nhất tài khoản theo email. backend/src/member.js dùng `({ userUid: req.firebaseUser.uid })` khi đọc, ghi, hủy. library.js lọc theo UID và ID. Kiểm tra kiểu, tên khóa và danh sách trường ở catalog, booking, simulations và library. HTML thư escape dữ liệu, thẻ xác nhận dùng textContent. Đây là rà soát có phạm vi, chưa kiểm thử chéo hai phiên thật.

- Cấu hình Firebase đọc thực tế cho thấy ENFORCE **6**, frontend tối thiểu **8**. Ba hostname local và Pages đã được cho phép. Cần nâng chính sách Firebase. Thu hồi local đang tắt, production bắt buộc có quyền đọc Firebase Auth.
- node tests/fullstack.mjs đạt kiểm tra định tuyến, CORS, thiếu/sai Bearer, JSON lỗi, 36 mẫu, thoát HTML và mô phỏng Resend retry/403. Dòng 403 trong bài test do transport cô lập. Thử riêng 240 phản hồi 401 rồi 429 ở lượt 241 trên instance tạm. Query trùng và limit=101 trả 400, phân trang showroom và trạm trả 200. Giới hạn theo bộ nhớ từng instance, chưa xác nhận IP qua proxy Vercel.
- npm audit tại gốc và backend đều 0 theo cấu hình cài hiện tại. Không đưa phụ thuộc tùy chọn trở lại. Git bỏ qua backend/.env. Quét theo mẫu URI, khóa, tên tệp nhạy cảm và Git history không phát hiện giá trị khớp. Không bảo đảm loại trừ mọi rò rỉ.
- HEAD trên Live Server thư mục gốc trả 404 cho backend/.env nhưng 200 cho đường dẫn thư mục backups/mongodb/ và backend/src/mail.js. Không đọc backup, chưa kết luận có ai tải được. Dừng Live Server và dùng npm run preview. Kiểm tra HTTP cổng tạm với dist trả 404 cho cả ba đường dẫn.
- Build thường 90 HTML, 124.548.647 byte, 574 tham chiếu tĩnh hợp lệ, 45 URL chi tiết có script, gồm product.html cho VF 6 và Kinet. Build local VERCEL=1 đạt, có thêm preview cục bộ khi quét ổ đĩa. Bản cuối đã build lại theo Git. Không có bí mật khớp mẫu trong dist. api/index.mjs chạy cục bộ với Origin Pages cho health, vehicles và pickup trả 200, users/me thiếu token trả 401. Chưa thử rewrite trên hạ tầng thật.

## Nghiệm thu

PASS chỉ áp dụng đúng nội dung ghi trong hàng. BLOCKED do thiếu cấu hình, phiên hay quyền triển khai. NOT TESTED chưa thực hiện trong đợt này. EMULATOR ONLY là kết quả cũ nếu ghi rõ. Pages vẫn chạy mã cũ.

| Hạng mục | Local | Pages | Vercel |
|---|---|---|---|
| Google Login mới, đăng xuất và ghi nhớ | NOT TESTED · phiên thật đã dùng | PASS theo người dùng trước sửa cho đăng nhập | BLOCKED |
| Email/Password | EMULATOR ONLY trước đây | PASS theo người dùng trước sửa cho đăng nhập | BLOCKED |
| Xác minh, gửi lại, quên mật khẩu | NOT TESTED lại | BLOCKED | BLOCKED |
| Chính sách tối thiểu 8 | FAIL | FAIL | BLOCKED |
| Hồ sơ UID khớp lịch mới | PASS | FAIL trước sửa | BLOCKED |
| Yêu thích và lịch sử ghi mới | NOT TESTED · đã thấy 2 và 2 bản ghi | FAIL trước sửa | BLOCKED |
| Lái thử và email xác nhận | PASS | FAIL trước sửa | BLOCKED |
| Đặt ô tô và xe máy | PASS chọn điểm và kiểm giá, NOT TESTED ghi mới | BLOCKED | BLOCKED |
| Bảo dưỡng | PASS chọn điểm ô tô, BLOCKED xe máy, NOT TESTED ghi | BLOCKED | BLOCKED |
| Phụ kiện, lưu so sánh, lưu ba dự toán | NOT TESTED ghi | BLOCKED | BLOCKED |
| Hủy đơn, lịch và các thư còn lại | NOT TESTED thật | BLOCKED | BLOCKED |
| Phân quyền hai UID thật, thu hồi | BLOCKED | BLOCKED | BLOCKED |

Atlas sau thử có 45 xe, 489 showroom, 6.486 trạm, 1 user đã xác minh, 2 yêu thích, 2 lịch sử, 5 lịch lái thử và 1 đơn xe. Bốn collection bảo dưỡng, phụ kiện, so sánh, dự toán đều trống. Không migration hoặc xóa dữ liệu.

Edge dùng hồ sơ riêng, không Playwright. Đã mở form ở VI/EN/FR/DE với giao diện sáng/tối, chiều rộng 390, 420, 820, 1200, 1440, không thấy tràn ngang ở mẫu thử. Kiểm tra trang chủ, tìm VF 3 trong Quick Search, chuyển tab VF 3, trang so sánh, ba công cụ, phụ kiện và danh sách bản đồ. Phiên có WebGL tạo canvas, hai tab hiện 594 và 6.532 địa điểm gồm dữ liệu xe máy. Không có quyền GPS. Chưa xác nhận độ chính xác GPS, mọi cluster, mọi menu, tương tác 3D, animation, đủ tổ hợp ngôn ngữ và thiết bị hay đồng bộ liên miền. Chưa thực hiện deploy.


## C?p nh?t production Atlas v? x?c nh?n ng??i d?ng ? 13/12/2026

- Atlas 0.0.0.0/0 gi?p k?t n?i Vercel. Health v? catalog sau deploy cu?i ??u 200. Vehicles 45, showrooms 489, charging stations 6,486. VF 3 c? 182 ?i?m l?i th? v? 171 ?i?m nh?n.
- L?i catalog 400 xu?t hi?n trong l?c chuy?n deployment. Sau deployment cu?i Ready, routes catalog v? vehicle detail tr? 200. B?n cu?i kh?ng ch?a diagnostic logger.
- Ng??i d?ng x?c nh?n Google Login th?nh c?ng, email x?c nh?n l?i th? Resend ?? ??n. Atlas ghi l?ch m? ph?ng m?i. Cleanup gi? l?ch nh?ng chuy?n cancelled, x?a m?t favorite v? hai history ph?t sinh trong b?i th?. Hi?n Atlas c? favorites 1, view_history 3, test_drives 7, orders 1.
- Token gi? tr? 401, origin l? tr? 403, CORS cho ph?p Pages/local. npm audit hai g?i 0; tests/fullstack.mjs pass. Validator c? ? 12 collections. Unique index Firebase UID, vehicle ID, favorites/history, v? tr?ng th?i ch? ??t xe/l?i th? hi?n c?. usersInfo b? t? ch?i b?i MongoDB user n?n ch?a x?c nh?n role tr?c ti?p. Rate limiting hi?n l? in-memory m?i function instance, kh?ng ph?i b? gi?i h?n ph?n t?n.
- Resend API list tr? 401 restricted_api_key, v? v?y kh?ng th? ??c tr?ng th?i qua API. Ng??i d?ng x?c nh?n th? ??n.
- ??n ? t? v? xe m?y ch?a ki?m th? qua phi?n th?t.
- Atlas 0.0.0.0/0 cho ph?p m?i IP ??n cluster. ??y l? r?i ro b?o m?t cao h?n allowlist gi?i h?n. Vercel Hobby c? IP ??ng, n?n ch?a c? allowlist ?n ??nh ph? h?p. Thu h?p quy?n database user v? ??ng /0 sau khi c? ph??ng ?n egress ???c ph?p. Kh?ng n?ng g?i ho?c t? ? ch?nh danh s?ch Atlas.
