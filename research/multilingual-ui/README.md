# Kiểm tra giao diện đa ngôn ngữ VinFast

Mốc đối chiếu là giao diện VI tại commit `7bb0a03`. Mỗi phiên Chromium mở trang ở VI rồi lần lượt chọn EN, FR và DE bằng nút ngôn ngữ thật. Cùng một tuyến, kích thước cửa sổ, chế độ sáng/tối và trạng thái tương tác được dùng khi so sánh các ngôn ngữ.

## Hình ảnh trước và sau

- [Navbar và bộ chọn nhóm xe ở 1051 px](navbar-and-vehicle-selector.png). Các nhãn DE về một dòng. Cụm chọn xe trở lại gần đúng chiều rộng của VI, với hai nút bằng nhau.
- [So sánh xe ở 390 px](compare-mobile.png). Tiêu đề FR từ ba dòng còn một. Phần giới thiệu dùng đúng thuật ngữ ở cả bốn ngôn ngữ. Mép của bộ chọn và hai nút thao tác được căn theo cùng một cột trên mobile.
- [VF 9 ở 390 px, Dark Mode](vf9-mobile-dark.png). Giá FR trở lại một dòng. Vị trí ảnh và khu vực chọn phiên bản khớp với VI. Nội dung hiển thị đúng đơn vị VND.

## Các vấn đề tìm thấy và cách sửa

| Khu vực | Phát hiện trong trình duyệt | Thay đổi |
| --- | --- | --- |
| Navbar và mega menu | Nhãn dài cạnh tranh chiều rộng với các nút tiện ích. Một số mục DE xuống hai dòng ở ngưỡng desktop. | Nhãn ngắn riêng theo ngữ cảnh, khoảng cách linh hoạt với các mục căn giữa theo chiều dọc. |
| Trang chủ | Chiều rộng các nút chọn nhóm xe phụ thuộc độ dài từng bản dịch. | Hai hoặc ba cột bằng nhau. Điều chỉnh đệm ngang ở tablet để tên nhóm VI cũng vừa một dòng. |
| Tab chi tiết xe | Những nhãn dịch ngắn làm các tab co lại và dồn về một bên. | Dùng chiều rộng nội tại của nhãn VI làm mốc tối thiểu. Nhãn dài hơn vẫn có thể mở rộng và chỉ nhãn hiện tại được công bố cho công nghệ hỗ trợ. |
| So sánh, tin tức, sửa chữa | Ba trang ở DE tràn ngang ở 390 px. Tiêu đề FR của trang so sánh đẩy các bộ chọn xuống rõ rệt. | Rút gọn tiêu đề theo ngữ cảnh, cho nội dung chính ngắt dòng khi cần, thống nhất cột điều khiển của trang so sánh trên điện thoại. |
| Tìm kiếm nhanh | Gợi ý dịch dài làm các nút nở ngang. Ô tìm kiếm có thể ép rộng hơn hộp thoại. | Dùng nhãn ngắn ở phần gợi ý và cho ô nhập thu hẹp theo khung. Kết quả vẫn dùng tên và mô tả đầy đủ. |
| Chuyển ngôn ngữ khi cuộn | Độ cao đoạn văn phía trên thay đổi, làm nội dung đang đọc lệch khỏi vị trí cũ. | Chốt vị trí nội dung ngay trước khi áp dụng tài nguyên dịch đã tải. Sau khi cập nhật nhãn, bù đúng phần chênh lệch và dùng focus không cuộn trên bộ chọn ngôn ngữ. |
| Từ ngữ và số liệu | Bản dịch cũ có `%s` sót lại, nhầm nghĩa mục đồng sơn, một số giá trị cốt lõi Vingroup sai nghĩa và đơn vị của thể tích khoang hàng EC Van bị dịch nhầm. | Hiệu đính riêng các khóa liên quan. Giữ nguyên số liệu 2.600 lít, tên và cấu hình xe, phân biệt các chuẩn đo NEDC và WLTP. |
| Menu tài khoản | Sau khi tạo tài khoản hoặc đăng nhập, menu mở nhưng không được đăng ký với bộ điều phối navbar. Phím Escape không đóng menu. | Dùng cùng một hàm mở menu thành viên cho cả ba điểm vào. Kiểm tra đóng menu và trả focus trong bài kiểm tra tài khoản. |

## Kết quả Chromium

