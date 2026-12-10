# ĐỒ ÁN THIẾT KẾ WEBSITE VINFAST (IE104)

## 1. Giới thiệu đề tài

Đề tài xây dựng một website tĩnh mô phỏng trang giới thiệu sản phẩm, dịch vụ hậu mãi và các công cụ hỗ trợ khách hàng của VinFast (ô tô điện, xe dịch vụ, xe máy điện, xe đạp điện và hồ sơ xe xăng lịch sử).

Website được thực hiện nhằm vận dụng kiến thức môn **IE104 – Internet và Công nghệ Web (UIT)** với HTML5, CSS3 và JavaScript (ES Modules) thuần, đồng thời đối chiếu đầy đủ các nhóm kiến thức trong [COURSE_KNOWLEDGE_MAPPING.md](./COURSE_KNOWLEDGE_MAPPING.md).

> **Lưu ý:** Đây là sản phẩm phục vụ mục đích học tập, không phải website chính thức của VinFast. Mọi giá bán, thông số, biểu phí và biểu mẫu chỉ mang tính tham khảo/mô phỏng và không tạo giao dịch thật.

## 2. Mục tiêu thực hiện

- Xây dựng hệ thống website nhiều trang (`index.html`, `404.html` và 84 trang trong `pages/`) có bố cục, điều hướng và trải nghiệm tương đồng với website tham khảo.
- Tổ chức dữ liệu tách biệt theo module (`data/`), trình bày thông số kỹ thuật, đặc điểm nổi bật, tùy chọn màu sắc và phiên bản cho **42 mẫu xe**.
- Xây dựng các công cụ tương tác hoàn toàn trên trình duyệt: tìm kiếm/lọc/sắp xếp danh mục, so sánh cấu hình, dự toán lăn bánh, dự toán trả góp (biểu đồ Canvas + xuất CSV), tính chi phí sử dụng xe máy điện, mô phỏng chọn mua (xuất JSON) và đăng ký lái thử mô phỏng.
- Xây dựng bản đồ tra cứu showroom, xưởng dịch vụ và trạm sạc (**596 bản ghi có nguồn**, 477 điểm có tọa độ hiển thị trên Leaflet + MarkerCluster + Geolocation).
- Đảm bảo khả năng thích ứng (responsive) trên máy tính, máy tính bảng, điện thoại và hỗ trợ khả năng tiếp cận (ARIA, điều hướng bàn phím, `prefers-reduced-motion`).

## 3. Công nghệ sử dụng

| Công nghệ | Mục đích |
|---|---|
| HTML5 (Semantic HTML & ARIA) | Cấu trúc tài liệu, bảng dữ liệu dễ tiếp cận, `<dialog>`, `<details>` |
| CSS3 (Flexbox, Grid, Custom Properties) | Giao diện responsive, chuyển động và hỗ trợ `prefers-reduced-motion` |
| JavaScript (ES Modules) | Render trang động, xử lý tương tác, tính toán, lưu trữ cục bộ |
| Canvas API & SVG | Vẽ biểu đồ trả góp, biểu đồ so sánh chi phí vận hành và biểu tượng vector |
| Web Crypto API, IndexedDB & Web Storage | Tài khoản mô phỏng (`PBKDF2` + `SHA-256`), danh sách yêu thích, lịch sử xem |
| Leaflet, MarkerCluster & Geolocation API | Bản đồ tương tác, gom cụm ghim và sắp xếp theo khoảng cách |
| Node.js & Prettier | Xuất/kiểm tra dữ liệu JSON, định dạng mã nguồn và kiểm thử tự động |
| Git, GitHub & GitHub Pages | Quản lý mã nguồn và triển khai website tĩnh |

Website chạy thuần tĩnh bằng HTML, CSS và ES Modules, không sử dụng framework frontend hoặc hệ thống backend.

## 4. Các chức năng đã xây dựng

### 4.1. Trang chủ (`index.html`)

- Video mở đầu phát nối tiếp bằng Video API (`ended` event) và xử lý Promise của `play()`.
- Khu vực trưng bày ô tô và xe máy điện theo nhóm, chuyển mẫu bằng nút bấm hoặc thao tác kéo/vuốt (`swipe.js`).
- Liên kết tới các công cụ hỗ trợ mua xe, phụ kiện chính hãng, hậu mãi, VF eStore và biểu mẫu nhận thông tin mô phỏng.

### 4.2. Danh mục & trang chi tiết 42 mẫu xe

