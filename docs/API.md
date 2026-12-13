# Backend API

Base path: `/api`. JSON responses. Firebase sessions use the profile sync endpoint.

## Health

`GET /api/health`

- HTTP 200: `{"status":"ok","database":"connected","timestamp":"..."}`
- HTTP 503: the process cannot currently reach MongoDB.

This reports connection state only. It does not expose MongoDB host, URI, credentials or collection contents.

Verified on 2026-12-13 against the local backend and Atlas. The endpoint returned HTTP 200 with `status: ok` and `database: connected`.

## Firebase Google and password sessions

Send `Authorization: Bearer <Firebase ID token>`. Responses use `Cache-Control: no-store`. Profile sync ignores the body. Never send credentials in URLs or log headers.

| Route | HTTP 200 |
| --- | --- |
| GET /api/auth/check | Verified uid and authenticated flag. No database access. |
| POST /api/auth/sync | Upserts the current user's profile and returns it. Safe to repeat. |
| GET /api/users/me | Returns the current user's synced profile. Returns 404 before first sync. |

Profile fields are firebaseUid, displayName, email, photoURL, emailVerified, createdAt, updatedAt and lastLoginAt and optional preferences. Optional claims may be absent. The API never accepts a target UID or privileges from the client.

Firebase Admin checks signature, issuer, audience and expiry for project vinf21-9fd1e. HTTP 401 covers missing or invalid tokens, 403 covers other providers, 503 indicates unavailable verification or database connectivity, and 500 indicates an unexpected profile error. Revocation checks require additional setup in HANDOVER.md.

Local browser origins default to http://localhost:5500 and http://127.0.0.1:5500. API_ALLOWED_ORIGINS replaces this list with comma-separated exact origins. Allowed preflight returns 204, other origins receive 403 on preflight. Vercel defaults to https://datn19.github.io and also accepts its own HTTPS origin. CORS does not grant account access.

## Public catalog

GET /api/vehicles, /api/showrooms and /api/charging-stations return {items,total,page,limit}. Append /:id for the full record by source ID. Vehicle summaries include productId for frontend aliases. The map uses the entire compact station index. Showrooms require all pages or the complete static set. Station details fall back to the province file.

- q searches literal text. page starts at 1, limit defaults to 50 and cannot exceed 100. sort accepts id, name and -name.
- Vehicles support type (car, scooter, bus, bicycle), segment, minPrice, maxPrice in VND and price or -price sort. Filtering accepts any matching priced variant. Sorting uses starting price.
- Locations support province, ward and type. Pass lat and lng together for nearest-first results, optional radius in metres. distanceMeters uses the 2dsphere index.
- GET /api/locations/:service/:id returns eligible showrooms by vehicle ID. Services are pickup and test-drive. Empty results prevent confirmation.

## Private operations

All routes require a Firebase Bearer token. Use application/json for bodies up to 8 KiB. X-Site-Language accepts vi, en, fr or de for transactional messages.

| Method and path | Meaning |
|---|---|
| PUT /api/users/preferences | Save language and theme (light or dark) |
| GET /api/favorites | Product IDs for this UID |
| PUT or DELETE /api/favorites/:id | Save or remove by product or vehicle ID |
| GET /api/history | All viewed product IDs ordered by last view |
| PUT /api/history/:id | Record a view or update its time |
| DELETE /api/history | Clear own viewing history |
| GET /api/orders or /api/test-drives | Own records, page starts at 1, 50 per page |
| GET /api/orders/:id or /api/test-drives/:id | One owned record, excluding contact information |
| POST /api/orders or /api/test-drives | Create a simulation with a verified email |
| POST /api/orders/:id/cancel or /api/test-drives/:id/cancel | Conditional transition from pending to cancelled. Drives must still be current |

Creation requires vehicleId, variantId, showroomId, province and a UUID v4 requestId reused on retry. Orders also require color (exact palette name) and accessory (allowed ID or none). Drives require date YYYY-MM-DD in Vietnam and a Vietnamese mobile phone. All fields are strings. Extra fields including prices are rejected. Server derives configuration and estimates. Response contains code, status, vehicleSnapshot and, for orders, priceSnapshot. code is the display reference (DH or LT plus three groups). Use _id only for detail and cancellation API calls. Test-drive records retain vehicleSnapshot.serviceVerified. False or absent means the service is unverified. The simulated test-drive selector includes typed car showrooms and existing scooter directory entries without requiring service evidence. Car pickup requires service evidence. Scooter pickup may use existing scooter directory entries for simulation with serviceVerified=false. Province must exactly match the selected location. The server stores the source address when available.

400 invalid input, 401 missing/invalid token, 403 forbidden origin/provider or unverified email, 404 unavailable resource, 409 conflicting duplicate or unavailable transition, 413 oversized JSON, 429 rate limit, 503 dependency unavailable. Limits per process are 240 requests/minute per IP and six creation attempts per UID per service per ten minutes.

## So sánh và dự toán cá nhân

`GET /api/saved-comparisons` và `GET /api/saved-estimates` trả tối đa 100 mục theo thời gian cập nhật. `POST` tạo mục mới. `GET /:id`, `PUT /:id` và `DELETE /:id` đọc, cập nhật hoặc xóa một mục thuộc UID từ token. Mục của UID khác trả 404.

- So sánh nhận `{name, vehicles: [{modelId,variantId}]}` cho hai đến bốn cấu hình khác nhau. Model ID là ID dùng trên Catalog. Server đối chiếu biến thể với MongoDB.
- Dự toán nhận `{name,tool,inputs,totals,calculatedAt}`. Tool là installment, on-road-cost hoặc operating-cost. inputs là bản đồ giá trị chuỗi. totals gồm principal/totalInterest/total/includingDownPayment cho trả góp, registration/total cho lăn bánh, hoặc electricTotal/petrolTotal/difference cho chi phí sử dụng. Server lưu VND. Đây là kết quả mô phỏng của công cụ và không dùng để định giá đơn.
- Giới hạn tên 80 ký tự. Giới hạn 30 lượt lưu mỗi phút theo UID và từng nhóm trên mỗi instance.

## Bảo dưỡng và phụ kiện

- `GET /api/service-locations/:id` trả trung tâm có loại phù hợp và danh sách mã dịch vụ có bằng chứng theo hồ sơ MongoDB.
- `POST /api/service-bookings` nhận `{requestId,vehicleId,showroomId,province,service,date}`. Dịch vụ là maintenance, repair hoặc battery-check khi được xác minh cho trung tâm. Ngày tính theo giờ Việt Nam.
- `POST /api/accessory-orders` nhận `{requestId,items:[{id,quantity}]}`. Server lấy giá từ danh mục nguồn, bỏ SKU thiếu giá và chỉ cho 1–10 sản phẩm mỗi SKU.
- Cả hai route tạo yêu cầu cần email Firebase đã xác minh và requestId UUID v4. `GET` danh sách, `GET /:id` và `POST /:id/cancel` theo cùng quy ước lịch sử hiện có. Mã hiển thị dùng tiền tố BD hoặc PK. Hủy chỉ chuyển trạng thái. Hạn mức tạo là sáu yêu cầu mỗi mười phút theo UID, từng nhóm và từng instance.

## Trạng thái thư nghiệp vụ

Khi tạo hoặc hủy, mailStatus là accepted, forbidden, failed, unknown, disabled, unconfigured, unverified hoặc duplicate. accepted chỉ xác nhận Resend đã tiếp nhận. Trạng thái được trả ngay trong phản hồi, không lưu trong lịch sử. Giữ requestId khi thử lại. Không gửi lại cho bản ghi đã tồn tại.
