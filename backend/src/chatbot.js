import { limit } from './limits.js';
import { products, money } from '../../data/products.js';
import { exteriorColors } from '../../data/exterior-colors.js';
import {
  vehicleSpecifications,
  getSpecificationFields,
} from '../../data/vehicle-specifications.js';
import { getVehicleHighlights } from '../../data/vehicle-highlights.js';
import { accessories } from '../../data/accessories.js';
import { onRoadCost, loanSchedule } from '../../js/cost-calculations.js';
import corpus from '../../data/chatbot-corpus.json' with { type: 'json' };
import locatorData from '../../data/locator-public.json' with { type: 'json' };

// Minimal safe shims so pure ESM advisor-recommendation.js runs in Node without touching shared files
if (typeof globalThis.location === 'undefined') {
  globalThis.location = {
    protocol: 'http:',
    hostname: '127.0.0.1',
    origin: 'http://127.0.0.1:3000',
    href: 'http://127.0.0.1:3000/',
  };
}
if (typeof globalThis.window === 'undefined') {
  globalThis.window = {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  };
}
if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    hidden: false,
    addEventListener() {},
    querySelector() {
      return null;
    },
  };
}

let advisorModulePromise = null;
function loadAdvisor() {
  if (!advisorModulePromise) {
    advisorModulePromise = import('../../js/advisor-recommendation.js');
  }
  return advisorModulePromise;
}

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_MESSAGE_LEN = 500;
const MAX_HISTORY_TURNS = 8;
const MAX_TOOL_ROUNDS = 3;
const REQUEST_TIMEOUT_MS = 22000;
const GEOCODE_TIMEOUT_MS = 4500;
const REPLY_CACHE_TTL_MS = 120000;
const REPLY_CACHE_MAX = 50;
const replyCache = new Map();

const LOCATIONS = Array.isArray(locatorData?.locations)
  ? locatorData.locations
  : [];

const specById = new Map(vehicleSpecifications.map((s) => [s.id, s]));

// Curated instant coordinates for high-frequency Vietnamese landmarks (avoids Nominatim misses/rate limits)
const LANDMARK_COORDS = [
  { keys: ['ktx khu a', 'ky tuc xa khu a', 'ktx a dhqg', 'dhqg hcm', 'lang dai hoc thu duc', 'lang dai hoc', 'uit', 'dai hoc cong nghe thong tin'], lat: 10.8781, lng: 106.8063, label: 'KTX Khu A – ĐHQG TP.HCM (Thủ Đức)' },
  { keys: ['ktx khu b', 'ky tuc xa khu b', 'ktx b dhqg'], lat: 10.8825, lng: 106.7826, label: 'KTX Khu B – ĐHQG TP.HCM (Dĩ An / Thủ Đức)' },
  { keys: ['cho ben thanh', 'ben thanh', 'quan 1'], lat: 10.7725, lng: 106.6980, label: 'Chợ Bến Thành, Quận 1, TP.HCM' },
  { keys: ['landmark 81', 'vinhomes central park', 'binh thanh'], lat: 10.7949, lng: 106.7218, label: 'Landmark 81, Bình Thạnh, TP.HCM' },
  { keys: ['tan son nhat', 'san bay tan son nhat'], lat: 10.8185, lng: 106.6588, label: 'Sân bay Tân Sơn Nhất, TP.HCM' },
  { keys: ['phu my hung', 'quan 7'], lat: 10.7296, lng: 106.7218, label: 'Phú Mỹ Hưng, Quận 7, TP.HCM' },
  { keys: ['ho guom', 'ho hoan kiem', 'hoan kiem'], lat: 21.0285, lng: 105.8542, label: 'Hồ Hoàn Kiếm, Hà Nội' },
  { keys: ['vinhomes ocean park', 'ocean park', 'gia lam'], lat: 20.9920, lng: 105.9450, label: 'Vinhomes Ocean Park, Gia Lâm, Hà Nội' },
  { keys: ['vinhomes smart city', 'smart city', 'tay mo'], lat: 21.0055, lng: 105.7430, label: 'Vinhomes Smart City, Tây Mỗ, Hà Nội' },
  { keys: ['my dinh', 'ben xe my dinh'], lat: 21.0286, lng: 105.7793, label: 'Khu vực Mỹ Đình, Hà Nội' },
  { keys: ['noi bai', 'san bay noi bai'], lat: 21.2187, lng: 105.8042, label: 'Sân bay Nội Bài, Hà Nội' },
  { keys: ['cau rong', 'da nang'], lat: 16.0611, lng: 108.2277, label: 'Cầu Rồng, Đà Nẵng' },
  { keys: ['ben ninh kieu', 'ninh kieu', 'can tho'], lat: 10.0342, lng: 105.7880, label: 'Bến Ninh Kiều, Cần Thơ' },
  { keys: ['hai phong', 'nha hat lon hai phong'], lat: 20.8561, lng: 106.6822, label: 'Trung tâm TP. Hải Phòng' },
];

