# VinFast specification update

Source workbook: `VinFast (1).xlsx`. Reviewed 164 data rows in **Bổ sung** and 68 in **Tham khảo**. Spreadsheet row numbers include the header. Only the two requested sheets were read for specification data.

| Outcome | Bổ sung | Tham khảo | Total |
| --- | ---: | ---: | ---: |
| Unique fields added or corrected | 25 | 4 | 29 |
| Existing valid field kept | 130 | 59 | 189 |
| Covered by equivalent fields | 9 | 4 | 13 |
| Unresolved for insufficient evidence | 0 | 1 | 1 |

The existing V3/V4 gap inventory decreased from **50 to 49**. The workbook identified **30 additional-or-existing eligible field targets** after excluding duplicates and equivalent fields, of which 29 were applied and one remains unverified. The inventories overlap at the VF 5 Green vehicle warranty. The union decreased from **79 to 50 unique fields**. This count covers explicit existing gaps and eligible workbook targets. It excludes every theoretical blank created by displaying unrelated models side by side.

## Updates by vehicle

| Vehicle configuration | Updated |
| --- | ---: |
| fadil/reference | 6 |
| lux-a/174-rwd | 7 |
| lux-sa/228-rwd | 8 |
| evo-grand-lite/reference | 3 |
| feliz-2027/reference | 2 |
| vf6/eco | 1 |
| herio-green/reference | 1 |
| vf5-green/green | 1 |

The VF 5 Green warranty is scoped to standard use. Confirm commercial coverage against the vehicle's warranty contract. Existing populated values were retained even where a workbook proposal differed. Examples include Herio Green speaker count and VF 7 Eco tire size. The two Lux ion purification entries replace verified inapplicable markers. The Fadil camera result preserves the equipment-grade distinction.

## Remaining gaps

| Vehicle configuration | Existing tracked fields still missing |
| --- | --- |
| vf-wild/reference | Động cơ xăng mở rộng phạm vi |
| vf3/eco | Khối lượng toàn bộ |
| vf3/plus | Khối lượng toàn bộ, Tăng tốc 0–100 km/h |
| vf6/eco | Quãng đường WLTP |
| vf6/plus | Khối lượng không tải, Tải trọng, Loại pin, Quãng đường WLTP, Lốp, Tốc độ tối đa |
| vf7/eco | Cổng sạc |
| vf7/plus | Khoang hành lý sau, Khoang hành lý khi gập ghế sau, Khối lượng không tải, Tăng tốc 0–100 km/h, Lốp, Cổng sạc |
| vf7/awd | Khoang hành lý sau, Khoang hành lý khi gập ghế sau, Tốc độ tối đa, Tăng tốc 0–100 km/h, Lốp, Cổng sạc, Khối lượng không tải |
| vf8/plus | Tốc độ tối đa, Tải trọng |
| lux-a/228-rwd | La-zăng, Lốp, Tốc độ tối đa, Phát thải CO2 |
| lux-sa/228-rwd | Phát thải CO2 |
| lux-sa/228-awd | Khối lượng không tải, Khối lượng toàn bộ, Tăng tốc 0–100 km/h, La-zăng, Lốp, Tốc độ tối đa, Phát thải CO2 |
| president/reference | Phát thải CO2 |
| vf9/plus | Sạc DC tối đa |
| fadil/reference | Phát thải CO2 |
| lux-a/174-rwd | Phát thải CO2 |
| vf5-green/green | Lọc không khí cabin, Cửa sổ trời |
| rasad/dual-battery | Mô-men xoắn cực đại, TCS |
| sadie/dual-battery | Mô-men xoắn cực đại, TCS |

**Feliz 2027 · Nominal motor power** also remains unresolved. See Tham khảo row 57.

## Source review

