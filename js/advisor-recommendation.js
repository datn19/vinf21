import { products } from '../data/products.js';
import { getVehicleHighlights } from '../data/vehicle-highlights.js';
import {
  getSpecificationFields,
  vehicleSpecifications,
} from '../data/vehicle-specifications.js';
import { cosineSimilarity, vehicleVector } from './vehicle-recommendation.js';

export const advisorKinds = [
  [
    'car',
    'Ô tô điện',
    3e9,
    1e7,
    [
      'urban',
      'family',
      'taxi',
      'longrange',
      'value',
      'safety',
      'comfort',
      'performance',
    ],
  ],
  [
    'scooter',
    'Xe máy điện',
    1e8,
    5e5,
    [
      'urban',
      'school',
      'delivery',
      'longrange',
      'value',
      'storage',
      'comfort',
      'performance',
    ],
  ],
  [
    'bicycle',
    'Xe đạp điện',
    5e7,
    5e5,
    ['urban', 'school', 'recreation', 'value'],
  ],
  [
    'commercial',
    'Xe thương mại',
    3e9,
    1e7,
    ['cargo', 'taxi', 'passenger', 'value', 'longrange'],
  ],
  ['bus', 'Xe buýt', 3e9, 1e7, ['transit', 'longrange']],
  ['petrol', 'Xe xăng lịch sử', 5e9, 1e7, []],
];

// Giá, quãng đường, an toàn, tiện nghi, hiệu năng, tính thực dụng.
export const advisorNeeds = {
  urban: ['Đi lại trong đô thị', [25, 15, 15, 10, 5, 30]],
  family: ['Gia đình', [15, 15, 30, 25, 5, 10]],
  taxi: ['Taxi và gọi xe', [30, 30, 15, 5, 5, 15]],
  passenger: ['Chở khách dịch vụ', [18, 28, 20, 12, 5, 17]],
  cargo: ['Chở hàng', [20, 22, 8, 0, 8, 42]],
  transit: ['Vận tải công cộng', [8, 40, 20, 5, 5, 22]],
  longrange: ['Đi đường dài', [10, 35, 20, 20, 10, 5]],
  value: ['Tiết kiệm chi phí', [45, 30, 10, 0, 0, 15]],
  safety: ['Ưu tiên an toàn', [10, 15, 50, 10, 5, 10]],
  comfort: ['Công nghệ và tiện nghi', [15, 15, 10, 45, 5, 10]],
  performance: ['Hiệu năng cao', [10, 15, 15, 10, 40, 10]],
  school: ['Đi học', [35, 15, 15, 5, 0, 30]],
  delivery: ['Giao hàng', [25, 25, 10, 0, 5, 35]],
  storage: ['Cốp rộng', [15, 15, 10, 5, 0, 55]],
  recreation: ['Giải trí và vận động', [20, 25, 15, 10, 5, 25]],
};

export const advisorScoring = {
  similarity: 0.45,
  utility: 0.4,
  confidence: 0.15,
  threshold: 0.46,
  reserve: 0.25,
};
const clamp = (value) => Math.min(1, Math.max(0, value));
const passengerFleet = new Set([
  'minio-green',
  'herio-green',
  'nerio-green',
  'limo-green',
]);
const categories = (product) => {
  const id = product.detailPath || product.id;
  if (product.group === 'historical') return ['petrol'];
  if (id === 'ebus') return ['bus'];
  if (id === 'ec-van' || id === 'vf-wild') return ['commercial'];
  if (id === 'drgnfly') return ['bicycle'];
  if (product.group === 'scooter') return ['scooter'];
  if (product.recommendationUse === 'passenger-fleet') return ['commercial'];
  return passengerFleet.has(id) ? ['car', 'commercial'] : ['car'];
};
const number = (value) =>
  Number(
    String(value)
      .replace(/\.(?=\d{3}\b)/g, '')
      .replace(',', '.'),
  );
const positive = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;
const uncertainEquipment =
  /tùy|tuỳ|chưa|không rõ|chỉ có|có trên|từ phiên bản|phụ kiện/iu;
const absentEquipment = /^(?:không(?: có| trang bị)?|n\/a|[-—])\s*$/iu;
const available = (value) =>
  Boolean(
    value && !uncertainEquipment.test(value) && !absentEquipment.test(value),
  );