| Chỉ số | Trước, Light Mode | Sau, Light Mode | Sau, Light và Dark Mode |
| --- | ---: | ---: | ---: |
| Lượt hiển thị ở 1440, 768, 390 px | 1.068 | 1.068 | 2.136 |
| Lượt đo thành phần | 108.801 | — | 217.447 |
| Trường hợp nhãn navbar xuống dòng | 450 | 0 | 0 |
| Trang tràn ngang | 3 | 0 | 0 |
| Cảnh báo tỷ lệ điều khiển | 659 | 56 | 112 |
| Cảnh báo nhịp dòng tiêu đề | 27 | 2 | 4 |
| Lỗi thời gian chạy | 0 | 0 | 0 |

Lượt đo toàn trang cuối ghi nhận 135 URL liên kết nội bộ khác nhau. Giá trị CLS tích lũy tới lúc đo ở phân vị 95 của Light Mode là khoảng 0,106 cả trước và sau. Giá trị cao nhất khoảng 0,796 ở tuyến VF 6 trong điều kiện kiểm thử, xuất hiện ngay ở VI trước thay đổi. Chỉ số này bao gồm lúc dựng trang ban đầu. Bài đo riêng khi đổi ngôn ngữ trên VF 9 có chênh lệch vị trí đọc là **0 px** ở cả 1440 px chế độ sáng và 390 px chế độ tối.

- **Navbar và liên kết.** Toàn bộ 11 nhóm mega menu, 68 lần điều hướng mỗi cấu hình và tổng cộng 1.088 lượt nhấp/chạm thành công. Bộ kiểm tra chạy 16 cấu hình từ bốn ngôn ngữ, hai theme và desktop/mobile. Kiểm tra thêm bàn phím khi nội dung trang chủ chưa tải và URL dẫn thẳng tới mục phiên bản VF 9.
- **Đổi ngôn ngữ.** Giữ nguyên cấu hình xe, màu, mức zoom, tab tính năng, theme, vị trí đọc và dữ liệu biểu mẫu. Phản hồi cũ về muộn không ghi đè lựa chọn sau cùng. Có ba yêu cầu JSON trong phiên thử lặp bốn ngôn ngữ, một cho mỗi ngôn ngữ ngoài VI. Không có yêu cầu mô hình trước khi người dùng chọn 3D.
- **Hồi quy các chức năng khác.** Kiểm tra tài khoản, yêu thích và lịch sử xe. Kiểm tra trả góp, danh mục, so sánh, công cụ dự toán và trang chủ ở ba kích thước. Kiểm tra locator khi có dữ liệu, dữ liệu rỗng, HTTP 404, JSON hỏng, ngoại tuyến và dịch vụ không khả dụng. Trình xem qua các kiểm tra kéo, điều khiển bàn phím, màu, zoom, WebGL, tự xoay, giảm chuyển động và phương án dự phòng.
- **Đối chiếu ảnh và trạng thái mở.** Lượt bổ sung trên 11 tuyến có 352 cấu hình, gồm ngưỡng desktop 1051 px. Lượt chạy lại riêng trang chủ và trang so sánh sau các chỉnh sửa cuối có 64 cấu hình. Cả hai lượt đều qua chế độ kiểm tra nghiêm ngặt.

### Độ bao phủ bản dịch

| Ngôn ngữ | Chuỗi được kiểm tra có bản dịch | Độ bao phủ |
| --- | ---: | ---: |
| VI | 19.292 / 19.292 | 100% |
| EN | 19.512 / 19.512 | 100% |
| FR | 19.562 / 19.562 | 100% |
| DE | 19.551 / 19.551 | 100% |

`audit-i18n.cjs --strict` kiểm tra 89 tuyến ở mỗi ngôn ngữ và rà 173 tệp nguồn, phát hiện 3.796 chuỗi ứng viên. Trước khi sửa bổ sung, bộ kiểm tra tìm thấy nhãn lái thử VF Wild còn bằng tiếng Việt trong FR. Bảng cập nhật kết quả các tuyến VF Wild, VF 9 và So sánh từ lượt xác minh sau cùng. Các số đếm là lượt nội dung được kiểm tra trong trình duyệt. Chúng thay đổi tùy những trạng thái động được mở và độ dài bản dịch.

## Phạm vi và cách đọc kết quả