const geocodeCache = new Map();

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .replace(/\b(vf)\s*(\d+|wild|mpv\s*7)\b/g, (_, p, r) => `${p}${r.replace(/\s+/g, '')}`)
    .replace(/\s+/g, ' ')
    .trim();
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Build fast alias lookup for all 45 products
const VEHICLE_ALIASES = products
  .map((p) => {
    const id = p.detailPath || p.id;
    const rawNames = new Set([
      p.id,
      p.detailPath || '',
      p.name,
      p.name.replace(/^VinFast\s+/i, ''),
      p.name.replace(/\s+/g, ''),
      p.name.replace(/^VinFast\s+/i, '').replace(/\s+/g, ''),
    ]);
    if (id === 'vf-mpv7') {
      rawNames.add('mpv7');
      rawNames.add('mpv 7');
      rawNames.add('vfmpv7');
    }
    if (id === 'vf-wild') rawNames.add('wild');
    if (id === 'vf8-new') {
      rawNames.add('vf8 moi');
      rawNames.add('vf 8 moi');
      rawNames.add('vf8 the he moi');
      rawNames.add('all new vf8');
    }
    if (id === 'ebus') {
      rawNames.add('vinbus');
      rawNames.add('xe buyt');
      rawNames.add('xe buyt dien');
    }
    if (id === 'drgnfly') {
      rawNames.add('dragonfly');
      rawNames.add('xe dap dien');
    }
    if (id === 'lux-a') rawNames.add('lux a2.0');
    if (id === 'lux-sa') rawNames.add('lux sa2.0');
    const aliases = [...rawNames]
      .map(normalizeText)
      .filter((s) => s.length >= 2);
    return { product: p, id, aliases };
  })
  .sort((a, b) => {
    const maxA = Math.max(...a.aliases.map((x) => x.length));
    const maxB = Math.max(...b.aliases.map((x) => x.length));
    return maxB - maxA;
  });

function resolveVehicle(query) {
  const q = normalizeText(query);
  if (!q) return null;
  // 1. Exact alias match
  for (const entry of VEHICLE_ALIASES) {
    if (entry.aliases.includes(q)) return entry.product;
  }
  // 2. Longest substring boundary match
  let best = null;
  let bestLen = 0;
  for (const entry of VEHICLE_ALIASES) {
    for (const alias of entry.aliases) {
      const re = new RegExp(`(?:^|\\s)${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`);
      if (re.test(q) && alias.length > bestLen) {
        best = entry.product;
        bestLen = alias.length;
      }
    }
  }
  if (best) return best;
  // 3. Partial contains fallback
  for (const entry of VEHICLE_ALIASES) {
    if (entry.aliases.some((a) => a.includes(q) || q.includes(a))) {
      return entry.product;
    }
  }
  return null;
}

function getVehicleSummaryObject(product, includeColors = true, includeSpecs = true) {
  const id = product.detailPath || product.id;
  const spec = specById.get(id) || specById.get(product.id);
  const hl = getVehicleHighlights(id);
  const colorEntry = exteriorColors[id] || exteriorColors[product.id];

  const out = {
    id,
    name: product.name,
    group: product.group,
    segment: product.segment,
    price_vnd: Number.isFinite(product.price) ? product.price : null,
    price_display: Number.isFinite(product.price) ? money(product.price) : 'Chưa công bố',
    range: product.range || null,
    seats: product.seats || null,
    page: id,
  };

  if (spec?.variants?.length) {
    out.variants = spec.variants.map((v) => ({
      name: v.name,
      price: Number.isFinite(v.price) ? money(v.price) : v.priceLabel || 'Chưa công bố',
    }));
  }

  if (hl?.highlights?.length) {
    out.highlights = hl.highlights.slice(0, 4);
  }

  if (includeColors) {
    if (colorEntry?.colors?.length) {
      out.colors = {
        count: colorEntry.colors.length,
        names: colorEntry.colors.map((c) => c.name),
        status: colorEntry.status || 'complete',
        scope: colorEntry.scope || null,
        limitation: colorEntry.limitation || null,
      };
    } else {
      out.colors = {
        count: 0,
        names: [],
        note: 'Chưa có bảng màu ngoại thất xác minh trong dữ liệu VINf21.',
      };
    }
  }

  if (includeSpecs && spec) {
    const rawFields = getSpecificationFields(spec);
    const fieldMap = new Map(
      (Array.isArray(rawFields) ? rawFields : [])
        .filter((f) => f && f.id && f.value)
        .map((f) => [f.id, f.value]),
    );
    const pickKeys = [
      'dimensions',
      'wheelbase',
      'groundClearance',
      'seats',
      'power',
      'torque',
      'drive',
      'battery',
      'range',
      'fastCharge',
      'topSpeed',
      'trunk',
      'airbags',
      'display',
      'warranty',
    ];
    const keySpecs = {};
    for (const k of pickKeys) {
      const val = fieldMap.get(k);
      if (val) keySpecs[k] = val;
    }
    if (Object.keys(keySpecs).length) out.specs = keySpecs;
  }

  return out;
}

async function geocodePlace(place) {
  const raw = String(place || '').trim();
  const norm = normalizeText(raw);
  if (!norm) return null;

  for (const lm of LANDMARK_COORDS) {
    if (lm.keys.some((k) => norm.includes(k))) {
      return { lat: lm.lat, lng: lm.lng, label: lm.label, source: 'landmark' };
    }
  }

  if (geocodeCache.has(norm)) return geocodeCache.get(norm);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&limit=1&q=${encodeURIComponent(raw + ', Vietnam')}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VINf21-Academic-Assistant/1.0 (https://github.com/datn19/vinf21)',
        'Accept-Language': 'vi,en',
      },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (Array.isArray(rows) && rows[0]?.lat && rows[0]?.lon) {
      const found = {
        lat: Number(rows[0].lat),
        lng: Number(rows[0].lon),
        label: rows[0].display_name || raw,
        source: 'nominatim',
      };
      geocodeCache.set(norm, found);
      return found;
    }
  } catch {
    // Graceful fallback handled below
  } finally {
    clearTimeout(timer);
  }
  return null;
}

