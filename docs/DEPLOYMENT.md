# Triển khai VINf21

## Production ngày 13/12/2026

Đã phát hành thủ công bằng Vercel CLI trên Hobby, dự án dat1911/vinf21. Website https://vinf21.vercel.app dùng API cùng origin. Health ở https://vinf21.vercel.app/api/health. Dự án chưa liên kết Git. Mỗi lần đổi biến Production cần redeploy để biến có hiệu lực.

Build dùng Node 24, function sin1. Khi đóng gói CLI chỉ đưa mã runtime và tài nguyên công khai, bỏ .env, khóa, backup, node_modules, tệp nghiên cứu và bản nháp theo .vercelignore. Dùng --archive=tgz. Video vinfast-intro2.mp4 được tải từ Pages trong quá trình build nếu thiếu và kiểm tra SHA-256. Khi thay video nguồn, đối chiếu lại checksum trong scripts/build.cjs. Video đã build được phục vụ trực tiếp từ Vercel.

Kiểm tra GET health sau mỗi lần phát hành. Khi trả 503 với server-selection và 3 node, kiểm tra Network Access từ môi trường function đến Atlas. Không ghi URI vào log. [Static IP của Vercel](https://vercel.com/docs/connectivity/static-ips) chỉ có trên Pro và Enterprise. Không dùng IP tạm như một cấu hình cố định, không mở toàn Internet. Xem [hướng dẫn Atlas](https://www.mongodb.com/docs/atlas/security/ip-access-list/).

## Cấu hình

1. Dùng Node 24 tại gốc repo. Chạy npm ci --include=dev và npm ci --prefix backend --omit=dev --omit=optional. Backend nhập module dùng chung từ js và data nên cần toàn bộ cấu trúc mã nguồn.
2. Local chạy npm start --prefix backend. Dùng 127.0.0.1 cổng 5500 để phục vụ riêng dist sau npm run build. Không chia sẻ thư mục chứa .env hay backup trên mạng. js/api-origin.js đã đặt pagesBackend bằng https://vinf21.vercel.app. Chỉ khi GitHub Pages được cập nhật thì mã mới có hiệu lực trên đó.
3. Vercel chọn thư mục gốc, preset Other, Node 24. vercel.json cài hai bộ dependency, build dist và chuyển /api/* tới api/index.mjs. Vercel đặt VERCEL=1. js/api.js dùng /api cùng origin trên HTTPS ngoài github.io. Không cache API hoặc OAuth bằng service worker.
4. Dùng Atlas hiện có theo quyền được cấp, chỉ dùng dữ liệu thử đã được duyệt trên Preview. Network Access chỉ cho phép IP ra của máy phát triển và dải egress cố định của hosting. Nếu chưa có egress ổn định, cấu hình trước khi mở dịch vụ. Không cho phép toàn Internet. Tài khoản runtime chỉ cần find trên ba catalog, find/insert/update trên users, orders, test_drives và thêm remove trên favorites, view_history. Dùng tài khoản riêng để sao lưu, collMod và tạo index.
5. Atlas vinf21 đã cập nhật. Không chạy lại import. Với môi trường khác từ bản trước, kiểm tra trùng và chạy npm run db:backup --prefix backend trước khi chạy node backend/scripts/enable-workflows.js. Hạn chế quyền đọc bản sao có dữ liệu cá nhân.
6. Firebase Console → Authentication → Settings → Authorized domains thêm hostname Preview và Production. Kiểm tra HTTP referrer, Google, Email/Password và mẫu email theo FIREBASE_AUTH.md.
7. Preview riêng tư kiểm tra trực tiếp /pages/catalog.html, /pages/buy-car.html, ảnh, bản đồ, tải lại, GET /api/health và /api/vehicles?limit=1. GET /api/users/me chưa đăng nhập phải trả 401. Thử hai UID độc lập, hủy đơn, CORS và 429. Kiểm tra trên thiết bị thật trước khi phát hành.

## Biến môi trường backend

| Biến | Thiết lập |
|---|---|
| MONGODB_URI, DB_NAME | URI trong kho bí mật, tên DB vinf21 |
| FIREBASE_PROJECT_ID | vinf21-9fd1e |
| FIREBASE_CHECK_REVOKED | true ở Preview sau khi cấp quyền. Production luôn kiểm tra thu hồi |
| FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY | Chỉ khi dùng credential thủ công cho kiểm tra thu hồi. Ưu tiên ADC |
| API_ALLOWED_ORIGINS | Origin đầy đủ cách nhau bằng dấu phẩy. Đặt https://datn19.github.io cho Pages. Origin HTTPS cùng host được phép tự động |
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
4. Chế độ live với onboarding@resend.dev chỉ dùng để thử với chủ tài khoản. Phải xác minh domain trước khi mở cho người dùng khác. Preview mặc định tắt thư nghiệp vụ. Firebase quản lý thư xác minh và đặt lại mật khẩu riêng.
5. Dùng Vercel Preview riêng tư để kiểm tra responsive, animation, bảng so sánh, bản đồ và 2D/3D. Dùng cùng origin cho API. Kiểm tra build bằng npm run build và health endpoint trước khi promote. Không đưa env, backup hay khóa vào tệp public.

## Checklist phát hành sau kiểm tra 13/12/2026

1. Dừng Live Server đang phục vụ gốc repo, nhất là khi có bản sao Atlas. Sau npm run build dùng npm run preview trên 127.0.0.1:5500, backend cổng 3000 chạy riêng. Kiểm tra API health và terminal. EADDRINUSE là bind thất bại, không chạy thêm bản sao. Khi đổi .env phải khởi động lại đúng listener. Không công khai thư mục repo bằng máy chủ tĩnh.
2. Chỉ khi được duyệt, dùng Git integration ở thư mục gốc, không bật tự phát hành production khi chưa kiểm tra. Riêng tài sản Git đã hơn 113 MB. [Giới hạn Vercel](https://vercel.com/docs/limits) cho upload nguồn bằng CLI gói Hobby là 100 MB. Không suy từ dung lượng dist sang kích thước function. Kiểm tra [giới hạn function](https://vercel.com/docs/functions/limitations) 250 MB sau khi đóng gói. Xác nhận Node 24 và xem log build, rewrite /api/*, chưa có URL trong đợt này.
3. Trong Vercel Dashboard → Project → Settings → Environment Variables, chọn đúng Preview hoặc Production và nhập từng biến trong bảng trên. Không đưa giá trị vào mã frontend. MONGODB_URI lấy từ kho bí mật, DB_NAME dùng vinf21. Atlas Network Access chỉ cấp IP egress đã biết. Nếu chưa có đường mạng phù hợp, dừng bước kết nối. FIREBASE_PROJECT_ID phải khớp Web App. Cấp quyền tối thiểu firebaseauth.users.get cho danh tính backend. Nếu không có ADC, nhập FIREBASE_CLIENT_EMAIL và FIREBASE_PRIVATE_KEY của cùng service account dưới dạng bí mật. Backend hỗ trợ xuống dòng dạng \\n. Đặt FIREBASE_CHECK_REVOKED=true để kiểm thử Preview. Không phát hành nếu kiểm tra token hợp lệ trả 503.
4. Trong Firebase Console → Authentication → Settings → Password policy chọn Require, tối thiểu 8 rồi lưu. Lần kiểm tra này API còn trả ENFORCE 6. Xem [hướng dẫn Firebase](https://firebase.google.com/docs/auth/web/password-auth). Thêm hostname Vercel thực tế vào Authorized domains, không kèm https hoặc path. Giữ Google và Email/Password. Kiểm tra đăng nhập, gửi lại, xác minh từ tab khác, đặt lại mật khẩu và đăng xuất trên hai tài khoản được phép.
5. API_ALLOWED_ORIGINS trên Vercel đặt https://datn19.github.io, có thể thêm origin Vercel cụ thể phân tách bằng dấu phẩy. Cùng origin HTTPS được xử lý trực tiếp. Không đặt /vinf21/ vào CORS. Local giữ hai origin 5500. Trên Preview kiểm tra health, preflight 204 với Authorization, Content-Type và X-Site-Language, origin khác 403, private thiếu token 401. Preview có cơ chế bảo vệ truy cập thì thử cùng origin trước, không mở công khai để bỏ qua bảo vệ.
6. Sau khi có backend HTTPS đã xác minh, gán pagesBackend trong js/api-origin.js bằng origin thật, không path, không dấu gạch cuối. Dùng domain ổn định production cho Pages. Build lại, chỉ công bố dist sau duyệt. Không lưu URL qua tham số trình duyệt. Cả hai frontend dùng chung Firebase và Atlas. Không dùng localhost trên Pages. Bản Pages đọc được hiện dùng js/app.js trực tiếp, cache 600 giây. Kiểm tra hash script, reload và Network sau cập nhật. Xác nhận auth/sync, favorites, history và nghiệp vụ dùng đúng domain.
7. Preview để MAIL_MODE=disabled cho đến khi được phép thử. Đặt RESEND_API_KEY có quyền gửi và MAIL_FROM. Với [giới hạn resend.dev](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain), chỉ gửi đến chủ tài khoản và phải khớp email Firebase đã xác minh. Để gửi người khác, vào [Resend Domains](https://resend.com/docs/dashboard/domains/introduction), thêm domain hoặc subdomain mình kiểm soát, tạo đúng bản ghi DNS do Resend hiển thị cho SPF và DKIM, nhấn Verify và chờ Verified, điều chỉnh phạm vi key, đổi MAIL_FROM sang địa chỉ domain đó rồi bật live. Sau thay đổi biến cần deployment mới khi được phép. Đối chiếu Emails, Logs và hộp thư. HTTP 200 chỉ là tiếp nhận. [Idempotency của Resend](https://resend.com/docs/dashboard/emails/idempotency-keys) giữ khóa 24 giờ, ứng dụng còn kiểm tra bản ghi mới. Không phát lại hàng loạt.
8. Nếu nghi lộ, xoay mật khẩu Atlas theo mục trên. Trong Resend → API Keys tạo khóa thay thế giới hạn Sending access và domain, cập nhật local và Vercel qua kho bí mật, kiểm tra một thư được phép rồi thu hồi khóa cũ. Nếu xác nhận bị lộ, thu hồi ngay. Không gửi khóa trong chat.
9. Trước production chạy node tests/fullstack.mjs, npm audit ở cả hai gói, npm run build. Bổ sung bằng chứng các ô BLOCKED/NOT TESTED trong BUG_FIX_REPORT.md, đối chiếu MongoDB theo UID và mã đơn, thử trên điện thoại khi máy local tắt. Chỉ promote sau xác nhận. Khi có lỗi quay lại bản đã kiểm chứng, giữ nguyên dữ liệu và khóa gửi thư nếu cần.
