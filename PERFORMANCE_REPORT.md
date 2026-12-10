# Báo cáo tối ưu hiệu năng

## Phạm vi và cách đo

Workspace bắt đầu với Git sạch và không có xung đột. Bản đối chứng được xuất từ HEAD `87c671a`. Các lượt đo dùng Chromium trên cùng máy với website được phục vụ dưới `/vinf21/`.

- Desktop local ở 1440 × 900 dùng HTTP không nén. Mỗi tuyến có ba lượt cache lạnh và ba lượt cache ấm. Kết quả lấy trung vị sau khi giao diện đã dựng và chờ thêm 1,6 giây. Số lượt tải gồm cả tài nguyên được lấy từ cache.
- Lighthouse 13.0.1 đo VF 9, ba lượt cho mỗi cấu hình. Dùng cấu hình mobile mô phỏng 150 ms RTT, khoảng 1,6 Mbps và CPU chậm 4 lần. LCP desktop local và LCP mobile mô phỏng có điều kiện đo khác nhau.
- Ba lần đọc HTML công khai của VF 9 trên GitHub Pages có TTFB 117–812 ms, trung vị 164 ms. TTFB local lạnh của VF 9 đo được 4–7 ms. Phép đo GitHub Pages chỉ tải HTML nên chưa xác định được độ trễ của từng ảnh hay từng module. 

## Kết quả

| Tuyến | Lượt tải lạnh trước → sau | MB lạnh trước → sau | LCP local lạnh trước → sau | CLS lạnh trước → sau |
| --- | ---: | ---: | ---: | ---: |
| VF 9 | 96 → 53 | 6,60 → 1,44 | 752 → 316 ms | 0,158 → 0,031 |
| Trang chủ | 115 → 43 | 5,64 → 1,62 | 696 → 328 ms | 0,094 → 0,004 |
| Danh mục | 92 → 56 | 3,22 → 1,30 | 640 → 332 ms | 0,214 → 0,031 |
| Tra cứu địa điểm | 98 → 61 | 1,74 → 1,19 | 456 → 264 ms | 1,181 → 0,007 |
| Dự toán trả góp | 74 → 36 | 0,94 → 0,38 | 424 → 264 ms | 0,095 → 0,026 |

| Tuyến | Lượt tải ấm trước → sau | LCP local ấm trước → sau |
| --- | ---: | ---: |
| VF 9 | 96 → 53 | 224 → 88 ms |
| Trang chủ | 115 → 41 | 168 → 96 ms |
| Danh mục | 92 → 56 | 156 → 64 ms |
| Tra cứu địa điểm | 98 → 61 | 84 → 80 ms |
| Dự toán trả góp | 74 → 36 | 128 → 56 ms |

Trong phép đo cache ấm, máy chủ thử nghiệm trả về 304 cho HTML và trình duyệt dùng lại tài nguyên đã lưu. Dữ liệu truyền được ghi nhận khoảng 300 byte mỗi tuyến ở cả hai bản. Đây là chính sách cache của phép đo local.

| VF 9, Lighthouse mobile | Bản gốc | Mã nguồn tối ưu | Bản build `dist/` |
| --- | ---: | ---: | ---: |
| Performance | 60 | 76 | 82 |
| LCP | 18,81 giây | 4,81 giây | 4,04 giây |
| CLS | 0,098 | 0,026 | 0,026 |
| Total Blocking Time | 51 ms | 31 ms | 51 ms |

Dung lượng HTML, CSS, JS và JSON phục vụ website, chuẩn hóa về LF, là **4.543.071 → 4.553.763 byte**. Số byte mã nguồn tăng nhẹ do có thêm mô tả ảnh và logic tải theo nhu cầu. JavaScript trình duyệt thực sự tải lúc mở VF 9 lạnh giảm từ **602.335 xuống 332.666 byte** và từ 74 xuống 39 lượt tải script. Repo gốc phục vụ ES Modules trực tiếp. Bản build mới xuất **52 tệp JavaScript, 2.032.732 byte**, và **109.550 byte CSS** cho toàn bộ website. Số này gồm cả các chunk chỉ dùng khi mở công cụ hoặc khi cần dữ liệu dự phòng.

## Thay đổi