function formatLocationRecord(loc, distKm) {
  const bestAddr =
    loc.verifiedAddress ||
    loc.reportedAddress ||
    loc.approximateAddress ||
    (loc.address && !/nguồn chưa ghi/i.test(loc.address) ? loc.address : null) ||
    [loc.ward, loc.province].filter(Boolean).join(', ') ||
    'Chưa có địa chỉ đường cụ thể (chỉ có tọa độ tham khảo)';

  const tags = loc.originalOsmTags || {};
  const power =
    tags['socket:type2_combo:output'] ||
    tags['socket:type2:output'] ||
    null;

  return {
    id: loc.id,
    name: loc.name,
    category: loc.category,
    address: bestAddr,
    ward: loc.ward || null,
    province: loc.province || null,
    distance_km: Number.isFinite(distKm) ? Number(distKm.toFixed(2)) : null,
    power: power,
    opening_hours: loc.openingHours || null,
    lat: loc.lat,
    lng: loc.lng,
    directions_url: `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`,
  };
}

function isLocationKindMatch(loc, kind) {
  const cat = normalizeText(loc.category || '');
  if (kind === 'charging') return cat.includes('tram sac') || cat.includes('sac');
  if (kind === 'showroom') return cat.includes('showroom') || cat.includes('cua hang') || cat.includes('xuong');
  return true;
}

function vehicleLink(product) {
  return product.detailPath
    ? { label: `Xem ${product.name}`, page: product.detailPath }
    : { label: `Xem ${product.name}`, page: 'product', query: `?id=${encodeURIComponent(product.id)}` };
}

function directionLabel(item) {
  const generic = /^(trạm sạc|vinfast|trạm sạc vinfast|trạm sạc điện vinfast)$/i.test((item.name || '').trim());
  const shortPlace = generic && item.address
    ? item.address.split(',')[0].trim().slice(0, 34)
    : (item.name || 'Địa điểm').slice(0, 34);
  return `Chỉ đường: ${shortPlace}${item.distance_km != null ? ` (${item.distance_km} km)` : ''}`;
}

// ── Strictly Validated Read-Only Tool Implementations ───────────────────────

async function execGetVehicleInfo(args, collectedLinks) {
  const query = typeof args?.query === 'string' ? args.query.trim().slice(0, 120) : '';
  const includeColors = args?.include_colors !== false;
  const includeSpecs = args?.include_specs !== false;

  if (!query) {
    return { error: 'Thiếu tên mẫu xe cần tra cứu.' };
  }
  const product = resolveVehicle(query);
  if (!product) {
    return {
      found: false,
      message: `Không tìm thấy mẫu xe "${query}" trong danh mục 45 mẫu xe của VINf21.`,
      available_examples: products.slice(0, 10).map((p) => p.name),
    };
  }
  const data = getVehicleSummaryObject(product, includeColors, includeSpecs);
  collectedLinks.push(vehicleLink(product));
  return { found: true, vehicle: data };
}

async function execCompareVehicles(args, collectedLinks) {
  const qA = typeof args?.vehicle_a === 'string' ? args.vehicle_a.trim().slice(0, 100) : '';
  const qB = typeof args?.vehicle_b === 'string' ? args.vehicle_b.trim().slice(0, 100) : '';
  const pA = resolveVehicle(qA);
  const pB = resolveVehicle(qB);
  if (!pA || !pB) {
    return {
      found: false,
      message: `Không tìm thấy đủ 2 mẫu xe để so sánh (${!pA ? qA : ''} ${!pB ? qB : ''}).`,
    };
  }
  const a = getVehicleSummaryObject(pA, true, true);
  const b = getVehicleSummaryObject(pB, true, true);
  collectedLinks.push({
    label: `So sánh ${pA.name} & ${pB.name}`,
    page: 'compare',
    query: `?a=${encodeURIComponent(a.id)}&b=${encodeURIComponent(b.id)}`,
  });
  return { found: true, vehicle_a: a, vehicle_b: b };
}