- **Ô tô điện cá nhân:** VF 2, VF 3, VF 5, VF 6, VF 7, VF 8, VF 8 Thế hệ mới, VF 9, VF MPV 7, VF Wild.
- **Ô tô dịch vụ & thương mại:** Minio Green, Herio Green, Nerio Green, Limo Green, EC Van, EBus.
- **Xe máy điện & xe đạp điện:** Kinet, Viper, Evo Grand, Evo Grand Premia, Evo Grand II, Evo Grand Limited, Evo Grand Lite, Evo, Evo Lite, Evo Lite Neo, Vero X, Kyo, Feliz II, Feliz 2025, Feliz 2027, Amio, Amio S, Amio S2, Flazz, Flazz Max, ZGoo, VF DrgnFly.
- **Hồ sơ xe xăng lịch sử:** Fadil, Lux A2.0, Lux SA2.0, President.
- Mỗi trang chi tiết hỗ trợ chuyển màu ngoại thất, phóng to/thu nhỏ góc nhìn (`vehicle-viewer.js`), bảng thông số theo phiên bản và đặc điểm nổi bật theo nhóm.
- **Danh mục (`pages/catalog.html`):** tìm kiếm không dấu, lọc theo nhóm/phân khúc, sắp xếp theo tên và giá hai chiều, đồng bộ tham số URL, lưu xe yêu thích và hiển thị **xe đã xem gần đây** (tối đa 10 mẫu).

### 4.3. Công cụ khách hàng & biểu mẫu mô phỏng

- **So sánh xe (`pages/compare.html`):** đối chiếu 2 cấu hình xe theo từng phiên bản (tải module theo yêu cầu bằng dynamic `import()`), chặn chọn trùng cấu hình và phân tách rõ chuẩn đo NEDC/WLTP.
- **Dự toán chi phí lăn bánh (`pages/on-road-cost.html`):** chọn loại xe, mẫu xe, phiên bản, màu, phương án pin và tỉnh/thành để ước tính biển số và các khoản phí giả định.
- **Dự toán vay trả góp (`pages/installment.html`):** hỗ trợ 2 phương pháp tính (trả đều hàng tháng / gốc trả đều dư nợ giảm dần), vẽ biểu đồ cột chồng gốc–lãi bằng **Canvas API**, hiển thị bảng lịch từng kỳ và **xuất file CSV**.
- **Tính chi phí sử dụng xe máy điện (`pages/operating-cost.html`):** so sánh chi phí điện (tách sạc tại nhà / đổi pin + thuê pin) với xe xăng cùng phân khúc kèm biểu đồ Canvas.
- **Mô phỏng chọn mua (`pages/buy-car.html`, `pages/buy-scooter.html`):** chọn cấu hình và **tải phiếu lựa chọn JSON** (không tạo đơn hàng thật).
- **Đăng ký lái thử & đặt lịch dịch vụ (`pages/test-drive.html`, `pages/service-booking.html`):** kiểm tra hợp lệ biểu mẫu (validation, giới hạn ngày) và hiển thị hộp thoại xác nhận mô phỏng.

### 4.4. Tra cứu Showroom, Xưởng dịch vụ & Trạm sạc (`pages/locations.html`)

- Tải dữ liệu qua `fetch()` từ `data/locator-public.json` kèm kiểm tra toàn vẹn và cơ chế dự phòng sang `data/locator-locations.js`.
- Hiển thị **596 bản ghi có nguồn** (477 điểm bản đồ) bằng Leaflet + MarkerCluster, lọc theo từ khóa/tỉnh thành/phường xã/loại địa điểm, phân trang, định vị **Gần tôi** bằng Geolocation API và mở liên kết chỉ đường.

### 4.5. Tài khoản mô phỏng, Yêu thích & Dịch vụ hậu mãi

- **Tài khoản mô phỏng** (trên header desktop): đăng ký, đăng nhập, đặt lại mật khẩu cục bộ trên trình duyệt; băm email bằng `SHA-256` và mật khẩu bằng `PBKDF2` lưu trong IndexedDB, trạng thái phiên nằm ở `sessionStorage`.
- **Phụ kiện (`pages/accessories.html`, `pages/accessory.html`):** danh mục phụ kiện theo nhóm và trang chi tiết từng sản phẩm.
- **Hậu mãi, tin tức & chính sách:** bảo hành, bảo dưỡng, sửa chữa, cứu hộ, pin & sạc, tra cứu tài liệu PDF (ô tô, xe máy điện, EBus), VF Energy, VF eStore và các trang chính sách tham chiếu.