- Audit bố cục bao phủ 89 tuyến phát hiện từ các trang HTML, danh mục tuyến và cấu hình trình xem. Hệ thống kiểm tra navbar, tab, các nút, biểu mẫu, tiêu đề, bảng, footer và các khối nội dung khác. URL nội bộ có query hoặc fragment được ghi nhận riêng.
- Bài kiểm tra mở rộng dùng Chromium ở 1440, 1051, 768 và 390 px, với hai theme và bốn ngôn ngữ, trên trang chủ, chi tiết xe mẫu, đăng ký lái thử, so sánh và các trang dịch vụ có chênh lệch. Các trạng thái có đo thêm gồm mega menu, kết quả tìm kiếm VF 9, hộp thoại tài khoản và tab đặc điểm xe.
- Chỉ số dịch đếm các chuỗi có thể kiểm tra từ nội dung DOM và tài nguyên của các trạng thái đã duyệt. Chuỗi hợp lệ có thể giống nhau giữa các ngôn ngữ, như tên mẫu xe. Kiểm tra ngữ nghĩa vẫn cần xem trực tiếp từng ngữ cảnh.
- Audit bố cục dùng trình duyệt thật. Lượt diện rộng có thể dùng ảnh đại diện nhẹ để giảm thời gian tải. Lượt chụp ảnh kiểm tra ảnh nội bộ thật, ngừng tải video và tài nguyên ngoài để so sánh cùng trạng thái. Hai ảnh minh chứng là ảnh chụp được cắt và ghép, giữ nguyên phần giao diện.
- Hồi quy đổi ngôn ngữ mô phỏng phản hồi FR chậm, chuyển nhanh sang DE, lặp lại các ngôn ngữ đã tải và kiểm tra số lượt tải JSON trong phiên. Bài kiểm tra tích hợp 3D dùng iframe mô phỏng Sketchfab để kiểm tra việc giữ nguyên phần tử khi đổi ngôn ngữ. Bài riêng của viewer chạy WebGL với mô hình kiểm thử.

## Chênh lệch và giới hạn còn lại

- Tiêu đề VF 8 Thế hệ mới ở 390 px vẫn có thể chiếm hai dòng bằng FR/DE. Các nhãn Vingroup, pin, bảo dưỡng và hình thức thanh toán còn một số chênh lệch chiều rộng vì các từ tương đương dài hơn. Mở các trang này ở VI rồi chuyển sang FR/DE để đối chiếu. Các số liệu, tên mẫu và tên thế hệ đầy đủ được giữ trong nội dung sản phẩm.
- Hộp thoại tài khoản ngoài VI cao hơn khoảng 19–20 px ở một số cấu hình khi nội dung mô tả xuống dòng. Mở từ nút tài khoản trước khi đăng nhập để so sánh. Những hàng mô tả có thể đổi số dòng tùy ngôn ngữ.
- Đo trên Chromium với viewport giả lập. Safari, Firefox, thiết bị thật, bộ nhớ đệm HTTP khi triển khai, video bên ngoài và camera bên trong nội dung Sketchfab thật chưa được đo trong lượt này.

## Chạy lại

Cần Node.js và Playwright với Chromium. Nếu dùng Playwright đã cài bên ngoài thư mục dự án, đặt `PLAYWRIGHT_PATH` trỏ tới gói Playwright.

```sh
node scripts/audit-multilingual-ui.cjs --strict
node scripts/audit-i18n.cjs --strict
node tests/multilingual-state.cjs
node tests/mega-menu-navigation.cjs
node tests/vehicle-viewer-modes.cjs
node tests/course-upgrades.cjs
```

`audit-multilingual-ui.cjs` mặc định xuất JSON vào thư mục tạm. Đặt `UI_REPORT` để đổi đường dẫn, `UI_PAGES`, `UI_WIDTHS` và `UI_THEMES` để lọc, `UI_INTERACTIVE=1` để đo trạng thái mở, `UI_REAL_IMAGES=1` để tải ảnh thật và `UI_SCREENSHOTS` để lưu ảnh. Lệnh `--strict` trả lỗi khi có lỗi trình duyệt, tràn toàn trang, chồng navbar, navbar desktop xuống dòng hoặc nội dung điều khiển bị cắt. Các chênh lệch nhẹ về nhịp dòng và kích thước vẫn có trong JSON để soát bằng mắt.

## Tệp thay đổi

- CSS dùng chung và trang chủ gồm `css/styles.css`, `css/home.css`, `css/home-reference.css`.
- Bộ đổi ngôn ngữ và các thành phần dùng chung gồm `js/language.js`, `js/language-selector.js`, `js/navigation.js`, `js/components.js`, `js/home-chrome.js`, `js/home.js`, `js/quick-search.js`, `js/vehicle-features.js`.
- Dữ liệu nhãn và ghi nhận hiệu đính gồm `data/english.json`, `locales/vi.json`, `locales/fr.json`, `locales/de.json`, `locales/coverage-provenance.json`.
- Công cụ và minh chứng gồm `scripts/audit-multilingual-ui.cjs`, `tests/multilingual-state.cjs`, `tests/course-upgrades.cjs`, báo cáo và ba ảnh đối chiếu trong thư mục này.