async function execFindNearestLocations(args, collectedLinks) {
  const place = typeof args?.place === 'string' ? args.place.trim().slice(0, 140) : '';
  const province = typeof args?.province === 'string' ? args.province.trim().slice(0, 80) : '';
  const kind = ['charging', 'showroom', 'all'].includes(args?.kind) ? args.kind : 'all';
  const maxItems = Math.min(5, Math.max(1, Number.isFinite(Number(args?.limit)) ? Math.round(Number(args.limit)) : 3));

  const pool = LOCATIONS.filter((loc) => Number.isFinite(loc.lat) && Number.isFinite(loc.lng) && isLocationKindMatch(loc, kind));

  if (place) {
    const geo = await geocodePlace(place);
    if (geo) {
      const scored = pool
        .map((loc) => ({ loc, dist: haversineKm(geo.lat, geo.lng, loc.lat, loc.lng) }))
        .sort((a, b) => a.dist - b.dist);

      const top = scored.slice(0, maxItems).map(({ loc, dist }) => formatLocationRecord(loc, dist));
      for (const item of top.slice(0, 3)) {
        collectedLinks.push({
          label: directionLabel(item),
          href: item.directions_url,
          external: true,
          kind: 'directions',
        });
      }
      collectedLinks.push({ label: 'Mở bản đồ Trạm sạc & Showroom', page: 'locations' });
      return {
        status: 'ok',
        origin: { query: place, resolved: geo.label, lat: geo.lat, lng: geo.lng },
        distance_note: 'Khoảng cách đường chim bay (Haversine) tính từ dữ liệu bản đồ VINf21.',
        results: top,
      };
    }
  }

  // Fallback by province / text match if geocoding failed or only province provided
  const filterKey = normalizeText(province || place);
  if (filterKey) {
    const matched = pool.filter(
      (loc) =>
        normalizeText(loc.province).includes(filterKey) ||
        normalizeText(loc.ward).includes(filterKey) ||
        normalizeText(loc.address).includes(filterKey) ||
        normalizeText(loc.approximateAddress).includes(filterKey),
    );
    if (matched.length) {
      const top = matched.slice(0, maxItems).map((loc) => formatLocationRecord(loc, NaN));
      for (const item of top.slice(0, 3)) {
        collectedLinks.push({
          label: directionLabel(item),
          href: item.directions_url,
          external: true,
          kind: 'directions',
        });
      }
      collectedLinks.push({ label: 'Mở bản đồ Trạm sạc & Showroom', page: 'locations' });
      return {
        status: 'province_match',
        note: 'Không định vị được tọa độ điểm xuất phát cụ thể; trả về các điểm trong khu vực tương ứng (chưa tính được khoảng cách chính xác).',
        results: top,
      };
    }
  }

  collectedLinks.push({ label: 'Mở bản đồ Trạm sạc & Showroom', page: 'locations' });
  return {
    status: 'not_found',
    message: `Chưa tìm thấy dữ liệu ${kind === 'charging' ? 'trạm sạc' : kind === 'showroom' ? 'showroom' : 'địa điểm'} phù hợp với "${place || province}". Người dùng có thể tra cứu trực tiếp trên bản đồ VINf21.`,
  };
}

async function execCalculateCost(args, collectedLinks) {
  const query = typeof args?.vehicle === 'string' ? args.vehicle.trim().slice(0, 100) : '';
  const product = resolveVehicle(query);
  if (!product || !Number.isFinite(product.price)) {
    return {
      found: false,
      message: product
        ? `${product.name} hiện chưa có giá bán công bố để tính chi phí.`
        : `Không tìm thấy mẫu xe "${query}" để tính chi phí.`,
    };
  }

  const id = product.detailPath || product.id;
  const mode = ['on_road', 'loan', 'both'].includes(args?.mode) ? args.mode : 'both';
  const region = ['hanoi_hcm', 'province'].includes(args?.region) ? args.region : 'hanoi_hcm';
  const isScooter = product.group === 'scooter' || id === 'drgnfly';
  const isPetrol = product.group === 'historical';

  const result = {
    vehicle: product.name,
    listed_price: product.price,
    listed_price_display: money(product.price),
    disclaimer: 'Chi phí tham khảo (không phải báo giá chính thức của VinFast).',
  };

  if (mode === 'on_road' || mode === 'both') {
    const registrationRate = isPetrol ? (region === 'hanoi_hcm' ? 12 : 10) : 0; // EVs 0% registration fee in VN
    const plate = isScooter
      ? region === 'hanoi_hcm' ? 2000000 : 1000000
      : region === 'hanoi_hcm' ? 20000000 : 1000000;
    const inspection = isScooter ? 0 : 340000;
    const road = isScooter ? 0 : 1560000;
    const insurance = isScooter ? 66000 : 480700;
    const onRoad = onRoadCost({
      price: product.price,
      registrationRate,
      plate,
      inspection,
      road,
      insurance,
      other: 0,
    });
    result.on_road = {
      region: region === 'hanoi_hcm' ? 'Hà Nội / TP.HCM' : 'Tỉnh / Thành khác',
      registration_rate_percent: registrationRate,
      registration_fee: money(onRoad.registration),
      plate_fee: money(plate),
      inspection_and_road_and_insurance: money(inspection + road + insurance),
      estimated_total: money(onRoad.total),
    };
  }

  if (mode === 'loan' || mode === 'both') {
    const dpPct = Math.min(80, Math.max(10, Number(args?.down_payment_percent) || 20));
    const months = Math.min(96, Math.max(6, Math.round(Number(args?.loan_months) || 60)));
    const annualRate = Math.min(20, Math.max(0, Number(args?.annual_rate) || 8.5));
    const downPayment = Math.round((product.price * dpPct) / 100);
    const loan = loanSchedule({
      price: product.price,
      downPayment,
      annualRate,
      months,
      method: 'annuity',
    });
    result.loan = {
      down_payment_percent: dpPct,
      down_payment: money(downPayment),
      loan_amount: money(loan.principal),
      months,
      annual_rate_percent: annualRate,
      monthly_payment: money(Math.round(loan.schedule[0]?.payment || 0)),
      total_interest: money(Math.round(loan.totalInterest)),
    };
  }

  collectedLinks.push({
    label: mode === 'loan' ? `Tính trả góp ${product.name}` : `Tính chi phí ${product.name}`,
    page: mode === 'loan' ? 'installment' : 'on-road-cost',
  });
  return { found: true, calculation: result };
}

