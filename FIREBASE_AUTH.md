# Đăng nhập Google cho website đồ án

Đây là website đồ án độc lập. Tài khoản Firebase chỉ dùng cho dự án này. Website không cung cấp dịch vụ tài khoản chính thức của VinFast.

## Cấu hình và chạy thử

1. Trong Firebase Console, chọn dự án `vinf21-9fd1e`. Đối chiếu cấu hình Web App trong Project settings với `firebaseConfig` ở `js/firebase-auth.js`. Giữ nguyên `authDomain` là `vinf21-9fd1e.firebaseapp.com`.
2. Trong Authentication → Sign-in method, bật Google và đặt email hỗ trợ. Nếu màn hình đồng ý OAuth đang ở chế độ thử nghiệm, dùng tài khoản được phép thử.
3. Trong Authentication → Settings → Authorized domains, kiểm tra `localhost`, `127.0.0.1` và `datn19.github.io`. Nhập tên miền, bỏ giao thức, cổng và đường dẫn repo.
4. Mở bằng Live Server hoặc chạy `npm run build` và phục vụ thư mục `dist` qua HTTP cục bộ. Không mở bằng `file://`. Cho phép popup và bộ nhớ trình duyệt.
5. Khi chuyển sang Vercel, thêm hostname triển khai vào Authorized domains, cập nhật giới hạn HTTP referrer nếu có và kiểm tra lại popup qua HTTPS. Phiên đăng nhập thuộc từng origin, nên người dùng cần đăng nhập lại trên tên miền mới.

## Các tệp và luồng phiên

- `js/firebase-auth.js` tải Firebase App và Auth Modular 13.4.0 từ CDN chính thức khi trình duyệt rảnh hoặc người dùng mở tài khoản. Cập nhật cả hai URL cùng phiên bản. Không khởi tạo Analytics, Firestore hay Cloud Functions.
- `observeAccount(listener)` trả hàm hủy đăng ký. Listener nhận `null` hoặc hồ sơ gồm `uid`, `displayName`, `email`, `photoURL`, `emailVerified`. Chờ thông báo đầu tiên trước khi kết luận về phiên hiện có. Nếu CDN lỗi, thao tác mở tài khoản sẽ thử tải lại.
- `signInWithGoogle(remember, language)` gọi GoogleAuthProvider với `prompt=select_account`, chỉ dùng quyền cơ bản OpenID, email và hồ sơ. Bật Ghi nhớ phiên dùng `browserLocalPersistence`. Tắt dùng `browserSessionPersistence` trong tab hiện tại. Firebase quản lý thông tin phiên. `signOutAccount()` gọi Firebase signOut.
- `js/navigation.js` và `css/styles.css` quản lý modal, trạng thái chờ, lỗi, ảnh đại diện và menu. `data/english.json`, `locales/fr.json`, `locales/de.json` bổ sung bản dịch trên nội dung tiếng Việt. `js/destination-services.js` hiển thị thông tin quyền riêng tư.
- Trải nghiệm nhanh chỉ đặt cờ cục bộ và không cấp ID token. Đã gỡ đăng nhập mật khẩu giả. Không đọc lại kho demo cũ, không di chuyển mật khẩu hoặc gộp UID theo email.
- Dữ liệu của khách tách khỏi hồ sơ Firebase. Danh sách của thành viên chỉ ghi thành công sau phản hồi API. Đồng bộ tùy chọn được bật bằng nút trong hồ sơ.

Website hiện không đăng ký service worker. Nếu bổ sung sau này, bỏ qua yêu cầu OAuth, Firebase Auth, `/__/auth/`, yêu cầu có Authorization và phản hồi dữ liệu riêng tư khi lưu cache.

## Đồng bộ hồ sơ với MongoDB

Chạy `npm start --prefix backend` và mở website qua HTTP trên localhost hoặc 127.0.0.1 cổng 5500. Khi Firebase xác nhận hoặc khôi phục phiên, `js/firebase-auth.js` gửi ID token bằng Authorization Bearer tới POST /api/auth/sync trên cùng hostname cổng 3000. Bản HTTPS trên Vercel dùng /api cùng origin. GitHub Pages và chế độ demo không gửi yêu cầu này.

Backend xác minh token trước khi ghi UID, tên, email, trạng thái xác minh, ảnh đại diện và thời gian vào users. Đăng xuất hủy yêu cầu đang chờ và kết thúc phiên Firebase trên thiết bị. Lỗi API không chặn đăng nhập. Tải lại trang sau khi backend hoạt động để đồng bộ lại. Xem backend/API.md và backend/HANDOVER.md về CORS, Vercel và giới hạn kiểm tra thu hồi.

