# VINf21 · 13/12/2026

## Kiểm tra trước triển khai · 13/12/2026

- Đã nâng Mongoose 8.24.13 lên 9.13.4, MongoDB Driver 6.20.0 lên 7.9.1 và khai báo BSON 7.3.4 cho các script sao lưu. npm audit ban đầu báo Mongoose 5.7.6–9.11.4 thuộc nhánh bị ảnh hưởng qua driver. Ba khoảng liên quan đến driver là >=3.3.3 <7.8.0, >=6.11.0 <6.22.0 và >=6.7.0 <7.9.0. Đã đổi tùy chọn cập nhật sang returnDocument, kiểm tra lại kết nối bằng ping và cài sạch từ lockfile. Không dùng --force.
- npm audit trả 0 cho frontend và cấu hình backend triển khai. Tám cảnh báo moderate vẫn liên quan đến các gói tùy chọn Google Cloud nếu cài cả Firestore/Storage. Giữ Firebase Admin 13.10.0, không cài hai dịch vụ này. Kiểm tra Git và 783 tệp văn bản của source/build không phát hiện .env bị đóng gói, URI có mật khẩu, khóa riêng hoặc khóa Resend theo mẫu đã kiểm tra.
- Atlas trả đủ 45 xe, 489 địa điểm và 6.486 trạm sạc. Trên cả 8 collection, không có document vi phạm validator hiện hành hoặc chỉ mục schema bị thiếu. Chạy dry run import, không import lại. Đơn cũ vẫn pending. Có 1 tài khoản, 1 yêu thích, 3 bản ghi lịch sử, 1 đơn và 0 lượt lái thử tại lần kiểm tra cuối.
- Bộ lọc cũ yêu cầu verifiedServices vốn chưa có trên Atlas. Chế độ mô phỏng lái thử hiện chọn được 182 showroom ô tô từ Atlas và 105 showroom xe máy từ data/locator/showrooms-scooter.json. Kiểm tra đúng loại khi lưu, lưu nguyên ID và cờ serviceVerified. Chưa có nơi xác minh dịch vụ lái thử. Không ghép dữ liệu theo tên. Tiêu chí nhận xe của luồng đặt mua vẫn giữ nguyên.
- Đã thử các handler bằng hai UID kiểm thử trong transaction Atlas, gồm hồ sơ, tùy chọn, yêu thích, lịch sử, đặt VF 3, đăng ký lái thử VF 3 và Sadie, gửi lặp, đọc chi tiết, hủy và từ chối hủy lần hai hoặc khác chủ. Toàn bộ giao dịch đã rollback. Kiểm tra HTTP riêng cho API công khai, token thiếu/sai chữ ký/sai dự án, token emulator, CORS và 429. Chưa thử HTTP với hai tài khoản thật.
- Firebase Auth Emulator dùng dự án demo cô lập để kiểm tra đăng ký, xác minh, đăng nhập, đặt lại mật khẩu và đăng nhập lại. Đọc chính sách từ Firebase thật vì emulator không hỗ trợ getPasswordPolicy. Đồng bộ thông tin hồ sơ email hai lần trong giao dịch hoàn tác chỉ tạo một bản ghi. Backend thật từ chối token không có chữ ký của emulator. Không gửi thư thật, không tạo tài khoản Firebase production. Kiểm tra thu hồi đang tắt.
- Thẻ xác nhận và lịch sử dùng chung js/booking-card.js, mã DH/LT dẫn xuất qua backend/src/reference.js. Kiểm tra DOM ngoại tuyến bốn ngôn ngữ, hai theme, mở hộp thoại rồi quay lại, trạng thái đã hủy, lựa chọn showroom và tính tổng. Không thao tác hủy đơn có sẵn. Kiểm thử money-input và locator-quality đạt. Build Vercel cục bộ tạo 90 trang, kiểm tra 664 tham chiếu tĩnh và đủ route 45 mẫu. Chưa kiểm tra trực quan trên trình duyệt/thiết bị thật hoặc hạ tầng Vercel.
- Không xóa dữ liệu có sẵn, commit, push hoặc deploy. Xem DEPLOYMENT.md trước khi mở Preview.

## Nhật ký giai đoạn trước