All 23 distinct web URLs cited in Tham khảo were opened. The supplied VF 7 tire article, VF 5 Green brochure URL, VF 3 brochure URL, VF 8 brochure URL, Herio Green brochure URL and Feliz brochure URL were unavailable on the first source check. The indexed VF 5 Green brochure and a model-specific Herio Green listing provided alternate evidence. The inaccessible references did not prevent evaluating rows whose canonical fields were already populated. Workbook PDF filenames with no link were treated as workbook provenance.

## Modified files

- `data/spec-research.js`
- `data/vehicle-specifications.js`
- `scripts/integrate-specs.cjs`
- `data/english.json`, `locales/fr.json`, `locales/de.json`
- `specification-update-report.md`

## Bổ sung row review

| Row | Vehicle | Field | Outcome | Value or reason |
| ---: | --- | --- | --- | --- |
| 2 | VF 8 Thế hệ mới | Thuần điện NEDC | Existing value kept | 480 km |
| 3 | VF MPV 7 | Thuần điện NEDC | Existing value kept | 450 km |
| 4 | VF Wild | V2L | Existing value kept | Có |
| 5 | VF Wild | Điều hòa | Existing value kept | Tự động 2 vùng |
| 6 | VF Wild | Cốp sau | Existing value kept | Bửng thùng mở cơ |
| 7 | VF Wild | Cửa gió sau | Existing value kept | Có |
| 8 | VF 6 Eco | Ga tự động cơ bản | Existing value kept | Có |
| 9 | VF 7 Eco | Ga tự động cơ bản | Existing value kept | Có |
| 10 | VF 3 Eco | Thuần điện NEDC | Existing value kept | 215 km |
| 11 | VF 5 | Thuần điện NEDC | Existing value kept | 326 km |
| 12 | VF 7 Eco | Thuần điện NEDC | Existing value kept | 440 km |
| 13 | VF 7 Eco | Giám sát áp suất lốp | Existing value kept | dTPMS |
| 14 | VF 6 Eco | Cảnh báo điểm mù | Existing value kept | Không |
| 15 | VF 7 Eco | Cảnh báo điểm mù | Existing value kept | Có |
| 16 | VF 6 Eco | ADAS | Existing value kept | Không |
| 17 | VF 7 Eco | ADAS | Existing value kept | Cơ bản |
| 18 | VF 6 Eco | Ga tự động thích ứng | Existing value kept | Không |
| 19 | VF 7 Eco | Ga tự động thích ứng | Existing value kept | Không |
| 20 | VF 6 Eco | Giữ làn | Existing value kept | Không |
| 21 | VF 7 Eco | Giữ làn | Existing value kept | Không |
| 22 | VF 6 Eco | Trợ lý ảo | Existing value kept | Có |
| 23 | VF 7 Eco | Trợ lý ảo | Existing value kept | Có |
| 24 | VF 7 Eco | Cửa gió sau | Existing value kept | Có |
| 25 | VF 6 Eco | Cập nhật từ xa | Existing value kept | Có |
| 26 | VF 7 Eco | Cập nhật từ xa | Existing value kept | Có |
| 27 | VF 6 Eco | Lọc khí cabin | Existing value kept | PM 2.5 |
| 28 | VF 9 Eco | Thuần điện NEDC | Existing value kept | Không áp dụng |
| 29 | Minio Green | Thuần điện NEDC | Existing value kept | 210 km |
| 30 | Herio Green | Thuần điện NEDC | Existing value kept | 326 km |
| 31 | VF 8 Eco | ADAS | Existing value kept | Có |
| 32 | VF 9 Eco | Màn hình sau vô lăng | Existing value kept | Không |
| 33 | Minio Green | Bọc ghế | Existing value kept | Nỉ |
| 34 | Minio Green | Gương chiếu hậu | Existing value kept | Chỉnh cơ |
| 35 | Minio Green | Cốp sau | Existing value kept | Chỉnh cơ |
| 36 | EC Van | Loa | Existing value kept | 2 |
| 37 | Limo Green | Cửa gió sau | Existing value kept | Hàng 2 và 3 |
| 38 | EBus | Động cơ | Covered by equivalent fields | The 140 kW peak motor power is already recorded. No separate motor design is stated. |
| 39 | Fadil | ABS | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/vi_VN/dw87203d68/Document/Brochure_Fadil_VI_22.10.21_Final.pdf) |
| 40 | Lux A2.0 174 HP RWD | ABS | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwa2eb563c/Document/220323_Lux%20A%20Brochure.pdf) |
| 41 | Lux SA2.0 228 HP RWD | ABS | Added | Có · [source](https://irp.cdn-website.com/4a83c392/files/uploaded/Brochure%20LuX%20SA%202.0.pdf) |
| 42 | Lux A2.0 174 HP RWD | BA | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwa2eb563c/Document/220323_Lux%20A%20Brochure.pdf) |
| 43 | Lux SA2.0 228 HP RWD | BA | Added | Có · [source](https://irp.cdn-website.com/4a83c392/files/uploaded/Brochure%20LuX%20SA%202.0.pdf) |
| 44 | Fadil | EBD | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/vi_VN/dw87203d68/Document/Brochure_Fadil_VI_22.10.21_Final.pdf) |
| 45 | Lux A2.0 174 HP RWD | EBD | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwa2eb563c/Document/220323_Lux%20A%20Brochure.pdf) |
| 46 | Lux SA2.0 228 HP RWD | EBD | Added | Có · [source](https://irp.cdn-website.com/4a83c392/files/uploaded/Brochure%20LuX%20SA%202.0.pdf) |
| 47 | Fadil | ROM | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/vi_VN/dw87203d68/Document/Brochure_Fadil_VI_22.10.21_Final.pdf) |
| 48 | Lux SA2.0 228 HP RWD | ROM | Added | Có · [source](https://irp.cdn-website.com/4a83c392/files/uploaded/Brochure%20LuX%20SA%202.0.pdf) |
| 49 | Lux A2.0 174 HP RWD | ISOFIX | Existing value kept | Có |
| 50 | Lux SA2.0 228 HP RWD | ISOFIX | Existing value kept | Có |
| 51 | Fadil | ESC | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/vi_VN/dw87203d68/Document/Brochure_Fadil_VI_22.10.21_Final.pdf) |
| 52 | Lux A2.0 174 HP RWD | ESC | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwa2eb563c/Document/220323_Lux%20A%20Brochure.pdf) |
| 53 | Lux SA2.0 228 HP RWD | ESC | Added | Có · [source](https://irp.cdn-website.com/4a83c392/files/uploaded/Brochure%20LuX%20SA%202.0.pdf) |
| 54 | Fadil | HSA | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/vi_VN/dw87203d68/Document/Brochure_Fadil_VI_22.10.21_Final.pdf) |
| 55 | Lux A2.0 174 HP RWD | HSA | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwa2eb563c/Document/220323_Lux%20A%20Brochure.pdf) |
| 56 | Lux SA2.0 228 HP RWD | HSA | Added | Có · [source](https://irp.cdn-website.com/4a83c392/files/uploaded/Brochure%20LuX%20SA%202.0.pdf) |
| 57 | Fadil | Camera lùi | Added | Tiêu chuẩn không có, Nâng cao và Cao cấp có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/vi_VN/dw87203d68/Document/Brochure_Fadil_VI_22.10.21_Final.pdf) |
| 58 | Lux A2.0 174 HP RWD | Camera lùi | Added | Có · [source](https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwa2eb563c/Document/220323_Lux%20A%20Brochure.pdf) |
| 59 | Lux SA2.0 228 HP RWD | Camera lùi | Added | Có · [source](https://irp.cdn-website.com/4a83c392/files/uploaded/Brochure%20LuX%20SA%202.0.pdf) |
| 60 | Lux A2.0 174 HP RWD | Cảnh báo điểm mù | Existing value kept | Không |
| 61 | Lux SA2.0 228 HP RWD | Cảnh báo điểm mù | Existing value kept | Không |
| 62 | Lux A2.0 174 HP RWD | Camera 360° | Existing value kept | Không |
| 63 | Lux SA2.0 228 HP RWD | Camera 360° | Existing value kept | Không |
| 64 | Lux A2.0 174 HP RWD | Lọc khí cabin | Added | Lọc ion · [source](https://vinfastauto.com/vn_vi/huong-dan-su-dung-he-thong-dieu-hoa-o-to-vinfast-lux-va-vinfast-president) |
| 65 | Lux SA2.0 228 HP RWD | Lọc khí cabin | Added | Lọc ion · [source](https://vinfastauto.com/vn_vi/huong-dan-su-dung-he-thong-dieu-hoa-o-to-vinfast-lux-va-vinfast-president) |
| 66 | Lux A2.0 174 HP RWD | Loa | Existing value kept | 8 loa |
| 67 | Lux SA2.0 228 HP RWD | Loa | Existing value kept | 8 loa |
| 68 | Lux A2.0 174 HP RWD | Đèn pha | Existing value kept | LED |
| 69 | Lux SA2.0 228 HP RWD | Đèn pha | Existing value kept | LED |
| 70 | Lux SA2.0 228 HP RWD | Đèn sương mù trước | Existing value kept | LED |
| 71 | Lux SA2.0 228 HP RWD | Bọc ghế | Existing value kept | Da tổng hợp |
| 72 | Fadil | Điều hòa | Existing value kept | Chỉnh cơ 1 vùng hoặc tự động 1 vùng tùy phiên bản |
| 73 | Fadil | Âm thanh 13 loa | Existing value kept | Không |
| 74 | Lux A2.0 174 HP RWD | Cảnh báo điểm mù | Existing value kept | Không |
| 75 | Lux SA2.0 228 HP RWD | Cảnh báo điểm mù | Existing value kept | Không |
| 76 | Lux A2.0 174 HP RWD | Camera 360° | Existing value kept | Không |
| 77 | Lux SA2.0 228 HP RWD | Camera 360° | Existing value kept | Không |
| 78 | Lux A2.0 174 HP RWD | ISOFIX | Existing value kept | Có |
| 79 | Lux SA2.0 228 HP RWD | ISOFIX | Existing value kept | Có |
| 80 | Lux SA2.0 228 HP RWD | Da Nappa | Existing value kept | Không |
| 81 | Lux SA2.0 228 HP RWD | Ốp gỗ | Existing value kept | Không |
| 82 | Lux A2.0 174 HP RWD | Loa | Existing value kept | 8 loa |
| 83 | Lux SA2.0 228 HP RWD | Loa | Existing value kept | 8 loa |
| 84 | Lux A2.0 174 HP RWD | Đèn pha | Existing value kept | LED |
| 85 | Lux SA2.0 228 HP RWD | Đèn pha | Existing value kept | LED |
| 86 | Lux SA2.0 228 HP RWD | Bọc ghế | Existing value kept | Da tổng hợp |
| 87 | Fadil | Điều hòa | Existing value kept | Chỉnh cơ 1 vùng hoặc tự động 1 vùng tùy phiên bản |
| 88 | President | Âm thanh 13 loa | Existing value kept | Có |
| 89 | Fadil | Âm thanh 13 loa | Existing value kept | Không |
| 90 | Evo Grand Premia | Tìm xe, lịch sử, vùng an toàn | Covered by equivalent fields | Existing optional app, find-vehicle, location, trip-history and safe-zone rows cover the listed features. |
| 91 | Kinet | Tìm xe, lịch sử, vùng an toàn | Covered by equivalent fields | The existing app row and individual feature rows cover the list. |
| 92 | Kinet | Ứng dụng E-Scooter (tùy chọn) | Existing value kept | Tìm xe, định vị, lịch sử hành trình, vùng an toàn |
| 93 | Viper | Ứng dụng E-Scooter (tùy chọn) | Existing value kept | E-Scooter |
| 94 | Viper | Tìm xe | Existing value kept | Có |
| 95 | Kinet | Định vị | Existing value kept | Có |
| 96 | Viper | Định vị | Existing value kept | Có |
| 97 | Evo Grand Premia | Ứng dụng | Existing value kept | Tìm xe, định vị, lịch sử hành trình, vùng an toàn, thông tin pin |
| 98 | Evo Grand Premia | Cốp khi lắp 2 pin | Existing value kept | 16 L |
| 99 | Vero X | Cốp khi lắp 2 pin | Existing value kept | 16 L |
| 100 | Evo Grand | Tìm xe / định vị E-Scooter | Existing value kept | Tùy chọn |
| 101 | Rasad | Tìm xe / định vị E-Scooter | Existing value kept | Có |
| 102 | Sadie | Tìm xe / định vị E-Scooter | Existing value kept | Có |
| 103 | Evo Grand | Tìm xe qua ứng dụng | Existing value kept | Tùy chọn |
| 104 | Rasad | Tìm xe qua ứng dụng | Existing value kept | Có |
| 105 | Sadie | Tìm xe qua ứng dụng | Existing value kept | Có |
| 106 | Feliz II | E-Scooter (tùy chọn) | Existing value kept | E-Scooter tùy chọn |
| 107 | Rasad | E-Scooter (tùy chọn) | Existing value kept | Định vị xe, tình trạng pin và lịch sử hành trình |
| 108 | Sadie | E-Scooter (tùy chọn) | Existing value kept | Định vị xe, tình trạng pin và lịch sử hành trình |
| 109 | Feliz II | Định vị (tùy chọn) | Existing value kept | Tùy chọn |
| 110 | Rasad | Định vị (tùy chọn) | Existing value kept | Có |
| 111 | Sadie | Định vị (tùy chọn) | Existing value kept | Có |
| 112 | Rasad | Thông tin pin (tùy chọn) | Existing value kept | Hiển thị trên màn hình và ứng dụng |
| 113 | Sadie | Thông tin pin (tùy chọn) | Existing value kept | Hiển thị trên màn hình và ứng dụng |
| 114 | Feliz II | Định vị | Existing value kept | Tùy chọn |
| 115 | Evo Grand | Định vị | Existing value kept | Lịch sử hành trình, quãng đường, vùng an toàn |
| 116 | Evo Grand | Thông tin pin | Existing value kept | Hiển thị qua ứng dụng |
| 117 | Feliz II | Đèn hậu | Existing value kept | LED |
| 118 | Evo Grand Lite | Chế độ lái | Existing value kept | Eco / Sport |
| 119 | Evo Grand Lite | Hỗn hợp 1 pin | Existing value kept | Khoảng 50 km |
| 120 | Evo Grand Lite | Tìm xe và định vị tùy chọn | Added | Tùy chọn qua E-Scooter · [source](https://vinfastauto.com/vn_vi/xe-may-dien-evo-grand-lite) |
| 121 | Kyo | Ứng dụng | Existing value kept | E-Scooter |
| 122 | Evo Grand Lite | Ứng dụng | Existing value kept | E-Scooter tùy chọn |
| 123 | Kyo | Tìm xe | Existing value kept | Có |
| 124 | Kyo | Định vị | Existing value kept | Có |
| 125 | Feliz 2025 | Smart Key | Existing value kept | Không |
| 126 | Evo Grand Lite | Vị trí, lịch sử E-Scooter | Added | Tùy chọn qua E-Scooter · [source](https://vinfastauto.com/vn_vi/xe-may-dien-evo-grand-lite) |
| 127 | Evo Grand Lite | Đèn pha | Existing value kept | LED Projector |
| 128 | Evo Grand Lite | Đèn hậu | Existing value kept | LED |
| 129 | Feliz 2027 | Cốp khi lắp 2 pin | Added | 15 L · [source](https://vinfastauto.com/vn_vi/xe-may-dien-feliz-the-he-moi) |
| 130 | Evo Grand Lite | Cốp khi lắp 2 pin | Added | 16 L · [source](https://vinfastauto.com/vn_vi/xe-may-dien-evo-grand-lite) |
| 131 | Amio | Loại động cơ | Existing value kept | Inhub |
| 132 | Amio | Quãng đường thử nghiệm | Existing value kept | Khoảng 65 km |
| 133 | Amio S | Quãng đường thử nghiệm | Existing value kept | Khoảng 65 km |
| 134 | Evo Grand II | Quãng đường thử nghiệm | Existing value kept | 262 km với pin phụ |
| 135 | Evo | Quãng đường thử nghiệm | Existing value kept | Khoảng 165 km với pin phụ |
| 136 | Amio | Khóa xe | Existing value kept | Khóa cơ |
| 137 | Evo | Ứng dụng | Existing value kept | E-Scooter tùy chọn |
| 138 | Evo | Tính năng ứng dụng tùy chọn | Existing value kept | E-Scooter tùy chọn |
| 139 | Flazz | Quãng đường thử nghiệm | Existing value kept | Khoảng 70 km (30 km/h) |
| 140 | Amio S2 | Quãng đường thử nghiệm | Existing value kept | Khoảng 65 km |
| 141 | Flazz Max | Quãng đường thử nghiệm | Existing value kept | 87 km |
| 142 | Zgoo | Quãng đường thử nghiệm | Existing value kept | 70 km |
| 143 | Amio S2 | Quãng đường 1 pin | Covered by equivalent fields | The existing 65 km manufacturer-range row covers the same single-pack result. |
| 144 | Amio S2 | Quãng đường hỗn hợp | Existing value kept | Khoảng 50 km |
| 145 | Flazz | Quãng đường hỗn hợp | Existing value kept | Khoảng 50 km |
| 146 | Flazz Max | Quãng đường hỗn hợp | Existing value kept | ~60 km |
| 147 | Flazz Max | Chống nước động cơ | Existing value kept | IP67 |
| 148 | Flazz | Tính năng ứng dụng tùy chọn | Existing value kept | kết nối là tùy chọn |
| 149 | Flazz Max | Tính năng ứng dụng tùy chọn | Existing value kept | kết nối là tùy chọn |
| 150 | Zgoo | Tính năng ứng dụng tùy chọn | Existing value kept | tùy chọn |
| 151 | Amio S2 | Ứng dụng | Existing value kept | E-Scooter tùy chọn |
| 152 | Evo Grand Lite | Số chỗ | Existing value kept | 2 |
| 153 | Evo Lite | Chiều dài | Covered by equivalent fields | The existing overall dimensions already include the length. |
| 154 | Evo Grand Lite | Chiều dài | Covered by equivalent fields | The existing overall dimensions already include the length. |
| 155 | Evo Lite Neo | Chiều dài | Covered by equivalent fields | The existing overall dimensions already include the length. |
| 156 | VF DrgnFly | Dẫn động | Covered by equivalent fields | The existing motor-type row already specifies direct drive. |
| 157 | Evo Lite | Động cơ | Existing value kept | Inhub |
| 158 | Evo Grand Lite | Động cơ | Existing value kept | Inhub |
| 159 | Evo Lite Neo | Động cơ | Existing value kept | Inhub |
| 160 | Evo Lite | Quãng đường thử nghiệm | Existing value kept | Khoảng 85 km (30 km/h) |
| 161 | Evo Grand Lite | Quãng đường thử nghiệm | Existing value kept | Khoảng 70 km (30 km/h) |
| 162 | VF DrgnFly | Đèn | Covered by equivalent fields | Existing front and rear lamp rows record the equipment more precisely. |
| 163 | Evo Lite Neo | Đèn | Existing value kept | LED Projector |
| 164 | VF DrgnFly | Đèn pha | Existing value kept | LED |
| 165 | VF DrgnFly | Đèn hậu | Existing value kept | LED |

## Tham khảo row review

| Row | Vehicle | Field | Outcome | Value or reason |
| ---: | --- | --- | --- | --- |
| 2 | VF 8 Thế hệ mới | Dung lượng pin | Existing value kept | 60,13 kWh |
| 3 | VF MPV 7 | Dung lượng pin | Existing value kept | 60,13 kWh |
| 4 | VF 2 | Dung lượng pin | Existing value kept | 18,3 kWh |
| 5 | VF 2 | USB | Existing value kept | 1 cổng USB-A |
| 6 | VF 2 | Hàng ghế thứ hai | Existing value kept | Gập hoàn toàn |
| 7 | VF 2 | Ghế phụ | Existing value kept | Chỉnh cơ 4 hướng |
| 8 | VF 7 Eco | Loại pin | Existing value kept | LFP |
| 9 | VF 6 Eco | Đường kính quay đầu | Existing value kept | 11,4 m |
| 10 | VF 7 Eco | Đường kính quay đầu | Existing value kept | 11,6 m |
| 11 | VF 7 Eco | Lốp | Existing value kept | 235/50 R19 |
| 12 | VF 5 | Phanh tay điện tử và Auto Hold | Existing value kept | Không |
| 13 | VF 6 Eco | Bán kính quay vòng | Existing value kept | 5,7 m |
| 14 | VF 7 Eco | Bán kính quay vòng | Existing value kept | 5,8 m |
| 15 | VF 3 Eco | Camera lùi | Existing value kept | Không |
| 16 | VF 6 Eco | USB | Added | Type-A và Type-C · [source](https://xelanbanh.vn/xe/vinfast-vf-6-eco/) |
| 17 | VF 7 Eco | USB | Existing value kept | Hàng trước: 1 USB-A, 1 USB-C; hàng sau: 2 USB-C |
| 18 | VF 6 Eco | Ghế phụ | Existing value kept | Chỉnh cơ 4 hướng |
| 19 | VF 7 Eco | Ghế phụ | Existing value kept | Chỉnh cơ 4 hướng |
| 20 | VF 6 Eco | Cốp sau | Existing value kept | Chỉnh cơ |
| 21 | VF 6 Eco | Cửa sổ trời | Existing value kept | Không |
| 22 | VF 7 Eco | Cửa sổ trời | Existing value kept | Không |
| 23 | VF 6 Eco | Cửa gió sau | Existing value kept | Có |
| 24 | VF 8 Eco | Cấu hình động cơ | Existing value kept | FWD |
| 25 | VF 9 Eco | Hỗ trợ lái cao tốc | Existing value kept | Có |
| 26 | VF 8 Eco | USB | Existing value kept | Hàng trước: 1 USB-A, 1 USB-C; hàng sau: 2 USB-C |
| 27 | Herio Green | USB | Existing value kept | 2 cổng USB-A |
| 28 | Herio Green | Đèn pha | Added | Bi-Halogen Projector · [source](https://vinfastautohp.com/xe-vinfast/herio-green) |
| 29 | Herio Green | Đèn hậu | Existing value kept | Halogen |
| 30 | Herio Green | Loa | Existing value kept | 4 |
| 31 | Herio Green | Gương chiếu hậu | Existing value kept | Chỉnh điện, có báo rẽ |
| 32 | Herio Green | Cốp sau | Existing value kept | Chỉnh cơ |
| 33 | VF 8 Eco | Ghế phụ | Existing value kept | Chỉnh điện 4 hướng |
| 34 | Nerio Green | Cấu hình động cơ | Existing value kept | 1 motor điện đặt trước |
| 35 | Limo Green | Cấu hình động cơ | Existing value kept | 1 motor điện đặt trước |
| 36 | EC Van | Cấu hình động cơ | Existing value kept | RWD |
| 37 | Nerio Green | Camera 360° | Existing value kept | Có |
| 38 | Nerio Green | Cảm biến đỗ sau | Existing value kept | Có |
| 39 | Nerio Green | Ga tự động cơ bản | Existing value kept | Có |
| 40 | Nerio Green | Màn hình sau vô lăng | Existing value kept | 7 inch |
| 41 | Nerio Green | Gương chiếu hậu | Existing value kept | Chỉnh điện, gập điện, báo rẽ |
| 42 | Nerio Green | Hàng ghế thứ hai | Existing value kept | Gập 60:40 |
| 43 | Nerio Green | Cửa gió sau | Existing value kept | Có |
| 44 | VF 5 Green | Bảo hành xe | Added | 7 năm hoặc 160.000 km (sử dụng tiêu chuẩn) · [source](https://vinfast-vungtau.vn/vinfast-vf-5-green/) |
| 45 | Lux A2.0 174 HP RWD | ABS/EBD/ESC/TCS/HSA/ROM | Covered by equivalent fields | The verified subset is covered by individual rows. The proposal does not establish the whole group. |
| 46 | Lux SA2.0 228 HP RWD | ABS/EBD/ESC/TCS/HSA/ROM | Covered by equivalent fields | The verified subset is covered by individual rows. The proposal does not establish the whole group. |
| 47 | Lux A2.0 174 HP RWD | ABS/EBD/ESC/TCS/HSA/ROM | Covered by equivalent fields | Duplicate of row 45. The verified subset is covered by individual rows. |
| 48 | Lux SA2.0 228 HP RWD | ABS/EBD/ESC/TCS/HSA/ROM | Covered by equivalent fields | Duplicate of row 46. The verified subset is covered by individual rows. |
| 49 | President | ISOFIX | Existing value kept | Có |
| 50 | Lux A2.0 174 HP RWD | Da Nappa | Existing value kept | Không |
| 51 | Lux A2.0 174 HP RWD | Ốp gỗ | Existing value kept | Không |
| 52 | President | Đèn pha | Existing value kept | LED |
| 53 | President | Bọc ghế | Existing value kept | Da Nappa |
| 54 | President | Điều hòa | Existing value kept | Tự động 2 vùng |
| 55 | Viper | Dung tích cốp | Existing value kept | 10 L |
| 56 | Feliz II | Màn hình | Existing value kept | LED màu |
| 57 | Feliz 2027 | Công suất danh định | Unresolved | The dealer attributes 1,800 W to Feliz 2025 in its FAQ. VinFast’s Feliz 2027 page confirms peak power only. |
| 58 | Kyo | Tìm xe và định vị tùy chọn | Existing value kept | Không |
| 59 | Feliz 2027 | Tìm xe và định vị tùy chọn | Existing value kept | Tùy chọn |
| 60 | Feliz 2025 | Ứng dụng | Existing value kept | E-Scooter tùy chọn |
| 61 | Feliz 2025 | Tìm xe | Existing value kept | Tùy chọn |
| 62 | Feliz 2025 | Định vị | Existing value kept | Tùy chọn |
| 63 | Feliz 2027 | Smart Key | Existing value kept | Không |
| 64 | Evo Grand Lite | Smart Key | Existing value kept | Khóa cơ |
| 65 | Feliz 2025 | Vị trí, lịch sử E-Scooter | Existing value kept | Tùy chọn |
| 66 | Feliz 2027 | Vị trí, lịch sử E-Scooter | Existing value kept | Tùy chọn |
| 67 | Feliz 2027 | Đèn hậu | Added | LED · [source](https://vinfastauto.com/vn_vi/xe-may-dien-feliz-the-he-moi) |
| 68 | Evo Grand II | Kết nối E-Scooter | Existing value kept | tùy chọn |
| 69 | Evo Grand II | Tính năng ứng dụng tùy chọn | Existing value kept | tùy chọn |