let profileCache;
function profiles() {
  if (profileCache) return profileCache;
  const specs = new Map(
    vehicleSpecifications.map((model) => [model.id, model]),
  );
  profileCache = products.flatMap((product) => {
    const id = product.detailPath || product.id;
    const model = specs.get(id);
    return (model?.variants || []).map((variant, index) => {
      const fields = new Map(
        getSpecificationFields(model, index).map((field) => [
          field.id,
          String(field.value),
        ]),
      );
      const measure = (key, unit) => {
        const value = fields.get(key);
        const match = value?.match(
          new RegExp(
            '^\\s*(?:(?:khoảng|tới)\\s+|~\\s*)?(\\d+(?:[.,]\\d+)*)\\s*' +
              unit +
              '(?!\\w)',
            'i',
          ),
        );
        return match ? number(match[1]) : null;
      };
      // Không dùng quãng đường pin phụ, hỗ trợ đạp hoặc kết hợp xăng/điện làm quãng đường điện tiêu chuẩn.
      const rangeKey = [
        'range_nedc',
        'range_wltp',
        'range_manufacturer_one_battery',
        'range_manufacturer',
        ...(id === 'kinet' || product.standardBatteryCount === 2
          ? ['range_manufacturer_with_optional_battery']
          : []),
        ...(id === 'drgnfly' ? ['range_pedal'] : []),
      ].find((key) => fields.has(key));
      const rawRange = fields.get(rangeKey);
      const optionalRange = fields.get(
        'range_manufacturer_with_optional_battery',
      );
      const range =
        id === 'vf-wild' ? null : rawRange?.match(/(\d+(?:[.,]\d+)*)\s*km\b/i);
      const cycle =
        rangeKey === 'range_nedc'
          ? 'NEDC'
          : rangeKey === 'range_wltp'
            ? 'WLTP'
            : '';
      const length = fields.get('dimensions')?.match(/^(\d+(?:[.,]\d+)*)\s*×/u);
      return {
        product,
        id,
        variant,
        kinds: categories(product),
        fields,
        measure,
        price: positive(variant.price) ? variant.price : null,
        rangeKm: range ? number(range[1]) : null,
        rangeLabel: range
          ? rawRange +
            (cycle && !rawRange.includes(cycle) ? ' (' + cycle + ')' : '')
          : optionalRange || null,
        rangeQualifier:
          id === 'drgnfly'
            ? 'Hỗ trợ đạp'
            : id === 'kinet'
              ? 'Với 2 pin'
              : !range && optionalRange
                ? 'Với pin phụ'
                : '',
        length: length ? number(length[1]) : null,
        seats:
          measure('seats', '(?:chỗ)?') ??
          (product.group !== 'scooter' && id !== 'ebus' ? product.seats : null),
        tags: vehicleVector(product),
        rangeConflict: model.conflicts?.some((note) =>
          /quãng đường|tầm chạy/i.test(note),
        ),
        rank: getVehicleHighlights(product).rank,
      };
    });
  });
  return profileCache;
}

export function advisorBudget(kind, candidates = profiles()) {
  const [, , floor, step] = advisorKinds.find((row) => row[0] === kind);
  const highest = Math.max(
    floor,
    ...candidates
      .filter((p) => p.kinds.includes(kind) && positive(p.price))
      .map((p) => p.price),
  );
  const ceiling = Math.ceil(highest / step) * step;
  return { step, ceiling, unlimited: ceiling + step };
}

export function advisorWeights(needs) {
  const distinct = [...new Set(needs)].filter((key) =>
    Object.hasOwn(advisorNeeds, key),
  );
  const specific = distinct.filter(
    (key) => key !== 'urban' || !distinct.includes('school'),
  );
  const selected = specific.length ? specific : ['urban'];
  const weights = advisorNeeds[selected[0]][1].map(
    (_, i) =>
      selected.reduce((sum, key) => sum + advisorNeeds[key][1][i], 0) /
      selected.length /
      100,
  );
  return new Map(weights.map((weight, i) => [i, weight]));
}

export function advisorConflict(needs) {
  return (
    needs.includes('cargo') &&
    (needs.includes('taxi') ||
      needs.includes('passenger') ||
      needs.includes('family'))
  );
}

export function needsCommercialPurpose(kind, needs) {
  return (
    kind === 'commercial' &&
    !needs.some((key) => ['cargo', 'taxi', 'passenger'].includes(key))
  );
}

