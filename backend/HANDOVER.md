# VinFast project backend handover

Node.js 24 recommended, Express 5, Mongoose 9 and Firebase Admin SDK 13. The backend lives in `backend/`. The local frontend syncs Firebase profiles on sign-in and session restore. Firebase browser authentication continues to run independently.

## Local setup

```sh
cd backend
npm install
# Edit .env and replace <db_password> with the Atlas database user's password.
npm run dev
```

`backend/.env` is ignored by Git. `backend/.env.example` has placeholders. Never paste credentials into source, issues, chat, frontend builds or logs. Atlas Network Access must allow the development network, and the database user needs the minimum read/write role for database `vinf21`.

Health check: `GET http://localhost:3000/api/health`. When connected it returns HTTP 200 and `database: connected`. Without a database connection it returns HTTP 503.

## Data import

From `backend/`, run `npm run import:data:check` for a local source and duplicate-ID check. To import, fill `MONGODB_URI` first and run `npm run import:data`. It upserts by the existing source `id`, uses unordered batches, and never drops a collection. A second run reports inserts and updates. Vehicle records with duplicate model IDs are combined, keeping the shared specification record authoritative and retaining extended product fields where not overridden.

The importer reads shared vehicle specifications plus extended products, all 489 primary showroom records, and all 6,486 full charging-station shard records. Station source metadata, original fields, coordinates, quality flags and references are kept. Scooter supplemental locator sources are not included in the showroom or station collections.

## Firebase Admin setup

Run npm start in backend and serve the frontend on port 5500. Use HTTP on localhost or 127.0.0.1 and port 3000 for the API. See API.md for the endpoints. The users validator migration for lastLoginAt has already run on vinf21. For another existing environment, back up first and run npm run db:migrate:user-sync once. It requires collMod privileges and a unique firebaseUid index.

FIREBASE_PROJECT_ID defaults to vinf21-9fd1e. Signature verification uses Google's public certificates and requires outbound HTTPS. No private key is required. Leave the Auth emulator disabled. With FIREBASE_CHECK_REVOKED=false, a previously issued token may remain usable until expiry after logout, revocation or account disablement.

For immediate revocation and disabled-account checks grant firebaseauth.users.get to a server identity, configure Application Default Credentials and set FIREBASE_CHECK_REVOKED=true. If workload identity is unavailable, configure FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY together in the server secret store. Verification fails closed on credential or lookup failure. Never ship credentials to browsers.

## Local verification

Use the same tab on http://127.0.0.1:5500/ for Google sign-in, navigation and logout. After signing in again, open /js/local-sync-check.html in that tab. The local diagnostic uses the current Firebase session, repeats the sync and compares all three responses to the active UID. Expect three HTTP 200 results and matching UIDs. After logout expect no session. The diagnostic is excluded from the public build.

On Atlas a rollback-only transaction tested three writes for one UID, readback, stable createdAt and monotonic lastLoginAt. No test record remained. Invalid signatures, missing tokens and incorrect audiences returned 401. These checks are independent of live Google sign-in.

During the local Google test, all three endpoints returned HTTP 200 with matching UIDs. Atlas changed from zero to one user. After sign-out and a new sign-in, lastLoginAt advanced beyond createdAt while the count remained one. Profile readback matched all eight projected fields.

## Full-stack handover

Read ../DEPLOYMENT.md before hosting. Use the repository root, api/index.mjs and vercel.json. Local API and browser integration share routes. See API.md for request fields and ../IMPLEMENTATION_STATUS.md for test scope. The migration for preferences and unique indexes is complete on vinf21.

Backend modules are catalog.js for public reads, member.js for scoped lists and cancellation, booking.js for verified submissions, mail.js for Resend and limits.js for throttling. Frontend modules are js/api.js, member.js, profile.js, forms.js, shop.js and order-pricing.js. Never trust an amount or owner from the browser.

Resend is disabled by default. Five events have four languages. The welcome event uses the first verified profile transition. Creation and cancellation send only after successful database changes. The provider receives an idempotency key per UID, event and record. No retry queue is installed. A failed delivery does not undo a record. To test templates without sending, call template(event, language, item) from src/mail.js and keep MAIL_MODE disabled. Firebase verification and recovery messages use Firebase separately.

## Operational notes

- Atlas connection was verified, and all eight application collections and their schema indexes were created.
- A pre-migration logical backup is in the Git-ignored `backups/mongodb/` directory. The additive migration added timestamps, GeoJSON, validators and spatial indexes while preserving source fields and coordinates.
- Final Atlas count is 45 vehicles, 489 showrooms and 6,486 charging stations, with zero duplicate catalog IDs. Re-import inserted zero new records.
- GeoJSON Points cover 418 showrooms and 6,444 stations. Records without valid coordinates remain without a location.
- Final reported vinf21 storage is 6,152,192 bytes. `sample_mflix` was observed at 178,040,832 bytes and left untouched.
- The local `GET /api/health` endpoint returned HTTP 200 with the database connected.
- Decide retention, deletion and consent rules before storing user activity.
- Re-audit before enabling optional Firebase services, verify cross-account isolation in Preview, add distributed throttling and collect verified service data.
- Set Vercel secrets and test deployed HTTPS, CORS and Firebase token verification.

## Giai đoạn cuối

library.js xử lý bản lưu cá nhân. simulations.js xử lý bảo dưỡng và đơn phụ kiện. Các luồng dùng lại Firebase UID, lịch sử, mẫu mã hiển thị và Resend. Migration chỉ bổ sung bốn collection. Danh mục phụ kiện tiếp tục dùng snapshot phiên bản trong repo. Cần bổ sung bằng chứng nguồn cho trung tâm bảo dưỡng xe máy trong MongoDB trước khi mở lựa chọn tương ứng.

Cấu hình MAIL_MODE=disabled trong kiểm thử không gửi thư. Khi có tên miền xác minh, thêm MAIL_FROM và RESEND_API_KEY trong môi trường server rồi bật MAIL_MODE=live khi được phép. Thư được gửi sau khi ghi MongoDB. Khi gửi thất bại dữ liệu vẫn tồn tại. Hiện không có hàng đợi gửi lại.
