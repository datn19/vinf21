# Nhãn điều khiển một dòng

[Ảnh Chromium trước và sau](single-line-scooter-tiers.png) đối chiếu bộ chọn hạng xe máy điện bằng VI ở 769 px chế độ sáng và DE ở 1051 px chế độ tối. [Ảnh mobile ở 320 px](single-line-scooter-mobile.png) cho thấy cả ba nhãn VI cùng nằm trên một dòng.

## Phạm vi sửa

- Navbar, bộ chọn ngôn ngữ, tab mega menu, liên kết công cụ và thẻ điều hướng hậu mãi. Trên điện thoại hẹp, thẻ điều hướng dạng chữ chuyển sang một cột.
- Bộ chọn nhóm ô tô, ba phân hạng xe máy điện, tab thông số và tính năng, bộ chọn mẫu xe, nút hành động và nhãn lọc nhanh. Các tab không co nhỏ theo chiều ngang. Nhóm nhiều tab có thể cuộn trong vùng của nhóm.
- CTA showroom, dự toán, lái thử, nguồn xem VF 6 360°, và nút mở nội dung tài liệu, dịch vụ, bảo hành và chính sách. Nút accordion giữ riêng chỗ cho biểu tượng mở/đóng.
- Hộp thoại tài khoản và tìm kiếm nhanh, cùng nhãn trạng thái dữ liệu. Nhãn kết quả tìm kiếm có cột đủ rộng cho nội dung. Trang trạng thái bố trí thông tin theo hai hàng ở mobile.
- Bộ chọn hạng xe máy điện giữ nền và trạng thái Soft Highlight. Chiều cao phần bấm giữ theo dòng chữ và đệm dọc. Ở viewport 320 px, đệm ngang giảm trước khi chữ chạm mép.

## Lượt đo và cách chạy lại

Trước khi sửa, Chromium ghi nhận 200 trường hợp nhãn xuống dòng hoặc vượt khung trong 712 lượt hiển thị ở 390 và 1440 px, chế độ sáng. Ví dụ ở 769 px, cả ba nhãn VI “Cao cấp”, “Trung cấp”, “Phổ thông” xuống dòng. Ở desktop DE, ngay cả “Premium” và “Mittelklasse” cũng bị ngắt giữa chữ.

Lượt chạy toàn site đo 2.848 lượt hiển thị trên 89 tuyến, ở 320, 390, 768 và 1440 px, hai theme và bốn ngôn ngữ. Chromium ghi nhận 0 nhãn điều khiển ngắn bị tách dòng hoặc vượt khung, 0 lượt tràn ngang toàn trang và 0 lỗi JavaScript. Điều hướng bằng chuột, chạm và bàn phím được kiểm tra bằng bộ test mega menu. Bộ kiểm tra đổi ngôn ngữ, tài khoản, danh mục, so sánh, dự toán và locator cũng chạy qua.

Lượt bổ sung trên bảy tuyến kiểm tra các điểm đổi bố cục 481, 520, 521, 769 và 1051 px. Sau khi mở rộng hai thẻ pin và sạc ở 1051 px, 72 cấu hình trang chủ chạy lại qua chế độ nghiêm ngặt, bao gồm mọi nhóm mega menu, tìm kiếm nhanh, bộ chọn ngôn ngữ và tài khoản.

Chạy `node scripts/audit-multilingual-ui.cjs --strict` với `UI_WIDTHS=320,390,768,1440`. Đặt `UI_INTERACTIVE=1` và `UI_PAGES=index.html` để kiểm thêm mọi nhóm mega menu, bộ chọn ngôn ngữ đang mở, gợi ý và kết quả tìm kiếm, tài khoản và thao tác chọn từng hạng scooter. Audit đo từng dòng văn bản trong điều khiển hiển thị, cả khi đang ở VI, rồi kiểm tra phần chữ ra ngoài khung và tràn ngang toàn trang.

Phép đo thực hiện bằng Chromium với viewport giả lập. Lượt quét toàn site còn 178 ghi nhận về kích thước thành phần và nhịp dòng tiêu đề. Đây là các phép so sánh với VI, gồm cả nội dung tiêu đề dài và các tab có từ dài chiếm nhiều chiều ngang hơn. Nhãn trong menu thả xuống do hệ điều hành vẽ và bản dịch dài trong phần mô tả nằm ngoài phép đo nhãn điều khiển ngắn.

## Tệp triển khai

- `css/styles.css`, `css/home.css`, `css/home-reference.css` và `css/data-status.css` xác định quy tắc một dòng, độ rộng track và cách xếp nhóm ở viewport hẹp.
- `js/language.js`, `js/components.js` và `js/home-chrome.js` áp dụng nhãn ngắn theo ngữ cảnh. Các điểm dùng chung và nội dung nút liên quan nằm trong `js/app.js`, `js/company-pages.js`, `js/data-status.js`, `js/destination-products.js`, `js/destination-services.js`, `js/navigation.js`, `js/product.js`, `js/support-pages.js` và `js/vf6-sections.js`.
- `locales/vi.json`, `data/english.json`, `locales/fr.json`, `locales/de.json` và `locales/coverage-provenance.json` lưu nhãn và nguồn gốc hiệu đính. `scripts/audit-multilingual-ui.cjs` kiểm số dòng và chiều rộng trong trình duyệt.