function compatible(p, needs) {
  const fleet = passengerFleet.has(p.id) || p.product.recommendationUse === 'passenger-fleet';
  const cargo = p.id === 'ec-van' || p.id === 'vf-wild';
  return (
    (!needs.includes('cargo') || cargo) &&
    (!needs.includes('taxi') ||
      fleet ||
      (p.kinds.includes('car') && p.seats >= 5)) &&
    (!needs.includes('passenger') || (fleet && p.seats >= 5)) &&
    (!needs.includes('family') || p.seats >= 4) &&
    (!needs.includes('transit') || p.id === 'ebus')
  );
}

function scoreProfile(p, criteria, weights) {
  const { kind, needs, dailyKm, min, max } = criteria;
  const { fields, measure, price, rangeKm, seats, tags } = p;
  const small = kind === 'scooter' || kind === 'bicycle';
  const cargo = needs.includes('cargo') || p.id === 'ec-van';
  const urban = needs.some((need) =>
    ['urban', 'school', 'delivery'].includes(need),
  );
  const rangeUtility =
    rangeKm == null
      ? null
      : clamp((rangeKm * (1 - advisorScoring.reserve)) / Math.max(1, dailyKm));
  const charge = measure('charge_dc', 'kW');
  const power =
    measure('power_peak', 'kW') ??
    (measure('power_peak', 'W') == null
      ? null
      : measure('power_peak', 'W') / 1000);
  const conditionalStorage = [
    fields.get('storage'),
    fields.get('cargo_rear'),
  ].find((value) => value && !/pin phụ|gập/i.test(value));
  const space = conditionalStorage?.match(/^(\d+(?:[.,]\d+)*)\s*(?:lít|L)\b/i);
  const storage = space ? number(space[1]) : null;
  const payload = measure('payload', 'kg');
  const safety = [
    'abs',
    'esc',
    'hsa',
    'tui_khi',
    'rear_camera',
    'surround_camera',
  ];
  const comfort = [
    'display',
    'dieu_hoa',
    'cabin_filter',
    'phone_projection',
    'key',
  ];
  const evidence = (keys) => {
    const values = keys.map((key) => fields.get(key));
    const known = values.filter(
      (value) => available(value) || absentEquipment.test(value ?? ''),
    ).length;
    return {
      score: known
        ? clamp(values.filter(available).length / (small ? 2 : 4))
        : null,
      reliability: known / keys.length,
    };
  };
  const safetyEvidence = evidence(safety);
  const comfortEvidence = evidence(comfort);
  const busCapacity = measure('suc_chua_ban_hoc_sinh', 'người');
  const practicality =
    kind === 'bus'
      ? busCapacity == null
        ? null
        : clamp(busCapacity / 30)
      : cargo
        ? payload == null
          ? null
          : clamp(payload / 650)
        : needs.some((key) => ['family', 'taxi', 'passenger'].includes(key))
          ? seats
            ? needs.includes('family') && storage != null
              ? 0.8 * clamp(seats / 5) + 0.2 * clamp(storage / 350)
              : clamp(seats / 5)
            : null
          : needs.includes('storage')
            ? storage == null
              ? null
              : clamp(storage / 30)
            : p.length
              ? urban
                ? clamp(
                    1 -
                      (p.length - (small ? 1600 : 3500)) / (small ? 900 : 2400),
                  )
                : clamp((small ? 1900 : 4300) / p.length)
              : null;
  const costTarget = max ?? advisorKinds.find((row) => row[0] === kind)[2];
  const cost =
    price == null
      ? null
      : clamp(
          1 -
            0.55 *
              Math.sqrt(clamp((price - min) / Math.max(1, costTarget - min))),
        );
  const suitability = [
    cost,
    rangeUtility == null
      ? null
      : needs.includes('longrange') && !small && charge
        ? 0.85 * rangeUtility + 0.15 * clamp(charge / 120)
        : rangeUtility,
    safetyEvidence.score,
    comfortEvidence.score,
    power == null ? null : clamp(power / (small ? 4 : 175)),
    practicality,
  ];
  const user = new Map(suitability.map((_, i) => [i, 1]));
  const vector = new Map(suitability.map((value, i) => [i, value ?? 0]));
  const similarity = cosineSimilarity(user, vector, weights);
  let utility = 0,
    confidence = 0;
  suitability.forEach((value, i) => {
    if (value == null) return;
    utility += value * weights.get(i);
    const reliability =
      i === 1 && p.rangeConflict
        ? 0.55
        : i === 1 && /^(?:tới|khoảng|~)/iu.test(p.rangeLabel ?? '')
          ? 0.85
          : i === 2
            ? safetyEvidence.reliability
            : i === 3
              ? comfortEvidence.reliability
              : 1;
    confidence += weights.get(i) * reliability;
  });
  const score =
    100 *
    (advisorScoring.similarity * similarity +
      advisorScoring.utility * utility +
      advisorScoring.confidence * confidence);
  const reasons = [];
  if (
    needs.some((key) => ['family', 'taxi', 'passenger'].includes(key)) &&
    seats >= 4
  )
    reasons.push(['Số chỗ', seats]);
  if (cargo && payload != null) reasons.push(['Tải trọng', payload + ' kg']);
  if (busCapacity != null)
    reasons.push([
      'Sức chứa bản học sinh',
      fields.get('suc_chua_ban_hoc_sinh'),
    ]);
  if (needs.includes('family') && storage != null)
    reasons.push(['Khoang hành lý sau', storage + ' L']);
  if (
    needs.some((key) => ['family', 'safety'].includes(key)) &&
    available(fields.get('tui_khi'))
  )
    reasons.push(['Túi khí', fields.get('tui_khi')]);
  if (urban && p.length) reasons.push(['Chiều dài xe', p.length + ' mm']);
  if (needs.includes('performance') && power)
    reasons.push(['Công suất tối đa', power + ' kW']);
  if (needs.includes('storage') && storage)
    reasons.push(['Dung tích cốp', storage + ' L']);
  if (needs.includes('longrange') && charge)
    reasons.push(['Sạc DC tối đa', charge + ' kW']);
  if (rangeUtility >= 1 && !p.rangeConflict)
    reasons.push(['Đủ quãng đường theo ước tính']);
  if (cost != null && (min > 0 || max != null))
    reasons.push(['Phù hợp ngân sách']);
  if (reasons.length < 2 && available(fields.get('display')))
    reasons.push(['Màn hình', fields.get('display')]);
  if (reasons.length < 2 && tags.has('body:suv'))
    reasons.push(['Kiểu thân xe', 'SUV']);
  if (reasons.length < 2 && rangeKm != null && rangeUtility < 1)
    reasons.push(['Quãng đường công bố', p.rangeLabel]);
  const limitation =
    rangeKm == null
      ? 'Chưa xác minh quãng đường cho cấu hình này.'
      : p.rangeConflict
        ? 'Các nguồn công bố quãng đường chưa thống nhất.'
        : rangeUtility < 1
          ? 'Có thể cần sạc thêm trong ngày.'
          : confidence < 0.8
            ? 'Một số tiêu chí chưa có dữ liệu xác minh.'
            : '';
  return {
    ...p,
    score,
    utility,
    confidence,
    reasons: reasons.slice(0, 3),
    limitation,
  };
}