1. API công khai đã kiểm tra trên Atlas. Sáu route trả 200, số lượng 45/489/6486. Kiểm tra GeoJSON, lọc giá, từ chối tham số lồng, cú pháp Catalog và bản đồ. Chưa thử giao diện trình duyệt.
2. Đã thêm hồ sơ, danh sách và lịch sử theo UID. Atlas kiểm tra ghi lặp favorites/history trong giao dịch hoàn tác. Bốn API từ chối thiếu token. Người dùng đã xác nhận thấy dữ liệu sau đăng nhập Google. Atlas có 1 UID, 1 xe yêu thích, 2 xe đã xem, không trùng hoặc thiếu liên kết. Hồ sơ cho phép lưu tùy chọn ngôn ngữ và giao diện lên Atlas.
3. Giới hạn dịch vụ theo verifiedServices. Atlas có 0 showroom xác minh lái thử. Giao diện chặn gửi, chưa thể chạy luồng thật. Đã kiểm tra 401, ngày quá khứ, lưu lặp và phân tách UID trong giao dịch hoàn tác. Không ghép dữ liệu đại lý theo tên gần giống.
4. Đặt xe bốn bước, bảng màu và phụ kiện theo dữ liệu dùng chung. 171 showroom bán ô tô cho lựa chọn nhận xe dự kiến, 0 điểm xe máy xác minh. Đã kiểm tra tính giá VF3, loại màu sai, 401, transaction đơn trùng và cú pháp. Đã tạo 1 đơn mô phỏng từ giao diện. Atlas xác nhận snapshot đúng tiền và phiên bản. Người dùng đã thấy nút hủy. Đơn vẫn pending. Đã kiểm tra hủy và chặn hủy lặp trên bản ghi thử trong giao dịch hoàn tác.
5. Firebase email/password, xác minh email, đặt lại mật khẩu, bỏ lưu demo nội bộ, Google giữ nguyên. Cú pháp và 401 đạt, Atlas vẫn có 1 hồ sơ. Chưa đăng ký/gửi thư thật. Cần bật Email/Password, cấu hình policy và mẫu email trong Firebase Console.
6. Đã nối Resend mặc định tắt, 5 sự kiện × 4 ngôn ngữ. Kiểm tra escape HTML, bỏ gửi và đơn lặp trên Atlas. Chưa gửi thư thật.
7. Sao lưu 8 collections trước khi chạy backend/scripts/enable-workflows.js. Đã xác minh 3 index unique, preferences không bị ghi đè, truy vấn vượt giới hạn / sai kiểu, chặn CORS, 401 và 429. DOM không trình duyệt kiểm tra chọn VF3, 7 màu, bước tính tổng, không có điểm lái thử, modal đăng ký và quên mật khẩu. money-input, locator-quality và build 90 trang đạt. npm audit frontend 0, backend 2 critical và 8 moderate. Chưa nâng major. Chưa kiểm thử trực quan đa thiết bị hay IDOR qua hai tài khoản thật.
8. Đã tạo cấu hình Vercel cùng origin, chạy thử Express qua api/index.mjs với Atlas, build mô phỏng Vercel 90 trang, kiểm tra 664 liên kết tĩnh và đủ đường dẫn 45 mẫu xe. Không thấy tệp bí mật trong build. Chưa deploy, chưa thử định tuyến trên hạ tầng thật.

## Cập nhật giao diện theo phản hồi

Nút hồ sơ riêng trong menu. Hộp hồ sơ hiển thị 4 tab, ảnh xe, giá, trạng thái, chi tiết và nút hủy bên ngoài phần thu gọn. Đã kiểm tra DOM ở 4 ngôn ngữ và 2 theme với dữ liệu đơn chỉ đọc. Không dùng Playwright. Chưa kiểm tra hình ảnh trên trình duyệt thật sau thay đổi. Đã dọn thư mục jsdom tạm. Trang local-sync-check là công cụ chẩn đoán tài khoản cục bộ của giai đoạn trước, không thuộc build.

## Tệp liên quan trong đợt này