## Bản dịch điều khiển

Các nhãn trong bảng dùng cho điều khiển nhỏ. Dữ liệu sản phẩm, mô tả và khóa tiêu đề vẫn dùng bản dịch riêng.

| Nhãn VI | EN | FR | DE |
| --- | --- | --- | --- |
| Xe cá nhân | Passenger Cars | Particuliers | Privat |
| Xe dịch vụ | Fleet Vehicles | Pros | Gewerbe |
| Tìm kiếm showroom & trạm sạc | Find Showrooms & Chargers | Showrooms et bornes | Showrooms & Ladestationen |
| Dự toán chi phí lăn bánh | On-Road Costs | Coût de mise en route | Zulassungskosten |
| Tính chi phí sử dụng | Running Costs | Coût d’utilisation | Betriebskosten |
| Chính sách bảo hành xe máy | Scooter Warranty | Garantie scooters | Rollergarantie |
| Chính sách bảo hành xe máy ↗ | Scooter Warranty ↗ | Garantie scooters ↗ | Rollergarantie ↗ |
| Chọn đúng tài liệu cho xe | Vehicle Documents | Documents du véhicule | Fahrzeugdokumente |
| Bảo hành và dịch vụ | Warranty & Service | Garantie et service | Garantie & Service |
| Đọc văn bản đầy đủ | Read the Full Policy | Lire le texte complet | Vollständiger Text |
| Đặt lịch dịch vụ mô phỏng | Book Service (Demo) | Rendez-vous (démo) | Servicetermin (Demo) |
| Đặt lịch mô phỏng | Booking (Demo) | Réservation (démo) | Terminbuchung (Demo) |
| Hợp đồng hiện có | Existing Contracts | Contrats en cours | Laufende Verträge |
| Thông số và tư vấn | Specs & Advice | Fiche et conseils | Daten & Beratung |
| Nguồn và giới hạn | Sources & Limits | Sources et limites | Quellen & Hinweise |
| Bảo hành xe đã mua | Earlier Purchases | Achats antérieurs | Frühere Käufe |
| Bảo hành khi pin chai? | Battery Wear | Usure de la batterie | Akkuverschleiß |
| Lái thử Evo Grand — mô phỏng | Evo Grand Test Ride (Demo) | Essai Evo Grand (démo) | Evo Grand Probefahrt (Demo) |
| Tính trả góp từ tổng lăn bánh → | Estimate Financing → | Estimer le crédit → | Finanzierung berechnen → |
| Dự toán lăn bánh Evo Grand Premia → | Evo Grand Premia Costs → | Coût Evo Grand Premia → | Evo Grand Premia Kosten → |
| Tìm Showroom & Trạm sạc ↗ | Showrooms & Charging ↗ | Showrooms et bornes ↗ | Showrooms & Ladepunkte ↗ |
| Tạo phiếu lựa chọn mô phỏng | Create Demo Summary | Créer le récapitulatif | Demo-Übersicht erstellen |
| Tra cứu sổ bảo hành | Warranty Booklet | Carnet de garantie | Garantieheft |
| Thời hạn theo mẫu xe | Warranty by Model | Garantie par modèle | Garantie nach Modell |
| Tra cứu đúng hồ sơ | Find Vehicle Records | Trouver le dossier | Fahrzeugakte finden |
| Xem VF 6 360° | View VF 6 in 360° | Voir le VF 6 à 360° | VF 6 in 360° ansehen |
| Trải nghiệm đăng ký lái thử | Book a Demo Test Drive | Réserver un essai (démo) | Probefahrt buchen (Demo) |
| Tìm Showroom & Trạm sạc | Showrooms & Charging | Showrooms et bornes | Showrooms & Ladepunkte |
| 1. Đặt hẹn | 1. Book Service | 1. Prendre rendez-vous | 1. Termin buchen |
| Trải nghiệm nhanh | Try as Guest | Essayer sans compte | Als Gast testen |
| Còn thiếu | Incomplete | Partiel | Unvollständig |
| Xe xăng lịch sử | Historic Petrol Cars | Essence historique | Benziner (Archiv) |
| Chính sách bảo hành | Warranty | Garantie | Garantie |
| Dịch vụ bảo dưỡng | Maintenance | Entretien | Wartung |
| Dịch vụ sửa chữa | Repairs | Réparation | Reparatur |
| Thông tin cứu hộ | Roadside Assistance | Dépannage | Pannenhilfe |
| Tra cứu tài liệu hướng dẫn | Owner’s Manuals | Manuels | Handbücher |
| Tra cứu xưởng dịch vụ | Find a Service Center | Trouver un atelier | Werkstatt finden |
| Đặt lịch dịch vụ | Book Service | Prendre rendez-vous | Servicetermin buchen |
| Pin và trạm sạc Ô tô điện | Car Battery & Charging | Batterie et recharge auto | Autoakku & Laden |
| Pin và trạm sạc Xe máy điện | Scooter Battery & Charging | Batterie et recharge scooter | Rollerakku & Laden |
