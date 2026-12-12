// Dữ liệu thị trường Việt Nam, đối chiếu ngày 12/12/2026.
const official = 'https://vinfastauto.com/vn_vi/';
const cdn = 'https://static-cms-prod.vinfastauto.com/';
const pricePolicy = official + 'vinfast-cong-bo-gia-xe-may-dien-thang-12-2026';
const scooterLaunch =
  official +
  'vinfast-ra-mat-hai-mau-xe-may-dien-cao-cap-sadie-va-rasad-gia-tu-599-trieu-dong';
const greenLaunch =
  official +
  'vinfast-chinh-thuc-nhan-dat-coc-xe-vf-5-va-vf-6-moi-gia-tu-460-va-646-trieu-dong';
const greenBrochure =
  cdn + 'brochure/18112026/18112026-Brochure-VF-5-Green.pdf';
const greenPrices =
  cdn +
  '20261202_thong-bao-chinh-sach-gia-ban-cac-dong-xe-vinfast-thang-12.2026.pdf';
const greenShop =
  'https://shop.vinfastauto.com/vn_vi/dat-coc-o-to-dien-vinfast.html?modelId=Products-Car-VF5GREEN';

import { localVehicleMedia } from './vehicle-media.js';

// Only ship files explicitly included in the public asset inventory.
const publicPhotos = typeof __VINF_LINEUP_MEDIA__ === 'undefined' ? [] : __VINF_LINEUP_MEDIA__;
export const photoFallbacks = new Map();
function photo(id, file, officialURL) {
  const path = `assets/model-preview/${id}/${file}.webp`;
  if (!localVehicleMedia && !publicPhotos.includes(path)) return officialURL;
  photoFallbacks.set(path, officialURL);
  return path;
}
const rasadMedia = cdn + 'statics/e-scooter/rasad/hinh-anh-vinfast-rasad-';
function palette(id, definitions, variantId) {
  return definitions.map(([name, hex, file, imageSource, surcharge]) => ({
    name,
    hex,
    slug: file,
    variantIds: [variantId],
    imageSource,
    surcharge,
    image: photo(id, id === 'sadie' && file === 'nau-titanium' ? 'nau-titanium-hq' : file, imageSource),
  }));
}
function vehicle(id, data) {
  const colors = palette(id, data.paint, data.variantId);
  const image = colors[0].image;
  const [heroSource, backgroundSource] = data.heroArtwork;
  return {
    id,
    ...data,
    colors,
    image,
    cardImage: image,
    sourceDate: '2026-12-12',
    source: official + data.slug,
    hero: {
      image: photo(id, 'hero', heroSource),
      background: backgroundSource ? photo(id, 'hero-background', backgroundSource) : null,
    },
    gallery: data.photos.map(([file, title, source, features = []]) => ({
      path: photo(id, file, source),
      alt: title,
      title,
      features,
    })),
    imageSources: [
      { title: data.title, url: heroSource },
      ...(backgroundSource ? [{ title: data.title, url: backgroundSource }] : []),
      ...data.photos.map(([, title, url]) => ({ title, url })),
      ...colors.map(({ name, imageSource: url }) => ({ title: name, url })),
    ],
  };
}

const black = ['Đen bóng', '#232527', 'den-bong'];
const marble = ['Xanh cẩm thạch', '#334f48', 'xanh-cam-thach'];
const milk = ['Trắng sữa', '#e8e4d7', 'trang-sua'];
const titanium = ['Nâu Titanium', '#78685f', 'nau-titanium'];
const scooterPaint = (id, colors) =>
  colors.map((color) => [
    ...color,
    id === 'rasad'
      ? rasadMedia + `color-${color[2]}-hq-20261118.webp`
      : color[2] === 'nau-titanium'
        ? cdn + 'hinh-anh-vinfast-sadie-mau-nau-tia-home.webp'
        : cdn + `vinfast-sadie-color-${color[2]}-v3.webp`,
    null,
  ]);