- Backend trong backend/src gồm server.js, db.js, auth.js, users.js, models.js, catalog.js, member.js, booking.js, limits.js, mail.js. Thêm backend/scripts/enable-workflows.js, cập nhật backend/.env.example và backend/api/index.js.
- Frontend trong js gồm api.js, catalog.js, locator-data.js, profile.js, member.js, navigation.js, favorite-store.js, recent-vehicles.js, firebase-auth.js, language-selector.js, destination-services.js, forms.js, shop.js, order-pricing.js, cost-calculations.js, driving-budget.js, customer-tools.js. Gỡ js/demo-account.js. Cập nhật css/styles.css, data/english.json, locales/fr.json, locales/de.json.
- Build và triển khai gồm scripts/build.cjs, api/index.mjs, vercel.json, .vercelignore, .gitignore.
- Tài liệu gồm backend/API.md, backend/DATABASE.md, backend/HANDOVER.md, FIREBASE_AUTH.md, DEPLOYMENT.md, IMPLEMENTATION_STATUS.md.


## Giai đoạn cuối · 13/12/2026

| Nhóm | Kết quả |
| --- | --- |
| Firebase | Giữ Google và luồng email đã qua emulator ở giai đoạn trước. Giữ thông báo đặt lại mật khẩu chung cho cả địa chỉ chưa tồn tại. Production Vercel bắt buộc kiểm tra thu hồi. Chưa xác minh quyền Admin, tài khoản thật hoặc việc thư đến hộp thư trong đợt này. |
| So sánh | Lưu nhiều bảng theo Firebase UID, giữ ID mẫu và phiên bản. Mở, chỉnh, lưu lại và xóa có xác nhận. CRUD và phân quyền đã qua transaction hoàn tác trên Atlas. |
| Dự toán | Lưu cả ba công cụ, gồm đầu vào, kết quả, VND và thời điểm tính. Mở lại để đối chiếu bản đã lưu với lần tính theo đầu vào đã khôi phục. Lăn bánh và trả góp có thể dùng giá tham chiếu của danh mục hiện tại. CRUD đã thử trên Atlas. |
| Bảo dưỡng | 257 trung tâm ô tô đủ nguồn cho mẫu kiểm tra VF 3. Chưa có trung tâm dịch vụ xe máy đủ bằng chứng. Lưu, xem và hủy lịch mô phỏng đã qua transaction hoàn tác trên Atlas. |
| Phụ kiện | Giỏ trên thiết bị, kiểm tra SKU, giá và số lượng ở server, snapshot đơn và hủy có xác nhận. SKU thiếu giá không đặt được. Đọc chéo UID, gửi lặp và giá do trình duyệt gửi bị chặn trong kiểm thử. |
| Email | 36 tổ hợp sự kiện/ngôn ngữ đã kiểm thử HTML. Thư nghiệp vụ yêu cầu email đã xác minh và dùng khóa idempotency hiện có. Chế độ kiểm thử không gửi thật. |
| MongoDB | Sao lưu lúc 11:31:24 UTC ngày 13/12/2026 trước migration. Bổ sung bốn collection, validator và index. Transaction thử đã hoàn tác. |
| Bảo mật | Audit mặc định frontend và backend đều 0. Cài cả phụ thuộc tùy chọn báo 8 moderate, 0 critical. Không đổi MongoDB Driver khỏi 7.9.1 hoặc Mongoose khỏi 9.13.4. Quét tên tệp cấu hình và mẫu URI/key qua Git history không thấy kết quả nghi vấn. Đây là kiểm tra theo mẫu. |

Đã kiểm thử DOM cục bộ cho so sánh, lăn bánh, danh mục và giỏ phụ kiện, chọn trung tâm bảo dưỡng, thẻ xác nhận. Các route riêng tư trả 401 khi không có token. Kiểm thử hai UID xác minh truy vấn dữ liệu và thao tác ở cấp handler trong giao dịch hoàn tác. Cần kiểm thử Preview trên thiết bị thật, hai phiên Firebase thật, xác minh thư thực tế khi được phép và kiểm tra MapLibre/3D trên trình duyệt.

Kiểm tra cuối xác nhận migration chạy lại thành công, dữ liệu hiện có gồm 45 xe, 489 showroom, 6.486 trạm sạc, 1 tài khoản, 1 yêu thích, 1 lịch sử xem và 1 đơn xe đang chờ. Thử mất kết nối trả 503, thiếu token trả 401, origin lạ trả 403, và mô phỏng Resend lỗi bằng fetch cục bộ. Build tạo 90 trang, 664 tham chiếu tĩnh hợp lệ, đủ 45 route chi tiết. Quét 790 tệp văn bản của mã nguồn và build theo mẫu URI/token/private key không phát hiện bí mật. Không chạy Playwright hoặc deploy. Localhost phục vụ bản mới với Resend tắt.
