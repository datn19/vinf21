import { chatbotModel } from '../data/chatbot-model.js';
import { products, money } from '../data/products.js';
import { exteriorColors } from '../data/exterior-colors.js';
import { vehicleSpecifications } from '../data/vehicle-specifications.js';
import { accessories } from '../data/accessories.js';
import {
  getVehicleHighlights,
  needLabelById,
} from '../data/vehicle-highlights.js';

const STOPWORDS = new Set([
  'la',
  'va',
  'cua',
  'co',
  'cho',
  'voi',
  'trong',
  'duoc',
  'nhung',
  'cac',
  'mot',
  'nhu',
  'the',
  'nao',
  'khong',
  'toi',
  'minh',
  'ban',
  'em',
  'anh',
  'chi',
  'gi',
  'a',
  'oi',
  'nhe',
  'nha',
  'vay',
  'thi',
  'den',
  'tu',
  've',
  'tai',
  'de',
  'khi',
  'ma',
  'hay',
  'hoac',
  'bi',
  'se',
  'da',
  'dang',
  'is',
  'are',
  'the',
  'a',
  'an',
  'to',
  'of',
  'for',
  'in',
  'on',
  'with',
  'and',
  'or',
  'how',
  'what',
  'can',
  'do',
  'you',
  'me',
  'my',
]);

const productById = new Map(products.map((p) => [p.id, p]));
const specById = new Map(vehicleSpecifications.map((s) => [s.id, s]));

// Sort aliases longest-first so "evo grand premia" matches before "evo grand" or "evo"
const sortedAliases = chatbotModel.vehicleIndex
  .flatMap((v) => v.aliases.map((alias) => ({ alias, id: v.id })))
  .sort((a, b) => b.alias.length - a.alias.length);

function normalizeBase(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s.]/g, ' ')
    .replace(/\b(vf)\s*(\d+|wild|mpv\s*7)\b/g, (_, prefix, rest) =>
      `${prefix}${rest.replace(/\s+/g, '')}`,
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeWithSynonyms(text) {
  let clean = normalizeBase(text);
  for (const [from, to] of Object.entries(chatbotModel.synonyms || {})) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`\\b${escaped}\\b`, 'g'), to);
  }
  return clean.replace(/\s+/g, ' ').trim();
}

function tokenize(text) {
  const clean = normalizeWithSynonyms(text);
  if (!clean) return [];
  const rawWords = clean.split(' ').filter(Boolean);
  const words = rawWords.filter((w) => w.length > 1 && !STOPWORDS.has(w));
  const base = words.length ? words : rawWords;
  const tokens = [...base];
  for (let i = 0; i < base.length - 1; i++) {
    tokens.push(`${base[i]}_${base[i + 1]}`);
  }
  return tokens;
}

function buildQueryVector(tokens) {
  const idf = chatbotModel.idf;
  const counts = new Map();
  for (const token of tokens) {
    if (idf[token] == null) continue;
    counts.set(token, (counts.get(token) || 0) + 1);
  }
  const vec = {};
  let normSq = 0;
  for (const [token, count] of counts) {
    const weight = (1 + Math.log(count)) * idf[token];
    vec[token] = weight;
    normSq += weight * weight;
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (const token of Object.keys(vec)) vec[token] /= norm;
  }
  return vec;
}

function cosine(a, b) {
  let sum = 0;
  for (const [k, v] of Object.entries(a)) {
    if (b[k]) sum += v * b[k];
  }
  return sum;
}

function vehicleDetailLink(product) {
  return product.detailPath
    ? { label: `Xem chi tiết ${product.name}`, page: product.detailPath }
    : {
        label: `Xem chi tiết ${product.name}`,
        page: 'product',
        query: `?id=${encodeURIComponent(product.id)}`,
      };
}

