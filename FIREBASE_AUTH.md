# Đăng nhập Google cho website đồ án

Đây là website đồ án độc lập. Tài khoản Firebase chỉ dùng cho dự án này. Website không cung cấp dịch vụ tài khoản chính thức của VinFast.

## Cấu hình và chạy thử

1. Trong Firebase Console, chọn dự án `vinf21-9fd1e`. Đối chiếu cấu hình Web App trong Project settings với `firebaseConfig` ở `js/firebase-auth.js`. Giữ nguyên `authDomain` là `vinf21-9fd1e.firebaseapp.com`.
2. Trong Authentication → Sign-in method, bật Google và đặt email hỗ trợ. Nếu màn hình đồng ý OAuth đang ở chế độ thử nghiệm, dùng tài khoản được phép thử.
3. Trong Authentication → Settings → Authorized domains, kiểm tra `localhost`, `127.0.0.1` và `datn19.github.io`. Nhập tên miền, bỏ giao thức, cổng và đường dẫn repo.
4. Mở bằng Live Server hoặc chạy `npm run build` và phục vụ thư mục `dist` qua HTTP cục bộ. Không mở bằng `file://`. Cho phép popup và bộ nhớ trình duyệt.
5. Khi chuyển sang Vercel, thêm hostname triển khai vào Authorized domains, cập nhật giới hạn HTTP referrer nếu có và kiểm tra lại popup qua HTTPS. Phiên đăng nhập thuộc từng origin, nên người dùng cần đăng nhập lại trên tên miền mới.

## Các tệp và luồng phiên

- `js/firebase-auth.js` tải Firebase App và Auth Modular 13.4.0 từ CDN chính thức khi trình duyệt rảnh hoặc người dùng mở tài khoản. Cập nhật cả hai URL cùng phiên bản. Không khởi tạo Analytics, Firestore hay dịch vụ backend.
- `observeAccount(listener)` trả hàm hủy đăng ký. Listener nhận `null` hoặc hồ sơ gồm `uid`, `displayName`, `email`, `photoURL`, `emailVerified`. Chờ thông báo đầu tiên trước khi kết luận về phiên hiện có. Nếu CDN lỗi, thao tác mở tài khoản sẽ thử tải lại.
- `signInWithGoogle(remember, language)` gọi GoogleAuthProvider với `prompt=select_account`, chỉ dùng quyền cơ bản OpenID, email và hồ sơ. Bật Ghi nhớ phiên dùng `browserLocalPersistence`. Tắt dùng `browserSessionPersistence` trong tab hiện tại. Firebase quản lý thông tin phiên. `signOutAccount()` gọi Firebase signOut.
- `js/navigation.js` và `css/styles.css` quản lý modal, trạng thái chờ, lỗi, ảnh đại diện và menu. `data/english.json`, `locales/fr.json`, `locales/de.json` bổ sung bản dịch trên nội dung tiếng Việt. `js/destination-services.js` hiển thị thông tin quyền riêng tư.
- `js/demo-account.js` chỉ dành cho email và mật khẩu thử nghiệm cục bộ. IndexedDB lưu mã băm email, salt và bộ kiểm tra PBKDF2. Trải nghiệm nhanh và form demo chỉ đặt cờ `vinfast-demo-signed-in`. Không dùng cờ đó để cấp quyền hoặc liên kết tài khoản. Không nhập mật khẩu thật vào form demo. Google xác thực trong cửa sổ của Google.
- Yêu thích và lịch sử xem vẫn lưu trên thiết bị. Đăng xuất Google không xóa chúng. Không tự ghi mật khẩu hoặc token vào bộ nhớ trình duyệt, URL, log hoặc công cụ phân tích.

Website hiện không đăng ký service worker. Nếu bổ sung sau này, bỏ qua yêu cầu OAuth, Firebase Auth, `/__/auth/`, yêu cầu có Authorization và phản hồi dữ liệu riêng tư khi lưu cache.

## Hợp đồng backend MongoDB dự kiến

Backend chưa được triển khai. Khi bổ sung API, gọi từ module frontend như sau, thay `apiOrigin` bằng origin HTTPS tin cậy do ứng dụng cấu hình.

```js
import { getFirebaseIdToken } from './firebase-auth.js';

async function fetchMyProfile(apiOrigin) {
  const token = await getFirebaseIdToken();
  if (!token) throw new Error('Authentication required');
  return fetch(new URL('/api/me', apiOrigin), {
    headers: { Authorization: 'Bearer ' + token },
    cache: 'no-store',
  });
}
```

1. Server đọc Bearer token, khởi tạo Firebase Admin SDK cho đúng dự án bằng danh tính máy chủ hoặc kho bí mật. Không đặt OAuth Client Secret, khóa Service Account hoặc MongoDB URI trong frontend, Git hay thư mục build.
2. **Bắt buộc** gọi `getAuth().verifyIdToken(idToken)` trên server trước khi truy vấn dữ liệu người dùng. Từ chối token thiếu, sai hoặc hết hạn bằng HTTP 401. Kiểm tra thu hồi khi cần. Phân quyền theo tài nguyên và trả 403 khi người dùng thiếu quyền.
3. Tạo chỉ mục duy nhất cho `users.firebaseUid`. Tìm hoặc upsert theo `decoded.uid` đã xác minh. Không dùng email làm khóa liên kết và không tin UID, vai trò hay trạng thái xác minh do JavaScript gửi trực tiếp. Chỉ đồng bộ trường hồ sơ cần thiết.
4. Giới hạn CORS cho các origin được phép. Không ghi log Authorization. Đặt `Cache-Control: no-store` cho phản hồi riêng tư. Nếu API báo token hết hạn, frontend có thể gọi `getFirebaseIdToken(true)` và thử lại một lần.

## Kiểm thử trước khi phát hành

- Đăng nhập Google với tài khoản thử nghiệm. Kiểm tra chọn tài khoản, tự đóng modal, tên và avatar. Hủy popup rồi thử lại. Firebase có thể mất vài giây để nhận biết cửa sổ đã đóng.
- Với cả hai trạng thái Ghi nhớ phiên, tải lại và chuyển trang trong cùng tab. Đóng tab rồi mở mới để phân biệt hai chế độ. Kiểm tra đăng xuất và tải lại. Thử riêng từng origin.
- Kiểm tra lỗi mạng, chặn popup, tên miền chưa cho phép, VI/EN/FR/DE, hai theme và màn hình nhỏ. Xác nhận demo không cấp ID token khi Firebase đã đăng xuất.
- Đợt tích hợp đã mở và hủy popup thật ở hai origin cục bộ. Luồng thành công và khôi phục phiên được kiểm tra bằng SDK mô phỏng trong trình duyệt thử nghiệm. Cần kiểm tra lại với tài khoản Google thực và bản GitHub Pages đã triển khai.

Tài liệu Firebase hướng dẫn [đăng nhập Google](https://firebase.google.com/docs/auth/web/google-signin), [duy trì phiên](https://firebase.google.com/docs/auth/web/auth-state-persistence) và [xác minh ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens).