- `js/app.js`, `js/destinations.js`, `js/destination-services.js`, `js/navigation.js` và `js/quick-search.js` tải bộ dựng trang và tính năng theo nhu cầu. Tìm kiếm nhanh chỉ tải khi mở hoặc nhấn Ctrl/Cmd + K.
- `js/swipe.js`, `js/home.js` và `js/vehicle-features.js` giữ ảnh cũ khi ảnh mới đang tải. Carousel chuẩn bị ảnh liền kề khi đến gần viewport. Ảnh tab tính năng tải khi cần.
- `js/large-suv.js`, `pages/vf8.html`, `pages/vf9.html` và ảnh hero WebP bổ sung cho phép trình duyệt chọn ảnh theo chiều rộng và phát hiện ảnh LCP ngay trong HTML. `js/catalog.js`, `data/catalog-thumbnails.js`, `assets/catalog-thumbs/` và script Pillow tạo 31 ảnh thẻ có kích thước phù hợp. Ảnh gốc vẫn được giữ.
- `assets/fonts/Mulish.woff2`, manifest và CSS dùng một khai báo phông, ưu tiên WOFF2. Dung lượng phông từ 211.988 xuống 77.132 byte. Đã đối chiếu đủ 936 mã ký tự trong cmap và trục trọng lượng 200–1000. Logo header dùng ảnh dẫn xuất 13.620 byte từ ảnh gốc 114.422 byte.
- CSS dùng chung giữ khoảng trống khi app chưa dựng nội dung. Các HTML chi tiết xe và locator khai báo CSS ngay trong đầu trang. `js/vehicle-viewer.js` tạm dừng tự xoay cục bộ ngoài viewport. 2D vẫn là mặc định và thư viện WebGL, GLB hoặc iframe 3D chỉ được yêu cầu khi chọn chế độ 3D.
- `scripts/build.cjs`, `package.json`, lockfile và `.gitignore` cung cấp build tùy chọn với esbuild, chia chunk, loại mã chết, minify CSS/JS và đặt tên có hash. HTML giữ nội dung và khoảng trắng. `data/vehicle-viewers.js` phân biệt bản thử local và đầu ra công khai. `dist/` loại trừ GLB Lux A2.0 local. Cấu hình triển khai hiện tại được giữ nguyên.
- `scripts/audit-i18n.cjs` chờ bộ xem xe gắn vào trang trước khi kiểm tra. Các catalog FR/DE bổ sung hai nhãn phát hiện qua kiểm thử và ghi provenance. Các bài kiểm thử ảnh chủ động tải ảnh đang hoãn khi kiểm tra toàn bộ nguồn ảnh.

Không có Service Worker đăng ký trong mã nguồn. Các ảnh `gallery-1.webp` và `eco.webp` đã được đối chiếu bằng URL đầy đủ. Không có lượt tải lặp URL trong trung vị của VF 9. Một vài lượt tải video trang chủ trùng URL vì trình duyệt đọc các khoảng byte. Kiểm kê mã băm phát hiện hai cặp tệp ảnh giống byte, khoảng 82 KB, và giữ nguyên để tránh ảnh hưởng các tuyến sử dụng chúng.

## Kiểm thử và giới hạn

- Chromium ở 1440, 768 và 390 px đã kiểm tra carousel trang chủ, ảnh responsive VF 9, tải gallery khi chọn, tìm kiếm nhanh, giữ ngôn ngữ qua trang, đổi giao diện, 2D/3D và danh mục.
- Bản `dist/` phục vụ được 89 tuyến và 87 đích HTML nội bộ dưới `/vinf21/`. Bài kiểm tra không ghi nhận lỗi JavaScript hay tài nguyên local trả lỗi trong các trạng thái đã mở.
- Audit i18n chế độ strict đạt 100% chuỗi quan sát được ở VI, EN, FR và DE trên 89 tuyến. Không phát hiện chuỗi bỏ sót trong các trạng thái của bài kiểm tra.
- Kiểm thử thông số đạt 126 tổ hợp gồm 42 mẫu xe × 3 viewport. Kiểm thử ảnh, màu, zoom và gallery đạt 15 tổ hợp trên VF 5, VF 9, Kinet, Viper và Lux A2.0. Kiểm thử locator đạt cả ba viewport và sáu tình huống dữ liệu. Kiểm thử fixture WebGL xác nhận xoay, zoom, màu, chế độ giảm chuyển động và phương án dự phòng.
- Bộ hồi quy cũ của tài khoản có lỗi đóng menu bằng Escape đã tái hiện trên bản gốc trong đợt audit trước. Bài kiểm thử mô phỏng còn lại đạt ở 1440, 768 và 390 px.
- Mục tiêu CLS và dung lượng dưới 2 MB đạt trong các lượt đo nêu trên. Lighthouse mobile 90 và LCP mobile 2,5 giây chưa đạt. INP thực tế chưa được xác minh. TBT là chỉ số phòng lab riêng.
- Clip thứ hai của trang chủ vẫn khoảng 28,6 MB và được tải khi tới lượt phát, ngoài cửa sổ đo ban đầu. Chất lượng và thứ tự video giữ nguyên. Chưa áp dụng Draco, Meshopt hoặc KTX2 lên GLB. Tệp này chỉ xuất hiện khi người dùng chủ động mở 3D, nên việc nén cần kiểm tra riêng chất lượng và chi phí giải mã.

Phần còn tốn thời gian trong phép đo mobile là chuỗi CSS/JS chặn lúc dựng trang và dung lượng ảnh dưới màn hình đầu tiên. Để tiếp tục tiến gần mục tiêu, ưu tiên đo CSS thiết yếu theo từng loại trang, đối chiếu chất lượng nếu mã hóa lại video thứ hai và đo INP trên thiết bị thật sau khi có dữ liệu sử dụng.
