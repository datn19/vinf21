// Thông số bổ sung đã đối chiếu với nguồn hãng.
// Chỉ thêm dữ liệu có nguồn công khai và ngày đối chiếu; không suy diễn giữa các xe.
const date = '2026-12-11';
const official = 'https://vinfastauto.com/vn_vi/';
const documents = 'https://static-cms-prod.vinfastauto.com/';
const scooterFAQ = official + 'cau-hoi-thuong-gap/cau-hoi-xe-may-dien';
const scooterPolicy =
  official +
  'vinfast-bao-hanh-chinh-hang-6-nam-cho-xe-8-nam-cho-pin-xe-may-dien';
const carPolicy = official + 'chinh-sach-bao-hanh-oto';
const addition = (id, source, rows, variant) => ({
  id,
  source,
  date,
  rows,
  variant,
});

export const specAdditions = [
  addition(
    'vf3',
    'https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwe450f97f/Document/VF3_Brochure_RGB_T42025.pdf#page=8',
    [
      ['Chiều dài cơ sở', '2.075 mm'],
      ['Khoảng sáng gầm', '175 mm (không tải)'],
      ['Khoang hành lý sau', '36 L'],
      ['Khoang hành lý khi gập ghế sau', '285 L'],
      ['Khối lượng không tải', '857 kg'],
      ['Tải trọng', '300 kg'],
      ['Tải trọng hành lý nóc', '50 kg'],
      ['Tốc độ tối đa', '100 km/h (pin trên 50%)'],
      ['Dẫn động', 'RWD'],
      ['Chế độ lái', 'Eco / Normal'],
      ['Treo trước / sau', 'MacPherson / trục cứng'],
      ['Phanh trước / sau', 'Đĩa / tang trống'],
      ['Lốp', '175/75 R16'],
      ['Trợ lực lái', 'Có'],
      ['EBD', 'Có'],
      ['TCS', 'Có'],
      ['Đèn pha', 'Halogen'],
      ['Đèn hậu', 'Halogen'],
      ['Điều hòa', 'Chỉnh cơ 1 vùng'],
      ['Chất liệu bọc ghế', 'Nỉ'],
      ['Ghế lái', 'Chỉnh cơ 4 hướng'],
      ['Ghế phụ', 'Chỉnh cơ 4 hướng'],
      ['Hệ thống loa', '2'],
      ['Cổng USB', 'USB-C'],
      ['Kết nối Bluetooth', 'Có'],
    ],
  ),
  addition(
    'vf3',
    official + 'vinfast-ban-giao-lo-xe-vf-3-dau-tien-cho-khach-hang',
    [['Tăng tốc 0–50 km/h', '5,3 giây']],
  ),
  ...['eco', 'plus'].map((variant) =>
    addition(
      'vf3',
      documents +
        '20261202_thong-bao-chinh-sach-gia-ban-cac-dong-xe-vinfast-thang-12.2026.pdf#page=8',
      [
        ['Apple CarPlay / Android Auto', 'Có trên Tiêu chuẩn 2'],
        ...(variant === 'plus'
          ? [
              ['Camera lùi', 'Có trên Tiêu chuẩn 2'],
              ['Gương chiếu hậu', 'Chỉnh và gập điện trên Tiêu chuẩn 2'],
            ]
          : []),
      ],
      variant,
    ),
  ),
  addition(
    'vf8-new',
    official +
      'vinfast-ra-mat-vf-8-the-he-moi-nang-cap-trai-nghiem-toan-dien-cho-nguoi-dung',
    [
      ['Khoảng sáng gầm', '170 mm'],
      ['Dẫn động', 'FWD'],
      ['Chế độ lái', 'Eco / Normal / Sport'],
      ['Sạc 10–70%', 'Dưới 30 phút'],
      ['Treo trước / sau', 'Giảm chấn thích ứng FSD ở cả hai trục'],
      ['La-zăng', '19 inch'],
      ['Hỗ trợ lái xe nâng cao (ADAS)', 'Có'],
      ['Hỗ trợ lái trên cao tốc', 'Có'],
      ['Kiểm soát hành trình thích ứng', 'Có'],
      ['Hỗ trợ giữ làn đường', 'Có'],
      ['Cảnh báo điểm mù', 'Có'],
      ['Camera 360°', 'Có'],
      ['Ghế lái', 'Chỉnh điện 6 hướng, nhớ vị trí'],
      ['Hàng ghế thứ hai', 'Điều chỉnh độ ngả, gập 60:40'],
      ['Hệ thống loa', '8'],
      ['Màn hình sau vô lăng', 'Có'],
      ['Trợ lý ảo', 'Có'],
    ],
  ),
  addition(
    'vf-mpv7',
    documents + 'statics/shared/05022026-Brochure-VF-MPV-7.pdf#page=7',
    [
      ['Khoảng sáng gầm', '185 mm (không tải)'],
      ['Khối lượng không tải', '1.875 kg'],
      ['Dẫn động', 'FWD'],
      ['Chế độ lái', 'Eco / Normal / Sport'],
      ['Phanh tái sinh', 'Có'],
      ['Treo trước / sau', 'MacPherson / đa liên kết'],
      ['Phanh trước / sau', 'Đĩa thông gió / đĩa'],
      ['Phanh tay điện tử và giữ phanh tự động', 'Có'],
      ['La-zăng', 'Hợp kim 19 inch'],
      ['Lốp', '235/50 R19'],
      ['Trợ lực lái', 'Điện'],
      ['Dây sạc di động', '3,5 kW (phụ kiện)'],
      ['Bộ sạc tại nhà', '7,4 kW (phụ kiện)'],
      ['Đèn pha', 'LED'],
      ['Đèn hậu', 'LED'],
      ['Chất liệu bọc ghế', 'Da nhân tạo'],
      ['Ghế lái', 'Chỉnh cơ 6 hướng'],
      ['Ghế phụ', 'Chỉnh cơ 4 hướng'],
      ['Cửa gió hàng ghế sau', 'Hàng 2 và 3'],
      ['ISOFIX', 'Có'],
      ['ABS', 'Có'],
      ['EBD', 'Có'],
      ['BA', 'Có'],
      ['ESC', 'Có'],
      ['TCS', 'Có'],
      ['HSA', 'Có'],
      ['ROM', 'Có'],
      ['ESS', 'Có'],
      ['Camera lùi', 'Có'],
      ['Cảm biến đỗ xe', 'Phía sau'],
      ['Ga tự động cơ bản', 'Có'],
      ['Cập nhật phần mềm (FOTA)', 'Có'],
      ['Apple CarPlay / Android Auto', 'Có'],
      ['Hệ thống loa', '4'],
    ],
  ),
  addition(
    'vf-mpv7',
    official +
      'vinfast-chinh-thuc-ra-mat-vf-mpv-7-xe-dien-7-cho-cho-gia-dinh-viet',
    [['Khoang hành lý khi gập ghế sau', 'Tới 1.240 L']],
  ),
  addition(
    'vf6',
    'https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dwb2a4c157/Document/VF6_Brochure_T072025.pdf#page=12',
    [
      ['Chiều dài cơ sở', '2.730 mm'],
      ['Khoảng sáng gầm', '170 mm (không tải)'],
      ['Chế độ lái', 'Eco / Normal / Sport'],
      ['Treo trước / sau', 'MacPherson / đa liên kết'],
    ],
  ),
  addition('vf8', official + 'dat-coc-xe-vf8', [
    ['Sạc 10–70%', 'Khoảng 31 phút'],
  ]),
  addition(
    'vf8',
    documents + 'brochure/11112026/11112026-Brochure-VF-8.pdf#page=18',
    [
      ['Khoang hành lý sau', '376 L (ISO 3832)'],
      ['Khoang hành lý khi gập ghế sau', '1.373 L (ISO 3832)'],
      ['Khoang hành lý trước', '88 L (phương pháp ngập nước)'],
      ['Tải trọng hành lý nóc', '70 kg'],
      ['Treo trước / sau', 'Treo độc lập / đa liên kết'],
      ['Phanh trước / sau', 'Đĩa thông gió / đĩa thông gió'],
      ['Đèn pha', 'LED'],
      ['Đèn hậu', 'LED'],
      ['Trợ lực lái', 'Điện'],
    ],
  ),
  ...[
    ['eco', '162', '2.328', '11,8', 'FWD', 'Không'],
    ['plus', '157', '2.520', '5,58', 'AWD', 'Có'],
  ].map(([variant, clearance, weight, time, drive, lights]) =>
    addition(
      'vf8',
      documents + 'brochure/11112026/11112026-Brochure-VF-8.pdf#page=18',
      [
        ['Khoảng sáng gầm', clearance + ' mm (không tải)'],
        ['Khối lượng không tải', weight + ' kg'],
        ['Tăng tốc 0–100 km/h', time + ' giây'],
        ['Dẫn động', drive],
        ['Đèn sương mù trước', lights],
      ],
      variant,
    ),
  ),
  addition('vf2', documents + 'brochure_vf_2.pdf#page=2', [
    ['Khoảng sáng gầm', '166,3 mm (không tải)'],
    ['Tốc độ tối đa', '80 km/h'],
    ['Dẫn động', 'RWD'],
    ['Chế độ lái', 'Eco / Normal'],
    ['Treo trước / sau', 'MacPherson / MacPherson'],
    ['Phanh trước / sau', 'Đĩa / tang trống'],
    ['Phanh tái sinh', 'Có'],
    ['Đèn pha', 'LED'],
    ['Đèn hậu', 'Halogen'],
    ['ISOFIX', 'Có'],
    ['EBD', 'Có'],
    ['TCS', 'Có'],
  ]),
  addition(
    'minio-green',
    documents + 'brochure/11112026/11112026-Brochure-Minio-Green.pdf#page=11',
    [
      ['Khoảng sáng gầm', '166,3 mm (không tải)'],
      ['Tốc độ tối đa', '80 km/h'],
      ['Dẫn động', 'RWD'],
      ['Chế độ lái', 'Eco / Normal'],
      ['Treo trước / sau', 'MacPherson / MacPherson'],
      ['Phanh trước / sau', 'Đĩa / tang trống'],
      ['Đèn pha', 'LED'],
      ['Đèn hậu', 'Halogen'],
      ['EBD', 'Có'],
      ['TCS', 'Có'],
    ],
  ),
  addition('herio-green', official + 'herio-green', [
    ['Khoảng sáng gầm', '160 mm'],
    ['Treo trước / sau', 'MacPherson / dầm xoắn'],
    ['Phanh trước / sau', 'Đĩa / đĩa'],
    ['Dẫn động', 'FWD'],
    ['Chế độ lái', 'Eco / Sport'],
  ]),
  addition('limo-green', official + 'limo-green', [
    ['Sạc 10–70%', 'Khoảng 30 phút'],
  ]),
  addition('fadil', official + 'o-to-vinfast?page=2', [
    ['Số chỗ', '5'],
    ['Khối lượng không tải', '993 kg'],
    ['Tải trọng', '386 kg'],
    ['Treo trước / sau', 'MacPherson / dầm xoắn'],
    ['Trợ lực lái', 'Điện'],
    ['Đèn pha', 'Halogen'],
    ['Đèn sương mù trước', 'Có'],
    ['Chất liệu bọc ghế', 'Da tổng hợp'],
    ['ISOFIX', 'Có'],
  ]),
  addition(
    'feliz-ii',
    documents +
      'statics/owner-manual/e-scooter/ESPCNEFBOL002-02-FELIZ_MAX_VN_ESPC_BOL_OWNER_MANUAL.pdf',
    [
      ['Chiều dài cơ sở', '1.320 mm'],
      ['Khối lượng không tải', '98 kg (gồm pin)'],
      ['Khối lượng toàn bộ', '228 kg'],
      ['Tải trọng', '130 kg'],
      ['Số chỗ', '2'],
      ['Dẫn động', 'Truyền động trực tiếp'],
      ['Điện áp danh định của pin', '76,8 V'],
      ['Dung lượng danh định của pin', '19,6 Ah'],
      ['Khối lượng pin', '12,5 ± 0,5 kg'],
      ['Phanh trước / sau', 'Đĩa / tang trống'],
      ['Lốp', '90/90-14 / 110/80-14'],
    ],
  ),
  addition('feliz-ii', official + 'xe-may-dien-vinfast-feliz-II', [
    ['Sạc 0–100%', 'Khoảng 4 giờ 30 phút'],
    ['Treo trước / sau', 'Ống lồng / giảm xóc đôi, giảm chấn thủy lực'],
    ['Công suất danh định', '1.800 W'],
    ['Loại động cơ', 'BLDC Inhub'],
    ['Chống nước động cơ', 'IP67'],
    ['Quãng đường với 1 pin', 'Khoảng 82 km (30 km/h, 65 kg)'],
  ]),
  addition('viper', official + 'xe-may-dien-vinfast-viper', [
    ['Sạc 0–100%', 'Khoảng 4 giờ 30 phút'],
  ]),
  addition('evo-grand', scooterFAQ, [
    ['Sạc 0–100%', 'Khoảng 6 giờ 30 phút'],
    ['Quãng đường với 1 pin', 'Khoảng 134 km (30 km/h)'],
    ['Quãng đường hỗn hợp với 1 pin', 'Khoảng 89 km'],
    ['Quãng đường hỗn hợp với 2 pin', 'Khoảng 173 km'],
  ]),
  addition('feliz-2025', scooterFAQ, [
    ['Sạc 0–100%', 'Khoảng 6 giờ 30 phút'],
    ['Quãng đường với 1 pin', 'Khoảng 134 km (30 km/h)'],
    ['Quãng đường hỗn hợp với 1 pin', 'Khoảng 89 km'],
    ['Quãng đường hỗn hợp với 2 pin', 'Khoảng 173 km'],
    ['Chống nước động cơ', 'IP67'],
  ]),
  addition('feliz-2027', official + 'xe-may-dien-feliz-the-he-moi', [
    ['Chống nước động cơ', 'IP67'],
    ['Chế độ lái', 'Eco / Sport'],
    ['Hỗ trợ khởi hành ngang dốc', 'Có'],
  ]),
  addition('evo-grand-ii', official + 'xe-may-dien-vinfast-evo-grand-ii', [
    ['Chống nước động cơ', 'IP67'],
    ['Treo trước / sau', 'Ống lồng / giảm xóc đôi, giảm chấn thủy lực'],
  ]),
  addition('evo-grand-lite', scooterFAQ, [
    ['Sạc 0–100%', 'Khoảng 6 giờ 30 phút'],
    ['Khối lượng không tải', 'Khoảng 82 kg; 100 kg với pin phụ'],
    ['Quãng đường với 1 pin', 'Khoảng 70 km (30 km/h)'],
    ['Quãng đường hỗn hợp với 1 pin', 'Khoảng 50 km'],
    ['Quãng đường hỗn hợp với 2 pin', 'Khoảng 134 km'],
    ['Chống nước động cơ', 'IP67'],
  ]),
  addition('flazz', scooterFAQ, [
    ['Sạc 0–100%', 'Khoảng 6 giờ 30 phút'],
    ['Quãng đường với 1 pin', 'Khoảng 70 km (30 km/h)'],
    ['Quãng đường hỗn hợp với 1 pin', 'Khoảng 50 km'],
    ['Quãng đường hỗn hợp với 2 pin', 'Khoảng 98 km'],
    ['Chống nước động cơ', 'IP67'],
  ]),
  addition('zgoo', scooterFAQ, [
    ['Sạc 0–100%', 'Khoảng 6 giờ 30 phút'],
    ['Quãng đường hỗn hợp', 'Khoảng 50 km'],
    ['Chống nước động cơ', 'IP67'],
  ]),
  ...['amio', 'amio-s2'].map((id) =>
    addition(
      id,
      official +
        (id === 'amio-s2'
          ? 'xe-may-dien-vinfast-amio-S2'
          : 'xe-may-dien-vinfast-amio'),
      [
        ['Sạc 0–100%', 'Khoảng 6 giờ'],
        ['Chống nước động cơ', 'IP67'],
      ],
    ),
  ),
  addition(
    'evo-lite-neo',
    documents + '250528-xmd-pin-khac_evo-lite-neo.pdf#page=5',
    [['Bảo hành xe', '3 năm, không giới hạn số km']],
  ),
  // Các mốc dưới đây áp dụng đúng danh sách xe và điều kiện sử dụng của chính sách Việt Nam.
  ...[
    [
      [
        'vf3',
        'vf5',
        'vf6',
        'vf7',
        'vf8-new',
        'vf-mpv7',
        'minio-green',
        'herio-green',
        'nerio-green',
        'limo-green',
      ],
      '7 năm hoặc 160.000 km',
      '8 năm hoặc 160.000 km',
    ],
    [['vf8', 'vf9'], '10 năm hoặc 200.000 km', '10 năm hoặc 200.000 km'],
    [['ec-van'], '5 năm hoặc 130.000 km', '7 năm hoặc 160.000 km'],
  ].flatMap(([ids, vehicle, battery]) =>
    ids.map((id) =>
      addition(id, carPolicy, [
        ['Bảo hành xe', vehicle + ' (sử dụng tiêu chuẩn)'],
        ['Bảo hành pin', battery + ' (mua theo xe mới, sử dụng tiêu chuẩn)'],
      ]),
    ),
  ),
  ...['fadil', 'lux-a', 'lux-sa', 'president'].map((id) =>
    addition(id, carPolicy, [
      ['Bảo hành xe', '10 năm hoặc 200.000 km (sử dụng tiêu chuẩn)'],
    ]),
  ),
  ...[
    'kinet',
    'viper',
    'vero-x',
    'kyo',
    'feliz-ii',
    'feliz-2025',
    'feliz-2027',
    'evo-grand',
    'evo-grand-limited',
    'evo-grand-premia',
    'evo-grand-ii',
    'evo',
    'amio',
    'amio-s',
    'amio-s2',
    'flazz',
    'flazz-max',
    'zgoo',
    'evo-lite',
    'evo-grand-lite',
  ].map((id) =>
    addition(id, scooterPolicy, [
      ['Bảo hành xe', '6 năm, không giới hạn số km (xe LFP bán từ 15/08/2025)'],
      [
        'Bảo hành pin',
        '8 năm, không giới hạn số km (xe LFP bán từ 15/08/2025)',
      ],
    ]),
  ),
];