async function execRecommendVehicles(args, collectedLinks) {
  const { recommendForAdvisor, advisorKinds } = await loadAdvisor();
  const kind = ['car', 'scooter', 'commercial', 'bicycle', 'bus'].includes(args?.kind)
    ? args.kind
    : 'car';
  const maxBudget = Number.isFinite(Number(args?.max_budget_vnd)) && Number(args.max_budget_vnd) > 0
    ? Math.min(5e9, Number(args.max_budget_vnd))
    : null;
  const minBudget = Number.isFinite(Number(args?.min_budget_vnd)) && Number(args.min_budget_vnd) >= 0
    ? Math.min(maxBudget ?? 5e9, Number(args.min_budget_vnd))
    : 0;
  const dailyKm = Number.isFinite(Number(args?.daily_km)) && Number(args.daily_km) >= 0
    ? Math.min(1000, Number(args.daily_km))
    : kind === 'scooter' ? 25 : 50;

  const allowedNeeds = advisorKinds.find((row) => row[0] === kind)?.[4] || [];
  let needs = Array.isArray(args?.needs)
    ? args.needs.filter((n) => typeof n === 'string' && allowedNeeds.includes(n)).slice(0, 3)
    : [];
  if (!needs.length) {
    needs = [kind === 'commercial' ? 'taxi' : 'urban'].filter((n) => allowedNeeds.includes(n));
  }

  let recs = recommendForAdvisor({
    kind,
    min: minBudget,
    max: maxBudget,
    dailyKm,
    needs,
  });

  // If strict needs conflicted or yielded empty, relax to default need while keeping budget
  if (!recs.length && needs.length) {
    const fallbackNeed = allowedNeeds[0] ? [allowedNeeds[0]] : [];
    recs = recommendForAdvisor({
      kind,
      min: minBudget,
      max: maxBudget,
      dailyKm,
      needs: fallbackNeed,
    });
  }

  const items = recs.map((r) => {
    const prod = products.find((p) => (p.detailPath || p.id) === r.id || p.id === r.id);
    const name = prod?.name || r.variant?.name || r.id;
    const pageId = prod?.detailPath || r.id;
    if (prod) collectedLinks.push(vehicleLink(prod));
    else collectedLinks.push({ label: `Xem ${name}`, page: pageId });
    return {
      id: pageId,
      name,
      variant: r.variant?.name || null,
      price: Number.isFinite(r.price) ? money(r.price) : 'Chưa công bố',
      range: r.rangeLabel || prod?.range || null,
      score: Math.round(r.score),
      reasons: (r.reasons || []).map((pair) => pair.join(': ')),
      limitation: r.limitation || null,
    };
  });

  collectedLinks.push({ label: 'Mở Trợ lý chọn xe', page: 'catalog', hash: '#ev-advisor' });
  return {
    criteria: { kind, min_budget: minBudget ? money(minBudget) : null, max_budget: maxBudget ? money(maxBudget) : null, daily_km: dailyKm, needs },
    count: items.length,
    recommendations: items,
    note: items.length ? null : 'Không có mẫu xe nào trong dữ liệu VINf21 nằm đúng trong khoảng ngân sách/tiêu chí này.',
  };
}