const testRange = '160 km (2 pin, thử ở 30 km/h)';
const scooterPerformance = [
  ['Loại động cơ', 'Động cơ đặt giữa'],
  ['Công suất danh định', '3.500 W'],
  ['Công suất tối đa', '7.500 W'],
  ['Tốc độ tối đa', '100 km/h'],
  ['Tăng tốc 0–50 km/h', 'Dưới 6 giây'],
  ['Khả năng leo dốc', '20 km/h trên dốc 10°, với 2 người (65 kg/người)'],
  ['Chế độ lái', 'Eco / Normal / Sport'],
];
const scooterBattery = [
  ['Loại pin', 'LFP'],
  ['Cấu hình pin', '2 pin LFP, 2,3 kWh mỗi pin (tổng 4,6 kWh)'],
  ['Quãng đường thử nghiệm', testRange],
  ['Cổng sạc', 'Cổng sạc có nắp trên thân xe'],
];
const scooterDocuments = [
  { title: 'Thông cáo ra mắt Rasad và Sadie', url: scooterLaunch },
  { title: 'Bảng giá xe máy điện từ 02/12/2026', url: pricePolicy },
];
function newScooter(id, data) {
  return vehicle(id, {
    ...data,
    kind: 'scooter',
    segment: 'Cao cấp',
    variantId: 'dual-battery',
    variantName: 'Kèm 2 pin',
    status: 'Đang mở bán tại Việt Nam',
    standardBatteryCount: 2,
    slug: 'xe-may-dien-vinfast-' + id,
    range: testRange,
    performance: scooterPerformance,
    battery: scooterBattery,
    equipment: [
      ['Phanh trước / sau', 'Đĩa / đĩa'],
      ['ABS', 'Hai kênh'],
      ['HSA', 'Có'],
      ['Phanh tái sinh', '4 mức'],
      ['Số lùi', 'Có đèn cảnh báo khi lùi'],
      ['Chìa khóa', 'Smart Key có lõi cơ dự phòng'],
      ['Cổng USB', 'USB Type-A và Type-C'],
      ['Màn hình', data.display + ' TFT'],
      [
        'Dẫn đường từ điện thoại',
        'Bluetooth, Google Maps và thông báo cuộc gọi',
      ],
      [
        'Ứng dụng VinFast e-Scooter',
        'Định vị xe, tình trạng pin và lịch sử hành trình',
      ],
      ['Đèn pha', 'LED Projector'],
      ['Dung tích cốp', data.storage],
      ['Chống nước động cơ', 'IP67'],
      ['Chống nước pin', 'IP68'],
      ['Bảo hành xe', '6 năm, không giới hạn số km'],
      ['Bảo hành pin', '8 năm, không giới hạn số km'],
      ...(data.chassis || []),
    ],
    documents: scooterDocuments,
    missing: [
      'Công suất và thời gian sạc đầy của bộ sạc đi kèm',
      ...data.missing,
    ],
    faq: [
      [
        'Quãng đường 160 km được đo thế nào?',
        'VinFast thử với hai pin ở 30 km/h. Quãng đường thực tế thay đổi theo tải, tốc độ và điều kiện vận hành.',
      ],
      [
        'Có thể sạc mà không mở cốp không?',
        'Có. Cổng sạc có nắp nằm trên thân xe và tiếp cận được khi đóng cốp.',
      ],
    ],
  });
}

const greenShopImage =
  'https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/';
const greenPaint = [
  ['Infinity Blanc', '#ecebe6', 'ce18', 'dwd7b9c719', 'CE18'],
  ['Desat Silver', '#b4b7ba', 'ce17', 'dwc458d0c3', 'CE17'],
  ['Jet Black', '#242527', 'ce11', 'dwc3466040', 'CE11'],
  ['Solar Ruby', '#a22b32', 'ce2q', 'dw52fe72f8', 'CE2Q'],
  ['Aqua Blue', '#477984', 'ce1p', 'dw2e34f8f1', 'CE1P'],
].map(([name, hex, file, hash, code]) => [
  name,
  hex,
  file,
  greenShopImage + `${hash}/images/VF5GREEN/HA24V/${code}.webp`,
  0,
]);