## 5. Cấu trúc thư mục

```text
vinf21-main/
├── index.html                      # Trang chủ
├── 404.html                        # Trang báo lỗi không tìm thấy
├── pages/                          # 84 trang con (sản phẩm, công cụ, dịch vụ, chính sách)
├── css/                            # 13 file CSS định dạng giao diện & responsive
├── js/                             # 52 module JavaScript (ES Modules)
├── data/                           # 24 file dữ liệu sản phẩm, thông số, màu sắc, địa điểm
├── assets/                         # Hình ảnh, video, font chữ và thư viện Leaflet nội bộ
├── scripts/                        # Script Node.js/Python xử lý & kiểm tra dữ liệu locator
├── tests/                          # Bộ kiểm thử tự động và ảnh kiểm chứng giao diện
├── research/                       # Tài liệu tham khảo lưu trữ trong quá trình đối chiếu
├── COURSE_KNOWLEDGE_MAPPING.md     # Đối chiếu kiến thức IE104 với mã nguồn
├── DESTINATION_CHECKLIST.md        # Kiểm kê hoàn thiện các trang con
├── LOCATOR_COVERAGE_AUDIT.md       # Kiểm kê độ phủ dữ liệu 596 địa điểm
└── README.md                       # Tài liệu giới thiệu dự án
```

## 6. Hướng dẫn chạy và kiểm thử

> **Lưu ý:** Website sử dụng ES Modules (`<script type="module">`) và `fetch()`, vì vậy cần chạy qua một máy chủ HTTP cục bộ (ví dụ `http://localhost:...`) thay vì mở trực tiếp bằng `file://`.

### Cách 1: Chạy bằng Visual Studio Code (Live Server)

1. Mở thư mục `vinf21-main` bằng Visual Studio Code.
2. Cài tiện ích **Live Server**.
3. Nhấp chuột phải vào `index.html` và chọn **Open with Live Server**.

### Cách 2: Chạy máy chủ tĩnh hoặc kiểm tra bằng Node.js

```bash
# Kiểm tra bản xuất dữ liệu locator có đồng bộ không
npm run locator:check

# Xuất lại data/locator-public.json sau khi sửa dữ liệu locator
npm run locator:export

# Kiểm tra / định dạng mã nguồn bằng Prettier
npm run format:check
npm run format
```

Chạy các kịch bản kiểm thử dữ liệu và giao diện (yêu cầu Node.js; các bài test trình duyệt dùng Chromium/Playwright):

```bash
node tests/locator-quality.cjs
node tests/vehicle-spec-fields.cjs
node tests/vehicle-specifications.cjs
node tests/location-locator.cjs
node tests/course-upgrades.cjs
```

### Bản production tùy chọn

```bash
npm ci
npm run build
python -m http.server 8000 --directory dist
```

Bản build trong `dist/` gộp và minify JavaScript/CSS, giữ module tải theo nhu cầu, đặt tên có hash và giữ đường dẫn tương đối khi phục vụ dưới `/vinf21/`. Lệnh build loại mô hình Lux A2.0 chỉ dùng để xem thử local. Có thể tiếp tục phát triển trực tiếp từ mã nguồn bằng Live Server.

Nếu dữ liệu danh mục đổi ảnh, chạy `python scripts/prepare-catalog-thumbnails.py` với Pillow để tạo lại ảnh thẻ đủ điều kiện. Ảnh gốc được giữ trong `assets/`.

## 7. Hạn chế và hướng phát triển

- Website hoàn toàn tĩnh, không có backend/CSDL máy chủ; các chức năng tài khoản, đăng ký lái thử, đặt lịch và mua xe chỉ ở dạng mô phỏng cục bộ.
- Độ phủ dữ liệu địa điểm trên bản đồ chưa đều giữa các tỉnh/thành (chi tiết xem [LOCATOR_COVERAGE_AUDIT.md](./LOCATOR_COVERAGE_AUDIT.md)) và chưa có trạng thái trụ sạc trực tiếp.
- Một số trang đặc điểm nổi bật của xe máy điện chưa đủ ảnh chi tiết riêng từng hạng mục do giới hạn tải ảnh từ nguồn (được ghi chú rõ trong [VEHICLE_FEATURES_CHECKLIST.md](./VEHICLE_FEATURES_CHECKLIST.md)).
- Nút tài khoản hiện đặt ở thanh điều hướng desktop; có thể mở rộng thêm vào menu di động và bổ sung nén video/tối ưu lazy-loading cho các module trang con ở phiên bản kế tiếp.