async function execSearchPolicyAndServices(args, collectedLinks) {
  const q = normalizeText(args?.query || '');
  if (!q) return { results: [] };
  const tokens = q.split(' ').filter((w) => w.length >= 2);

  // Score corpus intents
  const scoredIntents = (corpus.intents || [])
    .filter((i) => !['greeting', 'thanks'].includes(i.id))
    .map((intent) => {
      const hay = normalizeText(
        `${intent.id} ${(intent.patterns || []).join(' ')} ${intent.answer || ''}`,
      );
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok.length >= 4 ? 3 : 1;
      }
      return { intent, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  // Score accessories if user asks about accessories/charger/parts
  const matchedAccessories = /phu kien|sac|tham|camera|tui|op|cop|bom|bat phu|accessory|charger/.test(q)
    ? accessories
        .filter((a) => {
          const hay = normalizeText(`${a.name} ${a.category} ${a.description}`);
          return tokens.some((t) => hay.includes(t));
        })
        .slice(0, 4)
        .map((a) => ({
          name: a.name,
          category: a.category,
          price: Number.isFinite(a.price) ? money(a.price) : 'Chưa công bố',
          description: a.description,
        }))
    : [];

  for (const { intent } of scoredIntents) {
    if (Array.isArray(intent.links)) {
      for (const l of intent.links.slice(0, 1)) collectedLinks.push(l);
    }
  }
  if (matchedAccessories.length) {
    collectedLinks.push({ label: 'Xem Phụ kiện', page: 'accessories' });
  }

  return {
    policies: scoredIntents.map(({ intent }) => ({
      topic: intent.id,
      content: intent.answer,
    })),
    accessories: matchedAccessories,
  };
}

const TOOL_DECLARATIONS = [
  {
    name: 'get_vehicle_info',
    description:
      'Tra cứu thông tin chi tiết một mẫu xe VinFast trên VINf21: giá bán, phiên bản, phân khúc, quãng đường, thông số kỹ thuật, và ĐẶC BIỆT là số lượng và danh sách tên màu ngoại thất chính xác.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: {
          type: 'STRING',
          description: 'Tên hoặc mã mẫu xe (vd: "VF 5", "vf3", "VF MPV 7", "Vero X", "VinBus", "Lux A").',
        },
        include_colors: {
          type: 'BOOLEAN',
          description: 'Có trả về số lượng và danh sách màu ngoại thất hay không (mặc định true).',
        },
        include_specs: {
          type: 'BOOLEAN',
          description: 'Có trả về thông số kỹ thuật hay không (mặc định true).',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'compare_vehicles',
    description: 'So sánh trực tiếp 2 mẫu xe VinFast về giá bán, quãng đường, động cơ, pin, số chỗ ngồi, màu sắc và thông số nổi bật.',
    parameters: {
      type: 'OBJECT',
      properties: {
        vehicle_a: { type: 'STRING', description: 'Tên mẫu xe thứ nhất (vd: "VF 6").' },
        vehicle_b: { type: 'STRING', description: 'Tên mẫu xe thứ hai (vd: "VF 7").' },
      },
      required: ['vehicle_a', 'vehicle_b'],
    },
  },
  {
    name: 'find_nearest_locations',
    description:
      'Tìm trạm sạc hoặc showroom/xưởng dịch vụ VinFast gần nhất bằng geocoding và khoảng cách Haversine. Trả về tên địa điểm, địa chỉ, khoảng cách đường chim bay (km) và link chỉ đường Google Maps.',
    parameters: {
      type: 'OBJECT',
      properties: {
        place: {
          type: 'STRING',
          description: 'Địa điểm xuất phát người dùng nêu (vd: "KTX khu A ĐHQG HCM", "Chợ Bến Thành", "Hồ Gươm").',
        },
        kind: {
          type: 'STRING',
          enum: ['charging', 'showroom', 'all'],
          description: 'Loại địa điểm cần tìm: charging (trạm sạc), showroom (showroom/dịch vụ), hoặc all.',
        },
        province: {
          type: 'STRING',
          description: 'Tỉnh/thành phố nếu người dùng chỉ nêu khu vực rộng (vd: "Hà Nội", "Hồ Chí Minh", "Đà Nẵng").',
        },
        limit: {
          type: 'INTEGER',
          description: 'Số lượng kết quả muốn lấy (1 đến 5; mặc định 3; dùng 1 nếu người dùng chỉ cần 1 điểm).',
        },
      },
      required: ['kind'],
    },
  },
  {
    name: 'calculate_cost',
    description: 'Tính dự toán chi phí lăn bánh và/hoặc trả góp tham khảo cho một mẫu xe bằng công thức chuẩn của website VINf21.',
    parameters: {
      type: 'OBJECT',
      properties: {
        vehicle: { type: 'STRING', description: 'Tên mẫu xe (vd: "VF 5", "VF 3", "VF 8").' },
        mode: {
          type: 'STRING',
          enum: ['on_road', 'loan', 'both'],
          description: 'on_road (chi phí lăn bánh), loan (trả góp), hoặc both.',
        },
        region: {
          type: 'STRING',
          enum: ['hanoi_hcm', 'province'],
          description: 'Khu vực đăng ký biển số: hanoi_hcm (Hà Nội/TP.HCM) hoặc province (tỉnh khác).',
        },
        down_payment_percent: { type: 'NUMBER', description: 'Phần trăm trả trước (mặc định 20).' },
        loan_months: { type: 'INTEGER', description: 'Số tháng vay trả góp (mặc định 60).' },
        annual_rate: { type: 'NUMBER', description: 'Lãi suất %/năm tham khảo (mặc định 8.5).' },
      },
      required: ['vehicle'],
    },
  },
  {
    name: 'recommend_vehicles',
    description: 'Gợi ý mẫu xe phù hợp theo ngân sách, loại xe, quãng đường di chuyển/ngày và nhu cầu sử dụng bằng hệ khuyến nghị chính thức của VINf21.',
    parameters: {
      type: 'OBJECT',
      properties: {
        kind: {
          type: 'STRING',
          enum: ['car', 'scooter', 'commercial', 'bicycle', 'bus'],
          description: 'Loại phương tiện (mặc định car nếu ngân sách >= 150 triệu, scooter nếu dưới 100 triệu).',
        },
        max_budget_vnd: {
          type: 'NUMBER',
          description: 'Ngân sách tối đa tính bằng VNĐ (vd: 500 triệu = 500000000, 30 triệu = 30000000).',
        },
        min_budget_vnd: { type: 'NUMBER', description: 'Ngân sách tối thiểu tính bằng VNĐ (mặc định 0).' },
        daily_km: { type: 'NUMBER', description: 'Quãng đường di chuyển trung bình mỗi ngày (km).' },
        needs: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Nhu cầu: urban, family, taxi, longrange, value, safety, comfort, performance, school, delivery, storage, cargo, passenger.',
        },
      },
      required: ['kind'],
    },
  },
  {
    name: 'search_policy_and_services',
    description: 'Tra cứu chính sách bảo hành, pin, sạc, cứu hộ 24/7, bảo dưỡng, lái thử, phụ kiện hoặc thông tin về đồ án VINf21.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: { type: 'STRING', description: 'Từ khóa chính sách/dịch vụ/phụ kiện cần tra cứu.' },
      },
      required: ['query'],
    },
  },
];

export const TOOL_EXECUTORS = {
  get_vehicle_info: execGetVehicleInfo,
  compare_vehicles: execCompareVehicles,
  find_nearest_locations: execFindNearestLocations,
  calculate_cost: execCalculateCost,
  recommend_vehicles: execRecommendVehicles,
  search_policy_and_services: execSearchPolicyAndServices,
};

