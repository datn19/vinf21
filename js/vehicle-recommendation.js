
import { products, normalize } from '../data/products.js';
import {
  getVehicleHighlights,
  NEED_OPTIONS,
  PRICE_RANGES,
  matchPriceRange,
} from '../data/vehicle-highlights.js';
import { favoriteIds } from './favorite-store.js';
import { recentVehicles } from './recent-vehicles.js';

const HISTORY_KEY = 'vinfast-search-history';
const HISTORY_LIMIT = 10;
const vehicleVectors = new WeakMap();

// Đọc lịch sử tìm kiếm
export function readSearchHistory() {
  try {
    const values = JSON.parse(
      localStorage.getItem(HISTORY_KEY) || '[]',
    );

    return Array.isArray(values)
      ? values.filter((v) => typeof v === 'string').slice(0, HISTORY_LIMIT)
      : [];
  } catch {
    return [];
  }
}

// Lưu lịch sử, không lưu trùng lặp
export function saveSearchHistory(value) {
  const query = value.trim().slice(0, 80);
  if (!query) return;

  const history = [
    query,
    ...readSearchHistory().filter(
      (item) => normalize(item) !== normalize(query),
    ),
  ].slice(0, HISTORY_LIMIT);

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {}
}

// Xóa một từ khóa
export function removeSearchHistory(value) {
  const history = readSearchHistory().filter(
    (item) => normalize(item) !== normalize(value),
  );

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {}
}

// Xóa toàn bộ lịch sử
export function clearSearchHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {}
}

// Xây dựng vector đặc trưng của xe
export function vehicleVector(product) {
  if (vehicleVectors.has(product)) return vehicleVectors.get(product);
  const features = new Map();
  const info = getVehicleHighlights(product);

  features.set(`group:${product.group}`, 2);

  if (product.segment) {
    features.set(`segment:${normalize(product.segment)}`, 1.5);

    if (/suv/i.test(product.segment)) {
      features.set('body:suv', 1.5);
    }
  }

  for (const need of info.needs) {
    features.set(`need:${need}`, 1.5);
  }

  if (product.seats > 0) {
    features.set(`seats:${product.seats}`, 1);
  }

  if (product.group !== 'historical') {
    for (const range of PRICE_RANGES) {
      if (matchPriceRange(product.price, range.id)) {
        features.set(`price:${range.id}`, 1);
      }
    }
  }

  vehicleVectors.set(product, features);
  return features;
}

// Độ tương đồng Cosine
export function cosineSimilarity(a, b, weights) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [key, value] of a) {
    const weight = weights ? (weights.get(key) ?? 0) : 1;
    dot += weight * value * (b.get(key) || 0);
    normA += weight * value * value;
  }

  for (const [key, value] of b) {
    normB += (weights ? (weights.get(key) ?? 0) : 1) * value * value;
  }

  return normA && normB
    ? dot / Math.sqrt(normA * normB)
    : 0;
}

// Xây dựng hồ sơ sở thích người dùng
function buildUserProfile() {
  const profile = new Map();
  const byId = new Map(products.map((p) => [p.id, p]));

  function addFeatures(vector, weight) {
    for (const [key, value] of vector) {
      profile.set(key, (profile.get(key) || 0) + value * weight);
    }
  }

  function addVehicle(id, weight) {
    const product = byId.get(id);
    if (product) {
      addFeatures(vehicleVector(product), weight);
    }
  }

  // Xe yêu thích có trọng số cao nhất
  for (const id of favoriteIds()) {
    addVehicle(id, 3);
  }

  // Xe xem gần đây
  recentVehicles.read().forEach((id, index) => {
    addVehicle(id, 2 / (1 + index * 0.15));
  });

  // Từ khóa đã tìm kiếm
  readSearchHistory().forEach((query, index) => {
    const key = normalize(query).replace(/\s+/g, '');
    if (!key) return;

    const matches = products.filter((p) => {
      const name = normalize(p.name).replace(/\s+/g, '');
      return name.includes(key);
    });

    const weight = 1.5 / (1 + index * 0.2);

    matches.forEach((p) => {
      addVehicle(p.id, weight / matches.length);
    });

    for (const need of NEED_OPTIONS) {
      const label = normalize(need.shortLabel).replace(/\s+/g, '');

      if (label && key.includes(label)) {
        const feature = `need:${need.id}`;
        profile.set(feature, (profile.get(feature) || 0) + weight);
      }
    }
  });

  return profile;
}

export function hasRecommendationProfile() {
  return buildUserProfile().size > 0;
}

// Gợi ý mẫu xe dựa trên Content-based Filtering
export function recommendVehicles(limit = 4) {
  const profile = buildUserProfile();
  const favorites = favoriteIds();
  const recent = new Set(recentVehicles.read());

  return products
    .filter((p) => p.group !== 'historical')
    .map((product) => ({
      product,
      score: cosineSimilarity(profile, vehicleVector(product)),
      rank: getVehicleHighlights(product).rank,
      seen: favorites.has(product.id) || recent.has(product.id),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(a.seen) - Number(b.seen) ||
        a.rank - b.rank,
    )
    .slice(0, limit)
    .map((item) => item.product);
}

// Gợi ý từ khóa khi đang nhập
export function autocompleteKeywords(query, limit = 5) {
  const key = normalize(query).replace(/\s+/g, '');
  if (!key) return [];

  const keywords = [
    ...products.map((p) => p.name),
    ...NEED_OPTIONS.map((n) => n.shortLabel),
    ...new Set(products.map((p) => p.segment).filter(Boolean)),
  ];

  return [...new Set(keywords)]
    .map((value) => ({
      value,
      key: normalize(value).replace(/\s+/g, ''),
    }))
    .filter((item) => item.key.includes(key))
    .sort(
      (a, b) =>
        Number(b.key.startsWith(key)) -
          Number(a.key.startsWith(key)) ||
        a.value.length - b.value.length,
    )
    .slice(0, limit)
    .map((item) => item.value);
}