export const lineupAdditions = {
  'vf5-green': vehicle('vf5-green', {
    title: 'VF 5 Green',
    kind: 'car',
    segment: 'A-SUV',
    slug: 'dat-coc-xe-vf5-green',
    price: 460e6,
    seats: 5,
    range: '320 km (NEDC)',
    variantId: 'green',
    variantName: 'Green',
    preorder: true,
    status: 'Đang nhận đặt cọc tại Việt Nam',
    note: 'VinFast dự kiến giao xe sau Tết Nguyên đán 2027. Số liệu NEDC là dự kiến của hãng.',
    recommendationUse: 'passenger-fleet',
    summary:
      'VF 5 Green là SUV điện 5 chỗ được VinFast niêm yết riêng cho nhóm xe dịch vụ. Cấu hình Green đi kèm mâm thép 16 inch, ghế nỉ và thân xe sơn một màu.',
    paint: greenPaint,
    dimensions: [
      ['Dài × rộng × cao', '3.987 × 1.772 × 1.587 mm'],
      ['Chiều dài cơ sở', '2.513 mm'],
      ['Khoảng sáng gầm', '170 mm (không tải)'],
      ['Số chỗ', 5],
      ['Khoang hành lý sau', '261 L (ISO 3832)'],
      ['Khoang hành lý khi gập ghế sau', '900 L (ISO 3832)'],
    ],
    performance: [
      ['Công suất tối đa', '72 kW'],
      ['Mô-men xoắn cực đại', '180 Nm'],
      ['Dẫn động', 'FWD'],
      ['Chế độ lái', 'Tiết kiệm / Thể thao'],
      ['Phanh tái sinh', '4 mức'],
    ],
    battery: [
      ['Dung lượng pin khả dụng', '37,23 kWh'],
      ['Quãng đường NEDC', '320 km (NEDC)'],
      ['Sạc DC tối đa', '60 kW'],
      ['Sạc AC tối đa', '6,6 kW'],
      ['Sạc 10–70%', 'Dưới 25 phút'],
      ['Bảo hành pin', '8 năm theo chính sách VinFast'],
      ['Bộ sạc tại nhà', 'Phụ kiện chính hãng 7,4 kW'],
    ],
    equipment: [
      ['Hệ thống treo / giảm xóc', 'MacPherson / dầm xoắn'],
      ['Phanh trước / sau', 'Đĩa thông gió / đĩa'],
      ['Phanh đỗ', 'Điện tử, có giữ phanh tự động'],
      ['La-zăng', 'Mâm thép 16 inch kèm ốp'],
      ['Lốp', '195/60 R16'],
      ['Đèn pha', 'LED'],
      ['Đèn hậu', 'LED'],
      ['Gương chiếu hậu', 'Chỉnh điện'],
      ['Chất liệu bọc ghế', 'Nỉ'],
      ['Ghế lái', 'Chỉnh cơ 4 hướng'],
      ['Màn hình', '10 inch'],
      ['Âm thanh', '2 loa'],
      ['Điều hòa', 'Tự động'],
      ['Túi khí', 2],
      ...['ABS', 'EBD', 'BA', 'ESC', 'TCS', 'HSA', 'ESS'].map((label) => [
        label,
        'Có',
      ]),
      ['Camera lùi', 'Phụ kiện chính hãng'],
      ...[
        'Camera 360°',
        'Cảm biến đỗ sau',
        'Giám sát áp suất lốp',
        'Ga tự động',
        'Apple CarPlay / Android Auto',
      ].map((label) => [label, 'Không trang bị']),
      ['Cập nhật phần mềm từ xa', 'FOTA'],
    ],
    missing: [
      'Khối lượng không tải, tải trọng và số liệu tăng tốc của bản Green',
      'Thời hạn bảo hành xe áp dụng riêng cho sử dụng thương mại',
    ],
    documents: [
      { title: 'Brochure VF 5 Green', url: greenBrochure },
      { title: 'Thông báo mở đặt cọc', url: greenLaunch },
      { title: 'Bảng giá và phụ phí màu', url: greenPrices },
      { title: 'Cấu hình và ảnh màu chính thức', url: greenShop },
    ],
    heroArtwork: [
      cdn + 'statics/car/vf5green/vinfast-vf5-green-banner-desktop-0412-hd.webp',
    ],
    photos: [
      [
        'exterior',
        'Ngoại thất',
        cdn + 'vinfast-vf5-green-ngoai-that-the-1-desktop-2011-v3.webp',
      ],
      [
        'interior',
        'Nội thất',
        cdn +
          'statics/car/vf5-green/hinh-anh-vinfast-vf5-green-noi-that-day-desktop.webp',
        ['Màn hình'],
      ],
      [
        'front',
        'Đèn pha',
        cdn + 'vinfast-vf5-green-ngoai-that-the-2-desktop-0112.webp',
      ],
      [
        'rear',
        'Phía sau',
        cdn + 'vinfast-vf5-green-ngoai-that-the-3-desktop-0112.webp',
      ],
    ],
    faq: [
      [
        'Xe đi được bao xa và sạc nhanh bao lâu?',
        'Mức công bố là 320 km theo NEDC. VinFast nêu thời gian sạc DC từ 10% đến 70% dưới 25 phút trong điều kiện thử.',
      ],
      [
        'Màu ngoại thất có phụ phí không?',
        'Cả năm màu đơn sắc được niêm yết là màu tiêu chuẩn trong bảng giá ngày 02/12/2026.',
      ],
    ],
  }),
  rasad: newScooter('rasad', {
    title: 'Rasad',
    price: 65.9e6,
    display: '7 inch',
    storage: '45 L',
    chassis: [
      ['Lốp', '110/80-14 trước; 130/70-13 sau'],
      ['Hệ thống treo / giảm xóc', 'Giảm xóc sau có bình dầu phụ'],
    ],
    summary:
      'Rasad là maxi-scooter điện với kính chắn gió, yên hai tầng và cốp 45 lít. Màn hình TFT 7 inch có thể hiển thị chỉ dẫn từ Google Maps.',
    paint: scooterPaint('rasad', [black, marble, milk, titanium]),
    dimensions: [
      ['Dài × rộng × cao', '2.036 × 750 × 1.220 mm'],
      ['Khoảng sáng gầm', '150 mm'],
      ['Chiều cao yên', '765 mm'],
      ['Tải trọng', '130 kg'],
      ['Khối lượng không tải', '155 kg (gồm pin)'],
    ],
    missing: ['Chiều dài cơ sở của Rasad', 'Phụ phí theo màu, nếu có'],
    heroArtwork: [
      rasadMedia + '360-desktop-01-hq-20261118.webp',
      rasadMedia + 'hero-bg-desktop-hq-20261118.webp',
    ],
    photos: [
      [
        'exterior',
        'Ngoại thất',
        rasadMedia + 'feature-desktop-hq-20261118.webp',
      ],
      [
        'storage',
        'Dung tích cốp',
        rasadMedia + 'highlight-01-cop-xe-20261117.webp',
      ],
      [
        'display',
        'Màn hình',
        rasadMedia + 'highlight-02-dong-ho-20261117.webp',
      ],
      ['key', 'Khóa xe', rasadMedia + 'highlight-03-o-khoa-20261117.webp'],
      [
        'front-brake',
        'ABS',
        rasadMedia + 'highlight-04-banh-truoc-20261117.webp',
        ['Phanh trước / sau'],
      ],
      [
        'headlight',
        'Đèn pha',
        rasadMedia + 'highlight-05-den-truoc-20261117.webp',
      ],
    ],
  }),
  sadie: newScooter('sadie', {
    title: 'Sadie',
    price: 51.9e6,
    display: '5 inch',
    storage: '30 L',
    summary:
      'Sadie kết hợp thân xe bo tròn, đèn pha LED Projector hình kim cương và cốp 30 lít. Xe có màn hình TFT 5 inch và số lùi hỗ trợ khi ra khỏi chỗ đỗ.',
    paint: scooterPaint('sadie', [
      titanium,
      black,
      ['Đỏ tươi', '#b32936', 'do-tuoi'],
      milk,
      marble,
      ['Xám xi măng', '#858b89', 'xam-xi-mang'],
    ]),
    dimensions: [
      ['Dài × rộng × cao', '2.030 × 729 × 1.152 mm'],
      ['Chiều dài cơ sở', '1.430 mm'],
      ['Khoảng sáng gầm', '150 mm'],
      ['Chiều cao yên', '785 mm'],
      ['Tải trọng', '150 kg'],
      ['Khối lượng không tải', '140 kg (gồm pin)'],
    ],
    missing: [
      'Kích thước lốp và cấu hình giảm xóc chi tiết',
      'Phụ phí theo màu, nếu có',
    ],
    heroArtwork: [
      cdn + 'vinfast-sadie-intro-bike-v4.webp',
      cdn + 'vinfast-sadie-intro-bg.webp',
    ],
    photos: [
      ['exterior', 'Ngoại thất', cdn + 'vinfast-sadie-feature-front-v4.webp'],
      ['rear', 'Phía sau', cdn + 'vinfast-sadie-feature-rear-v4.webp'],
      ['display', 'Màn hình', cdn + 'vinfast-sadie-slide-3-v3.webp'],
      ['headlight', 'Đèn pha', cdn + 'vinfast-sadie-slide-5-v3.webp'],
      [
        'front-brake',
        'ABS',
        cdn + 'vinfast-sadie-slide-1-v3.webp',
        ['Phanh trước / sau'],
      ],
      ['seat', 'Chiều cao yên', cdn + 'vinfast-sadie-slide-6-v3.webp'],
      ['reverse', 'Số lùi', cdn + 'vinfast-sadie-slide-4-v3.webp'],
    ],
  }),
};