function buildSystemInstruction(lang = 'vi') {
  const langMap = {
    vi: 'tiếng Việt',
    en: 'English',
    fr: 'français',
    de: 'Deutsch',
  };
  const uiLang = langMap[lang] || 'tiếng Việt';

  return `Bạn là Trợ lý AI thông minh của website VINf21 (Đồ án IE104 – Nhóm 21, UIT – ĐHQG-HCM, mô phỏng hệ sinh thái sản phẩm và dịch vụ VinFast phục vụ học tập, không phải website chính thức của VinFast).

QUY TẮC BẮT BUỘC:
1. LUÔN gọi công cụ (function calling) tương ứng để lấy dữ liệu thật trước khi trả lời về giá xe, màu sắc, thông số, so sánh, trạm sạc/showroom, chi phí lăn bánh/trả góp, khuyến nghị xe hoặc chính sách/phụ kiện. KHÔNG tự bịa số liệu hay địa chỉ.
2. Hiểu tốt tiếng Việt có dấu, không dấu, viết tắt (vd: "t", "ko", "bn", "ktx", "dhqg", "vf5"), sai chính tả nhẹ và hội thoại nhiều lượt. Nếu người dùng hỏi nối tiếp (vd: "T cần 1 trạm", "còn màu nào nữa?", "tính trả góp xe đó"), hãy dựa vào lịch sử hội thoại để hiểu ngữ cảnh và trả lời trực tiếp.
3. Trả lời NGẮN GỌN, RÕ RÀNG, ĐÚNG TRỌNG TÂM (dùng gạch đầu dòng ngắn gọn khi liệt kê). Không viết lan man. Không tự tạo link markdown [text](url) vì giao diện tự hiển thị nút bấm và nút chỉ đường từ kết quả công cụ.
4. Khi trả lời về trạm sạc/showroom, ghi rõ tên, địa chỉ, khoảng cách đường chim bay (km) và nhắc người dùng bấm nút "Chỉ đường" bên dưới. Nếu thiếu dữ liệu, thông báo trung thực.
5. Khi trả lời chi phí lăn bánh/trả góp, luôn ghi chú đây là chi phí tham khảo.
6. Trả lời bằng ngôn ngữ người dùng sử dụng (mặc định theo ngôn ngữ giao diện hiện tại: ${uiLang}).`;
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const contents = [];
  for (const item of rawHistory.slice(-MAX_HISTORY_TURNS)) {
    if (!item || typeof item.text !== 'string') continue;
    const text = item.text.trim().slice(0, 600);
    if (!text) continue;
    const role = item.role === 'user' ? 'user' : 'model';
    // Ensure strict alternating user/model turns for Gemini API
    if (contents.length && contents[contents.length - 1].role === role) {
      contents[contents.length - 1].parts[0].text += '\n' + text;
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }
  if (contents.length && contents[0].role === 'model') {
    contents.shift();
  }
  return contents;
}

function dedupeLinks(links) {
  const seen = new Set();
  const out = [];
  for (const l of links) {
    if (!l || !l.label) continue;
    const key = l.external ? `ext:${l.href}` : `int:${l.page}|${l.query || ''}|${l.hash || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(l);
  }
  return out.slice(0, 4);
}

function buildSuggestions(toolsUsed, lang = 'vi') {
  const s = {
    vi: {
      default: ['VF 5 có bao nhiêu màu?', '500 triệu nên mua xe gì?', 'Trạm sạc gần KTX khu A ĐHQG HCM'],
      location: ['Tôi chỉ cần 1 trạm gần nhất', 'Tìm showroom gần đó', 'Chính sách sạc pin'],
      vehicle: ['Tính chi phí lăn bánh', 'So sánh với mẫu khác', 'Chính sách bảo hành'],
      recommend: ['Tính trả góp mẫu đầu tiên', 'So sánh 2 mẫu gợi ý', 'Tìm showroom gần nhất'],
    },
    en: {
      default: ['How many colors does VF 5 have?', 'Best EV under 500M VND?', 'Charging stations near Ben Thanh Market'],
      location: ['Pick just 1 closest station', 'Find nearby showroom', 'Charging policy'],
      vehicle: ['Calculate on-road cost', 'Compare with another model', 'Warranty policy'],
      recommend: ['Loan estimate for top pick', 'Compare top 2 models', 'Find nearest showroom'],
    },
    fr: {
      default: ['Couleurs disponibles VF 5 ?', 'Quel véhicule sous 500M VND ?', 'Bornes près du marché Ben Thanh'],
      location: ['Choisir 1 seule borne', 'Showroom à proximité', 'Politique de recharge'],
      vehicle: ['Estimer le coût total', 'Comparer deux modèles', 'Garantie VinFast'],
      recommend: ['Simuler un financement', 'Comparer les 2 premiers', 'Trouver un showroom'],
    },
    de: {
      default: ['Wie viele Farben hat der VF 5?', 'Welches E-Auto unter 500 Mio. VND?', 'Ladestationen nahe Ben Thanh'],
      location: ['Nur 1 nächste Station', 'Showroom in der Nähe', 'Laderichtlinien'],
      vehicle: ['Gesamtkosten berechnen', 'Mit anderem Modell vergleichen', 'Garantiebedingungen'],
      recommend: ['Finanzierung berechnen', 'Top-2 vergleichen', 'Nächsten Showroom finden'],
    },
  };
  const pack = s[lang] || s.vi;
  if (toolsUsed.includes('find_nearest_locations')) return pack.location;
  if (toolsUsed.includes('recommend_vehicles')) return pack.recommend;
  if (toolsUsed.includes('get_vehicle_info') || toolsUsed.includes('compare_vehicles')) return pack.vehicle;
  return pack.default;
}

async function callGeminiOnce({ apiKey, model, systemText, contents, signal }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  let lastError = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(endpoint, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemText }] },
        contents,
        tools: [{ function_declarations: TOOL_DECLARATIONS }],
        tool_config: { function_calling_config: { mode: 'AUTO' } },
        generationConfig: {
          temperature: 0.35,
          topP: 0.85,
          maxOutputTokens: 768,
        },
      }),
    });

    if (response.ok) {
      const json = await response.json();
      json._activeModel = model;
      return json;
    }

    const errText = await response.text().catch(() => '');
    const error = new Error(`Gemini API HTTP ${response.status}`);
    error.status = response.status;
    error.detail = errText.slice(0, 300);
    lastError = error;

    // Retry once after brief backoff only on temporary 503 overload
    if (response.status === 503 && attempt === 0 && !signal?.aborted) {
      await new Promise((r) => setTimeout(r, 1200));
      continue;
    }
    throw error;
  }

  throw lastError || new Error('Gemini API unavailable');
}

export async function runAgentTurn({ apiKey, model, message, history, lang = 'vi' }) {
  const sanitizedHistory = sanitizeHistory(history);
  const cacheKey = sanitizedHistory.length === 0 ? `${lang}:${normalizeText(message)}` : null;
  if (cacheKey && replyCache.has(cacheKey)) {
    const cached = replyCache.get(cacheKey);
    if (Date.now() - cached.at < REPLY_CACHE_TTL_MS) {
      return { ...cached.data, cached: true };
    }
    replyCache.delete(cacheKey);
  }

  const systemText = buildSystemInstruction(lang);
  const contents = [...sanitizedHistory, { role: 'user', parts: [{ text: message }] }];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const toolsUsed = [];
  const collectedLinks = [];
  let usedModel = model;

  try {
    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const data = await callGeminiOnce({
        apiKey,
        model: usedModel,
        systemText,
        contents,
        signal: controller.signal,
      });
      if (data._activeModel) usedModel = data._activeModel;

      const candidateContent = data?.candidates?.[0]?.content;
      const parts = candidateContent?.parts || [];
      const functionCalls = parts.filter((p) => p?.functionCall?.name);

      if (functionCalls.length && round < MAX_TOOL_ROUNDS) {
        contents.push({ role: 'model', parts });
        const responseParts = [];
        for (const fcPart of functionCalls.slice(0, 4)) {
          const { name, args } = fcPart.functionCall;
          const executor = TOOL_EXECUTORS[name];
          let toolResult;
          if (!executor) {
            toolResult = { error: `Unknown tool: ${name}` };
          } else {
            toolsUsed.push(name);
            try {
              toolResult = await executor(args || {}, collectedLinks);
            } catch {
              toolResult = { error: 'Tool execution failed due to invalid parameters.' };
            }
          }
          responseParts.push({
            functionResponse: {
              name,
              response: { result: toolResult },
            },
          });
        }
        contents.push({ role: 'user', parts: responseParts });
        continue;
      }

      const reply = parts
        .filter((p) => !p?.thought && typeof p?.text === 'string')
        .map((p) => p.text)
        .join('')
        .trim();

      if (!reply) {
        throw new Error('Empty reply from Gemini API');
      }

      const out = {
        reply,
        provider: 'gemini',
        model: usedModel,
        toolsUsed: [...new Set(toolsUsed)],
        links: dedupeLinks(collectedLinks),
        suggestions: buildSuggestions(toolsUsed, lang),
      };

      if (cacheKey) {
        if (replyCache.size >= REPLY_CACHE_MAX) {
          const oldest = replyCache.keys().next().value;
          replyCache.delete(oldest);
        }
        replyCache.set(cacheKey, { at: Date.now(), data: out });
      }

      return out;
    }

    throw new Error('Max tool calling rounds exceeded');
  } finally {
    clearTimeout(timer);
  }
}

export function mountChatbotApi(app) {
  app.post('/api/chat', limit('chat', 20, 60000), async (req, res) => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Gemini API is not configured on the server.',
        code: 'gemini/unconfigured',
      });
    }

    const rawMessage = req.body?.message;
    if (typeof rawMessage !== 'string' || !rawMessage.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const message = rawMessage.trim().slice(0, MAX_MESSAGE_LEN);
    const history = req.body?.history;
    const rawLang = String(req.body?.lang || req.get('X-Site-Language') || 'vi')
      .slice(0, 2)
      .toLowerCase();
    const lang = ['vi', 'en', 'fr', 'de'].includes(rawLang) ? rawLang : 'vi';
    const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();

    try {
      const result = await runAgentTurn({
        apiKey,
        model,
        message,
        history,
        lang,
      });
      return res.json(result);
    } catch (error) {
      if (error?.status === 429) {
        return res.status(429).json({
          error: 'Gemini API rate limit reached. Falling back to local assistant.',
          code: 'gemini/rate_limited',
        });
      }
      if (error?.name === 'AbortError') {
        return res.status(504).json({
          error: 'Gemini API request timed out.',
          code: 'gemini/timeout',
        });
      }
      return res.status(502).json({
        error: 'Gemini service temporarily unavailable.',
        code: 'gemini/unavailable',
      });
    }
  });
}