Để kiểm thử, đăng nhập Google, chuyển trang, đăng xuất rồi đăng nhập lại cùng tài khoản. Kiểm tra mã HTTP 200 của POST trong Network, chỉ một hồ sơ cho UID đó, createdAt giữ nguyên và lastLoginAt phản ánh lần đăng nhập mới. GET /api/users/me cần cùng loại ID token. Không sao chép token hoặc xuất nhật ký mạng.

## Kiểm thử trước khi phát hành

- Đăng nhập Google với tài khoản thử nghiệm. Kiểm tra chọn tài khoản, tự đóng modal, tên và avatar. Hủy popup rồi thử lại. Firebase có thể mất vài giây để nhận biết cửa sổ đã đóng.
- Với cả hai trạng thái Ghi nhớ phiên, tải lại và chuyển trang trong cùng tab. Đóng tab rồi mở mới để phân biệt hai chế độ. Kiểm tra đăng xuất và tải lại. Thử riêng từng origin.
- Kiểm tra lỗi mạng, chặn popup, tên miền chưa cho phép, VI/EN/FR/DE, hai theme và màn hình nhỏ. Xác nhận demo không cấp ID token khi Firebase đã đăng xuất.
- Sau khi đăng nhập trên 127.0.0.1, mở /js/local-sync-check.html trong cùng tab để kiểm tra ba API bằng phiên hiện tại. Trang này chỉ hoạt động trên cổng 5500 của 127.0.0.1 và không được đóng gói vào bản public. Atlas đã ghi nhận một UID duy nhất sau nhiều lần đồng bộ. Cần kiểm tra riêng bản GitHub Pages khi triển khai.

Tài liệu Firebase hướng dẫn [đăng nhập Google](https://firebase.google.com/docs/auth/web/google-signin), [duy trì phiên](https://firebase.google.com/docs/auth/web/auth-state-persistence) và [xác minh ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens).

## Email và mật khẩu

Trong Firebase Console → Authentication → Sign-in method, bật Email/Password bên cạnh Google. Settings → Password policy, đặt tối thiểu 8 ký tự và bật chế độ yêu cầu. Giao diện gọi validatePassword theo chính sách Firebase khi tạo mới. Kiểm tra Templates cho xác minh và đặt lại mật khẩu, hostname chuyển hướng và cơ chế chống dò email.

Đăng ký gọi createUserWithEmailAndPassword, updateProfile rồi sendEmailVerification. Mở liên kết và quay lại hồ sơ để xác nhận hoặc yêu cầu gửi lại. Quên mật khẩu chỉ cần email, dùng sendPasswordResetEmail. Không đưa mật khẩu qua Express. Nếu trùng email, dùng phương thức ban đầu. Backend nhận Google và password, chỉ nhận yêu cầu đặt xe hoặc lái thử khi email_verified là true. Kiểm tra thu hồi cần quyền bổ sung theo backend/HANDOVER.md.

Đã thử đăng ký, xác minh, đăng nhập và khôi phục trong Firebase Auth Emulator cô lập. Chính sách Firebase hiện cho phép tối thiểu 6 ký tự. Cần nâng lên 8 để đồng bộ. Chưa gửi email hoặc tạo tài khoản thử thật. Khi được phép hãy kiểm tra tài khoản mới, email trùng, liên kết hết hạn, đăng xuất, đăng nhập lại, khôi phục mật khẩu và UID trong Atlas.

## Kiểm tra thu hồi khi phát hành

Backend Vercel Production bật verifyIdToken với kiểm tra thu hồi. Preview/local có thể bật cùng đường dẫn bằng FIREBASE_CHECK_REVOKED=true để xác nhận quyền. Cần danh tính server có firebaseauth.users.get. Dùng ADC phù hợp môi trường hoặc cấu hình credential server qua kho bí mật. Nếu không truy vấn được Firebase, API cá nhân trả lỗi và không chấp nhận token theo đường dự phòng.

Trong Firebase Console bật Email/Password, bật yêu cầu tối thiểu 8 ký tự, kiểm tra Authorized domains và mẫu email. Thử xác minh, đăng xuất, đăng nhập lại và đặt lại mật khẩu trên tài khoản thử khi được phép gửi. Không gửi mật khẩu hoặc khóa riêng qua chat.
