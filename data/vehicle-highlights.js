// Dữ liệu phân loại nhu cầu, khoảng giá và nhãn nổi bật/bán chạy (dùng chung cho Tìm kiếm nhanh & Danh mục).

export const NEED_OPTIONS = [
  { id: 'family', label: 'Phù hợp gia đình', shortLabel: 'Gia đình' },
  { id: 'business', label: 'Doanh nghiệp / Dịch vụ', shortLabel: 'Doanh nghiệp' },
  { id: 'city', label: 'Đô thị gọn nhẹ', shortLabel: 'Đô thị' },
  { id: 'longrange', label: 'Đi xa / Đường dài', shortLabel: 'Đường dài' },
  { id: 'student', label: 'Học sinh / Tiết kiệm', shortLabel: 'Tiết kiệm' },
];

export const PRICE_RANGES = [
  { id: 'under-20', label: 'Dưới 20 triệu', minM: 0, maxM: 20 },
  { id: '20-45', label: '20 – 45 triệu', minM: 20, maxM: 45 },
  { id: '150-350', label: '150 – 350 triệu', minM: 150, maxM: 350 },
  { id: '350-600', label: '350 – 600 triệu', minM: 350, maxM: 600 },
  { id: '600-900', label: '600 – 900 triệu', minM: 600, maxM: 900 },
  { id: 'over-900', label: 'Trên 900 triệu', minM: 900, maxM: null },
];

export const BADGE_META = {
  bestseller: { id: 'bestseller', label: 'Bán chạy', tone: 'hot' },
  new: { id: 'new', label: 'Mới ra mắt', tone: 'new' },
  fleet: { id: 'fleet', label: 'Chuyên doanh nghiệp', tone: 'fleet' },
  flagship: { id: 'flagship', label: 'Cao cấp', tone: 'flagship' },
};

const VEHICLE_OVERRIDES = {
  vf3: {
    badge: 'bestseller',
    bestseller: true,
    rank: 1,
    needs: ['city', 'family'],
  },
  vf5: {
    badge: 'bestseller',
    bestseller: true,
    rank: 2,
    needs: ['city', 'family', 'business'],
  },
  vf6: {
    badge: 'bestseller',
    bestseller: true,
    rank: 3,
    needs: ['family', 'city', 'longrange'],
  },
  vf7: {
    badge: 'bestseller',
    bestseller: true,
    rank: 4,
    needs: ['family', 'longrange'],
  },
  limo: {
    badge: 'bestseller',
    bestseller: true,
    rank: 5,
    needs: ['business', 'family', 'longrange'],
  },
  'evo-grand': {
    badge: 'bestseller',
    bestseller: true,
    rank: 6,
    needs: ['city', 'student', 'longrange'],
  },
  'feliz-ii': {
    badge: 'bestseller',
    bestseller: true,
    rank: 7,
    needs: ['city', 'student'],
  },
  'evo-grand-premia': {
    badge: 'bestseller',
    bestseller: true,
    rank: 8,
    needs: ['city', 'student', 'longrange'],
  },
  vf8: {
    badge: 'flagship',
    bestseller: false,
    rank: 9,
    needs: ['family', 'longrange', 'business'],
  },
  vf9: {
    badge: 'flagship',
    bestseller: false,
    rank: 10,
    needs: ['family', 'longrange', 'business'],
  },
  'vf-mpv7': {
    badge: 'new',
    bestseller: false,
    rank: 11,
    needs: ['family', 'business', 'longrange'],
  },
  'vf8-new': {
    badge: 'new',
    bestseller: false,
    rank: 12,
    needs: ['family', 'longrange', 'business'],
  },
  vf2: {
    badge: 'new',
    bestseller: false,
    rank: 13,
    needs: ['city'],
  },
  'vf-wild': {
    badge: 'new',
    bestseller: false,
    rank: 14,
    needs: ['family', 'longrange', 'business'],
  },
  kinet: {
    badge: 'new',
    bestseller: false,
    rank: 15,
    needs: ['city'],
  },
  viper: {
    badge: 'new',
    bestseller: false,
    rank: 16,
    needs: ['city'],
  },
  herio: {
    badge: 'fleet',
    bestseller: false,
    rank: 17,
    needs: ['business', 'city'],
  },
  minio: {
    badge: 'fleet',
    bestseller: false,
    rank: 18,
    needs: ['business', 'city'],
  },
  nerio: {
    badge: 'fleet',
    bestseller: false,
    rank: 19,
    needs: ['business', 'family'],
  },
  ecvan: {
    badge: 'fleet',
    bestseller: false,
    rank: 20,
    needs: ['business', 'city'],
  },
  ebus: {
    badge: 'fleet',
    bestseller: false,
    rank: 21,
    needs: ['business'],
  },
  'vero-x': {
    badge: null,
    bestseller: false,
    rank: 22,
    needs: ['city', 'longrange'],
  },
  'feliz-2025': {
    badge: null,
    bestseller: false,
    rank: 23,
    needs: ['city', 'student', 'longrange'],
  },
  'feliz-2027': {
    badge: null,
    bestseller: false,
    rank: 24,
    needs: ['city', 'student', 'longrange'],
  },
  'evo-grand-ii': {
    badge: null,
    bestseller: false,
    rank: 25,
    needs: ['city', 'student', 'longrange'],
  },
  'evo-grand-limited': {
    badge: null,
    bestseller: false,
    rank: 26,
    needs: ['city', 'longrange'],
  },
  'vf5-green': {
    badge: 'fleet',
    rank: 27,
    needs: ['business', 'city'],
  },
  rasad: {
    badge: 'new',
    rank: 28,
    needs: ['city', 'longrange'],
  },
  sadie: {
    badge: 'new',
    rank: 29,
    needs: ['city', 'longrange'],
  },
  president: {
    badge: 'flagship',
    bestseller: false,
    rank: 80,
    needs: ['family', 'business'],
  },
  'lux-sa': {
    badge: null,
    bestseller: false,
    rank: 81,
    needs: ['family'],
  },
  'lux-a': {
    badge: null,
    bestseller: false,
    rank: 82,
    needs: ['family', 'business'],
  },
  fadil: {
    badge: null,
    bestseller: false,
    rank: 83,
    needs: ['city'],
  },
};

export function getVehicleHighlights(product) {
  const override = VEHICLE_OVERRIDES[product.id];
  if (override) {
    return {
      needs: override.needs,
      badge: override.badge ? BADGE_META[override.badge] : null,
      bestseller: Boolean(override.bestseller),
      rank: override.rank,
    };
  }
  const needs = [];
  if (product.group === 'scooter') {
    needs.push('city');
    if (Number.isFinite(product.price) && product.price <= 28_000_000) {
      needs.push('student');
    }
    if (product.range && /262|198|200/i.test(product.range)) {
      needs.push('longrange');
    }
  } else if (product.group === 'service') {
    needs.push('business');
  } else if (product.group === 'personal') {
    needs.push('family');
  }
  return {
    needs,
    badge: null,
    bestseller: false,
    rank: product.group === 'historical' ? 90 : 40,
  };
}

export function matchPriceRange(price, rangeId) {
  if (!rangeId) return true;
  if (!Number.isFinite(price) || price <= 0) return false;
  const spec = PRICE_RANGES.find((r) => r.id === rangeId);
  if (!spec) return true;
  const priceM = price / 1_000_000;
  if (spec.minM !== null && priceM < spec.minM) return false;
  if (spec.maxM !== null && priceM > spec.maxM) return false;
  return true;
}

export function needLabelById(id) {
  return NEED_OPTIONS.find((item) => item.id === id)?.shortLabel || '';
}
