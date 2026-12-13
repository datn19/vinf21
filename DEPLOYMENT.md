# Triển khai VINf21

Chưa deploy. Hoàn thành kiểm thử Preview trước khi mở production. Chỉ triển khai khi chủ dự án cho phép.

1. Dùng Node 24 tại gốc repo. Chạy npm ci --include=dev và npm ci --prefix backend --omit=dev --omit=optional. Backend nhập module dùng chung từ js và data nên cần toàn bộ cấu trúc mã nguồn.
2. Local chạy npm start --prefix backend. Dùng 127.0.0.1 cổng 5500 để phục vụ riêng dist sau npm run build. Không chia sẻ thư mục chứa .env hay backup trên mạng. GitHub Pages tiếp tục dùng dist với đường dẫn tương đối và Firebase. API riêng tư không bật trên Pages.
3. Vercel chọn thư mục gốc, preset Other, Node 24. vercel.json cài hai bộ dependency, build dist và chuyển /api/* tới api/index.mjs. Vercel đặt VERCEL=1. js/api.js dùng /api cùng origin trên HTTPS ngoài github.io. Không cache API hoặc OAuth bằng service worker.
4. Dùng Atlas riêng cho Preview. Network Access chỉ cho phép IP ra của máy phát triển và dải egress cố định của hosting. Nếu chưa có egress ổn định, cấu hình trước khi mở dịch vụ. Không cho phép toàn Internet. Tài khoản runtime chỉ cần find trên ba catalog, find/insert/update trên users, orders, test_drives và thêm remove trên favorites, view_history. Dùng tài khoản riêng để sao lưu, collMod và tạo index.
5. Atlas vinf21 đã cập nhật. Không chạy lại import. Với môi trường khác từ bản trước, kiểm tra trùng và chạy npm run db:backup --prefix backend trước khi chạy node backend/scripts/enable-workflows.js. Hạn chế quyền đọc bản sao có dữ liệu cá nhân.
6. Firebase Console → Authentication → Settings → Authorized domains thêm hostname Preview và Production. Kiểm tra HTTP referrer, Google, Email/Password và mẫu email theo FIREBASE_AUTH.md.
7. Preview riêng tư kiểm tra trực tiếp /pages/catalog.html, /pages/buy-car.html, ảnh, bản đồ, tải lại, GET /api/health và /api/vehicles?limit=1. GET /api/users/me chưa đăng nhập phải trả 401. Thử hai UID độc lập, hủy đơn, CORS và 429. Kiểm tra trên thiết bị thật trước khi phát hành.

## Biến môi trường backend

| Biến | Thiết lập |
|---|---|
| MONGODB_URI, DB_NAME | URI trong kho bí mật, tên DB vinf21 hoặc Preview cách ly |
| FIREBASE_PROJECT_ID | vinf21-9fd1e |
| FIREBASE_CHECK_REVOKED | false khi chưa có quyền đọc người dùng Firebase |
| FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY | Chỉ khi dùng credential thủ công cho kiểm tra thu hồi. Ưu tiên ADC |
| API_ALLOWED_ORIGINS | Origin đầy đủ cách nhau bằng dấu phẩy. Để trống nếu chỉ dùng cùng origin trên Vercel |
| MAIL_MODE | disabled mặc định. Chỉ bật live khi có phép |
| RESEND_API_KEY, MAIL_FROM | Chỉ đặt phía server, địa chỉ thuộc tên miền đã xác minh |
| HOST, PORT | Local mặc định 127.0.0.1 và 3000 |

Không đặt FIREBASE_AUTH_EMULATOR_HOST. Không ghi log Authorization, body, URI hoặc biến môi trường. Mỗi instance dùng lại kết nối MongoDB, pool tối đa 8. Thêm giới hạn tập trung khi chạy nhiều instance. Thiết lập thời hạn lưu dữ liệu và chính sách liên hệ.

## Kiểm tra trước khi bật Preview

- Chạy npm ci --prefix backend --omit=dev --omit=optional, npm audit --prefix backend và npm audit tại gốc. Cấu hình đã kiểm tra có 0 cảnh báo. Backend dùng Mongoose 9.13.4, Driver 7.9.1, BSON 7.3.4 và Firebase Admin 13.10.0. backend/.npmrc bỏ dependency tùy chọn. Nếu cần Firestore hay Storage sau này, audit lại với --include=optional và xử lý 8 cảnh báo moderate trước khi bật. Không dùng --force.
- Firebase Console → Authentication → Sign-in method cần bật Email/Password và giữ Google. Trong Settings → Password policy chọn Require và minimum length 8 để khớp website. Chính sách đọc được hiện là 6. Rà Templates, URL chuyển hướng, Authorized domains. Emulator đã kiểm tra luồng chức năng, chưa xác nhận thư thật đến hộp thư. MAIL_MODE chỉ điều khiển Resend, không chặn thư xác minh và đặt lại mật khẩu do Firebase gửi. Không thử bằng địa chỉ thật nếu chưa được phép.
- FIREBASE_CHECK_REVOKED đang false. Firebase Admin kiểm chữ ký, dự án, hạn dùng và nhà cung cấp. Token đã cấp có thể dùng tới khi hết hạn sau đăng xuất hoặc bị thu hồi. Cấp firebaseauth.users.get cho danh tính server qua ADC hoặc credential bảo mật trong môi trường server, sau đó bật FIREBASE_CHECK_REVOKED=true và kiểm tra bằng tài khoản riêng. Không đưa khóa vào project hoặc thư mục public.
- Kiểm tra hai UID thật trên Preview cách ly, rate limit nhiều instance, giao diện máy tính và di động, nguồn ảnh ngoài và chuyển ngôn ngữ. Thử hủy trên bản ghi mới được phép. Không dùng đơn có sẵn làm dữ liệu kiểm thử. Chỉ triển khai khi đã được duyệt. Nếu cần quay lại, tắt gửi thư và quay về bản build đã kiểm chứng, giữ nguyên Atlas.

## Checklist cho các luồng mới

1. Chạy backup và migration giai đoạn cuối trên môi trường được phép. Atlas hiện tại đã chạy. Với Preview khác, dùng bản sao dữ liệu được cấp quyền, chạy migration trước rồi thử hai UID trên cùng origin. Cấp find/insert/update/delete cho hai collection bản lưu. Cấp find/insert/update cho service_bookings và accessory_orders. Tài khoản migration và backup tách riêng khỏi tài khoản runtime.
2. Nếu mật khẩu Atlas từng bị lộ, tạo Database User mới với quyền tối thiểu, thay URI qua env ở máy và kho bí mật Vercel, kiểm tra health rồi thu hồi user hoặc mật khẩu cũ trong Atlas. Mã hóa ký tự đặc biệt trong phần mật khẩu URI. Giữ danh sách Network Access giới hạn theo IP ra đã xác định. Không paste bí mật vào ticket hoặc terminal log.
3. Cấu hình Firebase Authorized domains cho đúng hostname Preview và Production. Production yêu cầu Firebase Admin kiểm tra thu hồi. Preview nên bật FIREBASE_CHECK_REVOKED=true để xác nhận RBAC và kiểm tra token trước khi mở. Thử account A/B, thao tác cập nhật, hủy và chế độ mất kết nối.
4. Chỉ cấu hình Resend live sau khi xác minh domain gửi và được phép. Preview mặc định tắt thư nghiệp vụ. Firebase quản lý thư xác minh và đặt lại mật khẩu riêng.
5. Dùng Vercel Preview riêng tư để kiểm tra responsive, animation, bảng so sánh, bản đồ và 2D/3D. Dùng cùng origin cho API. Kiểm tra build bằng npm run build và health endpoint trước khi promote. Không đưa env, backup hay khóa vào tệp public.