export function recommendForAdvisor(criteria, candidates = profiles()) {
  const { kind, min, max, dailyKm, needs } = criteria;
  const allowed = advisorKinds.find((row) => row[0] === kind)?.[4];
  if (
    !allowed?.length ||
    !Number.isFinite(dailyKm) ||
    dailyKm < 0 ||
    !Number.isFinite(min) ||
    min < 0 ||
    (max != null && (!Number.isFinite(max) || max < min)) ||
    needs.some((need) => !allowed.includes(need)) ||
    advisorConflict(needs) ||
    needsCommercialPurpose(kind, needs)
  )
    return [];
  const restricted = min > 0 || max != null;
  const weights = advisorWeights(needs);
  const ranked = candidates
    .filter(
      (p) =>
        p.kinds.includes(kind) &&
        compatible(p, needs) &&
        (positive(p.price)
          ? p.price >= min && (max == null || p.price <= max)
          : !restricted),
    )
    .map((p) => scoreProfile(p, criteria, weights))
    .filter((p) => p.score >= advisorScoring.threshold * 100)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.utility - a.utility ||
        b.confidence - a.confidence ||
        a.rank - b.rank ||
        a.id.localeCompare(b.id) ||
        a.variant.id.localeCompare(b.variant.id),
    );
  const seen = new Set();
  return ranked
    .filter(({ id }) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, 3);
}