function extractVehicles(cleanText) {
  const found = [];
  const seen = new Set();
  let remaining = ` ${cleanText} `;

  for (const { alias, id } of sortedAliases) {
    if (seen.has(id)) continue;
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(?<=\\s)${escaped}(?=\\s)`, 'i');
    if (pattern.test(remaining)) {
      const product = productById.get(id);
      if (product) {
        found.push(product);
        seen.add(id);
        remaining = remaining.replace(pattern, ' ');
      }
    }
  }
  return found;
}

function parseRangeKm(rangeText) {
  if (!rangeText) return 0;
  const matches = [...String(rangeText).matchAll(/(\d+(?:[.,]\d+)?)\s*km/gi)];
  if (!matches.length) return 0;
  return Math.max(
    ...matches.map((m) => Number(m[1].replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'))),
  );
}

function formatPrice(product) {
  if (Number.isFinite(product.price)) return money(product.price);
  return 'Chưa công bố / Liên hệ';
}

function extractSpecRows(product, groupPattern) {
  const spec = specById.get(product.detailPath || product.id);
  if (!spec?.groups?.length) return [];
  const rows = [];
  for (const group of spec.groups) {
    if (!groupPattern || groupPattern.test(group.title)) {
      for (const row of group.rows || []) {
        if (Array.isArray(row) && row.length >= 2 && row[1]) {
          rows.push([row[0], row[1]]);
        }
      }
    }
  }
  return rows;
}

function buildComparisonReply(v1, v2) {
  const lines = [
    `**${v1.name} vs ${v2.name}:**`,
    `• **Giá:** ${v1.name} ${formatPrice(v1)} | ${v2.name} ${formatPrice(v2)}`,
    `• **Quãng đường:** ${v1.range || '—'} | ${v2.range || '—'}`,
  ];
  if (v1.seats || v2.seats) {
    lines.push(
      `• **Số chỗ:** ${v1.seats || '—'} chỗ | ${v2.seats || '—'} chỗ`,
    );
  }

  return {
    intent: 'vehicle_compare',
    confidence: 1,
    answer: lines.join('\n'),
    links: [
      {
        label: `So sánh chi tiết ${v1.name} & ${v2.name}`,
        page: 'compare',
        query: `?models=${encodeURIComponent(v1.id)},${encodeURIComponent(v2.id)}`,
      },
    ],
    suggestions: [
      `Tính chi phí lăn bánh`,
      `Đăng ký lái thử`,
      `Trang khuyến nghị`,
    ],
  };
}

function buildSingleVehicleReply(product, cleanText) {
  const spec = specById.get(product.detailPath || product.id);
  const highlights = getVehicleHighlights(product);
  const needsText = highlights.needs
    .slice(0, 3)
    .map((id) => needLabelById(id))
    .join(', ');

  const asksBattery = /\b(pin|sac|dung luong|kwh|thoi gian sac)\b/.test(cleanText);
  const asksPerf = /\b(cong suat|toc do|dong co|van hanh|ma luc|momen|tang toc)\b/.test(cleanText);
  const asksDim = /\b(kich thuoc|dai|rong|cao|cop|khoang sang gam|chieu dai)\b/.test(cleanText);
  const asksColor = /\b(mau|color|colour|farbe|couleur|son|ngoai that)\b/.test(cleanText);
  const asksEquip = /\b(an toan|tui khi|adas|trang bi|noi that|man hinh|phanh)\b/.test(cleanText);

  if (asksColor) {
    const colorEntry = exteriorColors[product.detailPath || product.id] || exteriorColors[product.id];
    const links = [vehicleDetailLink(product)];
    if (colorEntry?.colors?.length) {
      const names = colorEntry.colors.map((c) => `• ${c.name}`).join('\n');
      return {
        intent: 'vehicle_colors',
        confidence: 1,
        answer: `**${product.name}** hiện có **${colorEntry.colors.length} màu ngoại thất** trên VINf21:\n${names}`,
        links,
        suggestions: [`Giá xe ${product.name}`, 'Tính chi phí lăn bánh', 'So sánh xe'],
      };
    }
    return {
      intent: 'vehicle_colors',
      confidence: 0.9,
      answer: `Hiện VINf21 chưa có bảng màu ngoại thất xác minh đầy đủ cho **${product.name}**. Bạn có thể xem chi tiết trang mẫu xe bên dưới.`,
      links,
      suggestions: [`Giá xe ${product.name}`, 'Xem danh mục xe'],
    };
  }

  const lines = [`**${product.name}** (${product.segment || 'VinFast'})`];
  const summaryParts = [formatPrice(product)];
  if (product.range) summaryParts.push(product.range);
  if (product.seats) summaryParts.push(`${product.seats} chỗ`);
  lines.push(`• ${summaryParts.join(' · ')}`);
  if (needsText) lines.push(`• **Phù hợp:** ${needsText}`);

  let focusPattern = null;
  if (asksBattery) focusPattern = /pin|sạc/i;
  else if (asksPerf) focusPattern = /vận hành|động cơ|hiệu năng/i;
  else if (asksDim) focusPattern = /kích thước/i;
  else if (asksEquip) focusPattern = /trang bị|an toàn|tiện nghi/i;

  if (focusPattern) {
    const rows = extractSpecRows(product, focusPattern).slice(0, 2);
    for (const [label, value] of rows) {
      lines.push(`• **${label}:** ${value}`);
    }
  }

  const links = [vehicleDetailLink(product)];
  if (product.group !== 'historical') {
    links.push({ label: 'Tính lăn bánh', page: 'on-road-cost' });
  }

  const suggestions =
    product.group === 'scooter'
      ? ['Chính sách pin xe máy điện', 'So sánh xe', 'Xe máy điện dưới 30 triệu']
      : [
          `So sánh ${product.name} và ${product.id === 'vf6' ? 'VF 7' : 'VF 6'}`,
          'Tính chi phí lăn bánh',
          'Dự toán trả góp',
        ];

  return {
    intent: 'vehicle_detail',
    confidence: 1,
    answer: lines.join('\n'),
    links,
    suggestions,
  };
}

function tryBudgetOrFilterQuery(cleanText) {
  const wantsScooter = /\b(xe may|tay ga|scooter)\b/.test(cleanText);
  const wantsCar = /\b(o to|oto|suv|xe hoi|xe dien|minicar|ban tai|mpv|gia dinh)\b/.test(cleanText) && !wantsScooter;
  const wantsCheapest = /\b(re nhat|gia thap nhat|it tien nhat|gia mem)\b/.test(cleanText);
  const wantsLongestRange = /\b(xa nhat|di xa|quang duong xa|pin trau)\b/.test(cleanText);

  const seatMatch = cleanText.match(/\b([4567])\s*cho\b/);
  const underMatch = cleanText.match(/\b(?:duoi|tam|khoang|toi da|khong qua)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|ty|ti)\b/);
  const overMatch = cleanText.match(/\b(?:tren|tu)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|ty|ti)\b/);

  const parseVnd = (numStr, unit) => {
    const val = Number(numStr.replace(',', '.'));
    if (!Number.isFinite(val)) return null;
    return unit.startsWith('t') && unit.length === 2 && (unit === 'ty' || unit === 'ti')
      ? val * 1e9
      : val * 1e6;
  };

  const maxPrice = underMatch ? parseVnd(underMatch[1], underMatch[2]) : null;
  const minPrice = overMatch ? parseVnd(overMatch[1], overMatch[2]) : null;
  const wantedSeats = seatMatch ? Number(seatMatch[1]) : null;

  if (!wantsCheapest && !wantsLongestRange && !maxPrice && !minPrice && !wantedSeats) {
    return null;
  }

  let pool = products.filter((p) => p.group !== 'historical');
  if (wantsScooter) {
    pool = pool.filter((p) => p.group === 'scooter');
  } else if (wantsCar || wantedSeats || (maxPrice && maxPrice >= 150e6)) {
    pool = pool.filter((p) => p.group !== 'scooter');
  }

  if (wantedSeats) {
    pool = pool.filter((p) => p.seats === wantedSeats);
  }
  if (maxPrice != null) {
    pool = pool.filter((p) => Number.isFinite(p.price) && p.price <= maxPrice);
  }
  if (minPrice != null) {
    pool = pool.filter((p) => Number.isFinite(p.price) && p.price >= minPrice);
  }

  if (!pool.length) {
    return {
      intent: 'filter_empty',
      confidence: 0.9,
      answer:
        'Hiện chưa có mẫu xe nào khớp đúng khoảng tiêu chí bạn vừa nêu. Bạn có thể mở **Trang khuyến nghị (Trợ lý chọn xe)** để điều chỉnh linh hoạt ngân sách, quãng đường và nhu cầu nhé!',
      links: [
        { label: 'Mở trang khuyến nghị chọn xe', page: 'catalog', hash: '#ev-advisor' },
        { label: 'Xem tất cả dòng xe', page: 'catalog' },
      ],
      suggestions: [
        'Ô tô điện dưới 500 triệu',
        'Xe máy điện dưới 30 triệu',
        'Ô tô điện giá rẻ nhất',
      ],
    };
  }

  let title = 'Các mẫu xe phù hợp trong danh mục VINf21:';
  if (wantsLongestRange) {
    pool = [...pool].sort((a, b) => parseRangeKm(b.range) - parseRangeKm(a.range));
    title = wantsScooter
      ? 'Top xe máy điện có quãng đường công bố xa nhất:'
      : 'Top ô tô điện có quãng đường công bố xa nhất:';
  } else if (wantsCheapest) {
    pool = [...pool]
      .filter((p) => Number.isFinite(p.price))
      .sort((a, b) => a.price - b.price);
    title = wantsScooter
      ? 'Top xe máy điện giá tốt nhất:'
      : 'Top ô tô điện giá tốt nhất:';
  } else {
    pool = [...pool].sort(
      (a, b) => (Number.isFinite(a.price) ? a.price : 1e12) - (Number.isFinite(b.price) ? b.price : 1e12),
    );
  }

  const top = pool.slice(0, 3);
  const lines = [`**${title}**`];
  for (const p of top) {
    const parts = [formatPrice(p)];
    if (p.range) parts.push(p.range);
    lines.push(`• **${p.name}** – ${parts.join(' · ')}`);
  }

  return {
    intent: 'vehicle_filter',
    confidence: 0.95,
    answer: lines.join('\n'),
    links: [
      { label: 'Mở trang khuyến nghị', page: 'catalog', hash: '#ev-advisor' },
      vehicleDetailLink(top[0]),
    ],
    suggestions: [
      top.length >= 2 ? `So sánh ${top[0].name} và ${top[1].name}` : 'So sánh xe',
      'Tính lăn bánh',
      'Đăng ký lái thử',
    ],
  };
}

function tryAccessoryQuery(cleanText) {
  const checks = [
    { id: 'EEP69072176AB', re: /\b(sac tai nha|sac 3 kw|sac 3kw|bo sac)\b/ },
    { id: 'EEP71061000', re: /\b(tam che pin|bao ve pin|op pin)\b/ },
    { id: 'ACS40000094', re: /\b(o gap|o cao cap|du che mua)\b/ },
    { id: 'ACS10000246', re: /\b(robot|xep hinh)\b/ },
  ];
  for (const { id, re } of checks) {
    if (re.test(cleanText)) {
      const item = accessories.find((a) => a.id === id);
      if (!item) continue;
      const lines = [
        `**${item.name}** (${item.category})`,
        `• **Giá tham khảo:** ${Number.isFinite(item.price) ? money(item.price) : 'Chưa công bố'}`,
        `• **Mô tả:** ${item.description}`,
      ];
      for (const [k, v] of (item.specs || []).slice(0, 3)) {
        lines.push(`• ${k}: ${v}`);
      }
      return {
        intent: 'accessory_detail',
        confidence: 0.98,
        answer: lines.join('\n'),
        links: [
          {
            label: `Xem chi tiết ${item.name}`,
            page: 'accessory',
            query: `?id=${encodeURIComponent(item.id)}`,
          },
          { label: 'Xem tất cả phụ kiện', page: 'accessories' },
        ],
        suggestions: ['Chính sách pin và trạm sạc', 'Xem tất cả phụ kiện', 'Trang khuyến nghị chọn xe'],
      };
    }
  }
  return null;
}

function classifyIntent(rawQuery) {
  const tokens = tokenize(rawQuery);
  if (!tokens.length) return { intent: null, confidence: 0 };
  const queryVec = buildQueryVector(tokens);
  if (!Object.keys(queryVec).length) return { intent: null, confidence: 0 };

  let bestIntent = null;
  let bestScore = 0;

  for (const intent of chatbotModel.intents) {
    let maxUtt = 0;
    for (const uttVec of intent.utteranceVectors) {
      const sim = cosine(queryVec, uttVec);
      if (sim > maxUtt) maxUtt = sim;
    }
    const centroidSim = cosine(queryVec, intent.centroid);
    const score = 0.65 * maxUtt + 0.35 * centroidSim;
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  return { intent: bestIntent, confidence: Number(bestScore.toFixed(3)) };
}

export function answerQuestion(rawQuery) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    return {
      intent: 'empty',
      confidence: 0,
      answer: 'Bạn hãy nhập câu hỏi về dòng xe, giá bán, pin/trạm sạc, bảo hành hoặc công cụ tính chi phí trên VINf21 nhé!',
      links: [{ label: 'Mở trang khuyến nghị chọn xe', page: 'catalog', hash: '#ev-advisor' }],
      suggestions: ['Giá xe VF 3 và VF 5', 'Chính sách pin và trạm sạc', 'Tính chi phí lăn bánh'],
    };
  }

  const cleanBase = normalizeBase(query);

  // 1. Specific accessory lookup
  const accessoryReply = tryAccessoryQuery(cleanBase);
  if (accessoryReply) return accessoryReply;

  // 2. Vehicle entity extraction (compare or detail)
  const mentionedVehicles = extractVehicles(cleanBase);
  if (mentionedVehicles.length >= 2) {
    return buildComparisonReply(mentionedVehicles[0], mentionedVehicles[1]);
  }
  if (mentionedVehicles.length === 1) {
    return buildSingleVehicleReply(mentionedVehicles[0], cleanBase);
  }

  // 3. Budget / seats / superlative filtering
  const filterReply = tryBudgetOrFilterQuery(cleanBase);
  if (filterReply) return filterReply;

  // 4. Trained TF-IDF intent classifier
  const { intent, confidence } = classifyIntent(query);
  if (intent && confidence >= 0.18) {
    return {
      intent: intent.id,
      confidence,
      answer: intent.answer,
      links: intent.links || [],
      suggestions: intent.suggestions || [],
    };
  }

  // 5. Fallback when confidence is low
  return {
    intent: 'fallback',
    confidence,
    answer:
      'Xin lỗi, tôi chưa hiểu rõ câu hỏi này. Bạn có thể hỏi cụ thể hơn về **một mẫu xe** (VD: "Giá VF 6", "So sánh VF 3 và VF 5"), **ngân sách** (VD: "Ô tô dưới 500 triệu"), hoặc **dịch vụ** (pin & trạm sạc, bảo hành, trả góp, lái thử, cứu hộ).',
    links: [
      { label: 'Mở trang khuyến nghị chọn xe', page: 'catalog', hash: '#ev-advisor' },
      { label: 'Xem danh mục xe', page: 'catalog' },
    ],
    suggestions: [
      'Giá xe VF 3',
      'So sánh VF 6 và VF 7',
      'Chính sách pin và trạm sạc',
      'Đăng ký lái thử',
    ],
  };
}

export const chatbotMeta = chatbotModel.meta;
