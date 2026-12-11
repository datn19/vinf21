import { products, money, normalize } from '../data/products.js';
import {
  NEED_OPTIONS,
  PRICE_RANGES,
  getVehicleHighlights,
  needLabelById,
} from '../data/vehicle-highlights.js';
import { catalogThumbnails } from '../data/catalog-thumbnails.js';
import {
  vehicleSpecifications,
  getSpecificationFields,
} from '../data/vehicle-specifications.js';
import { prefix, pageURL } from './navigation.js';
import { favoriteIds } from './favorite-store.js';
import { recentVehicles } from './recent-vehicles.js';
import { maxComparisonVehicles } from './tool-vehicle-picker.js';

const COMPARE_KEY = 'vinfast-compare-tray';
const specModelIds = new Set(vehicleSpecifications.map((m) => m.id));

function readCompareTray() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(COMPARE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw)]
      .filter((id) =>
        products.some((p) => p.id === id && specModelIds.has(p.detailPath || p.id)),
      )
      .slice(0, maxComparisonVehicles);
  } catch {
    return [];
  }
}

function writeCompareTray(ids) {
  try {
    sessionStorage.setItem(COMPARE_KEY, JSON.stringify(ids.slice(0, maxComparisonVehicles)));
  } catch {}
}

function extractMaxRangeKm(product) {
  const spec = vehicleSpecifications.find(
    (m) => m.id === (product.detailPath || product.id),
  );
  if (!spec) return 0;
  let best = 0;
  spec.variants.forEach((_, idx) => {
    for (const field of getSpecificationFields(spec, idx)) {
      if (/quãng đường|phạm vi|nedc|wltp/i.test(field.label)) {
        const match = String(field.value).match(/(\d+(?:[.,]\d+)?)\s*km/i);
        if (match) {
          const val = parseFloat(match[1].replace(',', '.'));
          if (val > best) best = val;
        }
      }
    }
  });
  return best;
}

export function card(p) {
  return productCard(p, favoriteIds(), new Set(readCompareTray()));
}

function productCard(p, favorites, compareSet = new Set()) {
  const favorite = favorites.has(p.id);
  const canCompare = specModelIds.has(p.detailPath || p.id);
  const inCompare = compareSet.has(p.id);
  const detailHref = p.detailPath
    ? pageURL(p.detailPath)
    : pageURL('product', '?id=' + p.id);
  const thumbnail = catalogThumbnails[p.image];
  const image = p.image
    ? `<img src="${prefix}assets/${p.image}" alt="${p.name}" loading="lazy" decoding="async"${
        thumbnail
          ? ` srcset="${prefix}assets/${thumbnail[0]} 1x, ${prefix}assets/${p.image} 2x" width="${thumbnail[1]}" height="${thumbnail[2]}"`
          : ''
      } />`
    : '';

  const highlights = getVehicleHighlights(p);
  const badgeMarkup = highlights.badge
    ? `<span class="product-badge is-${highlights.badge.tone}" data-i18n-compact>${highlights.badge.label}</span>`
    : '';
  const needTagsMarkup = highlights.needs.length
    ? `<div class="product-tags" aria-label="Phù hợp với">${highlights.needs
        .slice(0, 3)
        .map(
          (id) =>
            `<span class="product-tag" data-i18n-compact>${needLabelById(id)}</span>`,
        )
        .join('')}</div>`
    : '';

  return /* HTML */ `<article class="product-card">
    ${image}
    <div class="product-card-meta">
      <p class="eyebrow">${p.segment}</p>
      ${badgeMarkup}
    </div>
    <h3>${p.name}</h3>
    ${needTagsMarkup}
    <div class="product-price-row">
      <p>
        ${
          p.group === 'historical'
            ? 'Hồ sơ lịch sử · Đã dừng kinh doanh xe mới'
            : Number.isFinite(p.price)
              ? 'Giá snapshot: ' + money(p.price)
              : 'Xem cấu hình tại trang chi tiết'
        }
      </p>
      <button
        class="favorite-button ${favorite ? 'is-favorite' : ''}"
        type="button"
        data-favorite="${p.id}"
        aria-pressed="${favorite}"
        aria-label="${favorite ? 'Bỏ khỏi' : 'Thêm vào'} danh sách yêu thích"
        title="${favorite ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'}"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"
          />
        </svg>
      </button>
    </div>
    <div class="product-card-actions">
      ${
        p.detail || p.detailPath
          ? /* HTML */ `<a class="text-link" href="${detailHref}">Khám phá ${p.name} →</a>`
          : '<p class="muted">Đã có dữ liệu danh mục; chưa tái tạo trang chi tiết.</p>'
      }
      ${
        canCompare
          ? `<button type="button" class="compare-chip-btn ${inCompare ? 'is-added' : ''}" data-compare-toggle="${p.id}" aria-pressed="${inCompare}">${inCompare ? '✓ Đã chọn so sánh' : '+ So sánh'}</button>`
          : ''
      }
    </div>
  </article>`;
}

function scoreVehicle(product, { kind, budgetM, need, dailyKm }) {
  if (product.group === 'historical') return null;
  const isScooter = product.group === 'scooter';
  if (kind === 'car' && isScooter) return null;
  if (kind === 'scooter' && !isScooter) return null;

  const price =
    Number.isFinite(product.price) && product.price > 0 ? product.price : null;
  const budgetVnd = budgetM > 0 ? budgetM * 1_000_000 : Infinity;
  if (price && price > budgetVnd * 1.12) return null;

  let score = 55;
  const reasons = [];
  const rangeKm = extractMaxRangeKm(product);
  const seg = normalize(product.segment || '');

  if (price) {
    if (price <= budgetVnd) {
      score += 18;
      reasons.push('Phù hợp ngân sách');
    } else {
      score += 4;
      reasons.push('Nhỉnh nhẹ ngân sách');
    }
  }

  if (need === 'city') {
    if (isScooter || /mini|a-suv|b-suv|ô tô cỡ nhỏ/i.test(product.segment)) {
      score += 16;
      reasons.push('Gọn nhẹ đi phố');
    }
  } else if (need === 'family') {
    if (
      product.group === 'personal' &&
      /b-suv|c-suv|d-suv|e-suv|mpv/i.test(product.segment)
    ) {
      score += 18;
      reasons.push('Rộng rãi cho gia đình');
    }
  } else if (need === 'service') {
    if (product.group === 'service' || seg.includes('dich vu')) {
      score += 22;
      reasons.push('Tối ưu chạy dịch vụ');
    }
  } else if (need === 'longrange') {
    if (rangeKm >= 380) {
      score += 20;
      reasons.push(`Tầm hoạt động đến ${rangeKm} km`);
    } else if (rangeKm >= 180) {
      score += 10;
      reasons.push(`Đi được ~${rangeKm} km/lần sạc`);
    }
  }

  if (rangeKm > 0) {
    const daysPerCharge = rangeKm / Math.max(10, dailyKm);
    if (daysPerCharge >= 5) {
      score += 10;
      if (!reasons.some((r) => r.includes('km'))) {
        reasons.push(`~${Math.min(14, Math.floor(daysPerCharge))} ngày mới cần sạc`);
      }
    } else if (daysPerCharge >= 2) {
      score += 5;
    } else {
      score -= 10;
    }
  }

  return {
    product,
    score: Math.min(99, Math.max(45, Math.round(score))),
    rangeKm,
    reasons: reasons.slice(0, 3),
  };
}

export function renderCatalog(main) {
  const params = new URLSearchParams(location.search);
  const seatOptions = [
    ...new Set(products.map((p) => p.seats).filter(Boolean)),
  ].sort((a, b) => a - b);

  main.innerHTML = /* HTML */ `<section class="container">
      <p class="eyebrow">Khám phá sản phẩm</p>
      <h1>Các dòng xe VinFast</h1>
      <p class="muted">
        Bộ lọc, tìm kiếm và trợ lý gợi ý chọn xe là chức năng nâng cao cho đồ án.
        Danh mục hiện có ${products.length} mẫu trong dự án, gồm cả hồ sơ xe xăng
        lịch sử. Giá snapshot không phải báo giá hiện tại.
        <a class="text-link" href="${pageURL('data-status')}"
          >Xem trạng thái dữ liệu thông số</a
        >.
      </p>

      <details class="ev-advisor" id="ev-advisor">
        <summary class="ev-advisor-summary">
          <div>
            <span class="ev-advisor-pill">Mới</span>
            <strong>Trợ lý gợi ý chọn xe trong 30 giây</strong>
            <small>Chọn ngân sách &amp; nhu cầu để nhận Top 3 mẫu xe phù hợp nhất</small>
          </div>
          <span class="ev-advisor-toggle" aria-hidden="true">Mở rộng ⌄</span>
        </summary>
        <div class="ev-advisor-body">
          <div class="ev-advisor-grid" data-advisor-controls>
            <label
              >Loại phương tiện
              <select data-adv-kind>
                <option value="car">Ô tô điện</option>
                <option value="scooter">Xe máy / Xe đạp điện</option>
                <option value="all">Cả ô tô và xe máy điện</option>
              </select>
            </label>
            <label
              >Ngân sách tối đa
              <select data-adv-budget>
                <option value="0">Không giới hạn</option>
                <option value="30">Dưới 30 triệu</option>
                <option value="50">Dưới 50 triệu</option>
                <option value="400">Dưới 400 triệu</option>
                <option value="650" selected>Dưới 650 triệu</option>
                <option value="1000">Dưới 1 tỷ</option>
                <option value="1800">Dưới 1,8 tỷ</option>
              </select>
            </label>
            <label
              >Nhu cầu chính
              <select data-adv-need>
                <option value="city">Di chuyển đô thị gọn nhẹ</option>
                <option value="family" selected>Xe gia đình rộng rãi</option>
                <option value="service">Kinh doanh dịch vụ</option>
                <option value="longrange">Đi xa / tầm hoạt động lớn</option>
              </select>
            </label>
            <label
              >Quãng đường mỗi ngày (km)
              <input
                type="number"
                data-adv-km
                min="5"
                max="400"
                step="5"
                value="40"
              />
            </label>
          </div>
          <div class="ev-advisor-actions">
            <button type="button" class="button" data-adv-run>
              Gợi ý Top 3 xe phù hợp
            </button>
            <button type="button" class="button secondary" data-adv-compare hidden>
              So sánh Top gợi ý →
            </button>
          </div>
          <div class="ev-advisor-results" data-adv-results role="status"></div>
        </div>
      </details>

      <form class="filters" role="search">
        <label
          >Tìm mẫu xe<input
            id="search"
            type="search"
            maxlength="80"
            placeholder="Ví dụ: VF 6, Kinet"
            autocomplete="off" /></label
        ><label
          >Nhóm xe<select id="group">
            <option value="">Tất cả</option>
            <option value="car">Tất cả ô tô</option>
            <option value="personal">Xe cá nhân</option>
            <option value="service">Xe dịch vụ</option>
            <option value="scooter">Xe máy điện</option>
            <option value="historical">Xe xăng lịch sử</option>
          </select></label
        ><label
          >Phân khúc<select id="segment">
            <option value="">Tất cả</option>
            ${[...new Set(products.map((p) => p.segment))]
              .map((s) => /* HTML */ `<option>${s}</option>`)
              .join('')}
          </select></label
        ><label
          >Số chỗ<select id="seats">
            <option value="">Tất cả</option>
            ${seatOptions
              .map((n) => /* HTML */ `<option value="${n}">${n} chỗ</option>`)
              .join('')}
          </select></label
        ><label
          >Nhu cầu<select id="need">
            <option value="">Tất cả nhu cầu</option>
            <option value="bestseller">Xe bán chạy nhất</option>
            ${NEED_OPTIONS.map(
              (opt) =>
                /* HTML */ `<option value="${opt.id}">${opt.label}</option>`,
            ).join('')}
          </select></label
        ><label
          >Khoảng giá nhanh<select id="price-preset">
            <option value="">Mọi mức giá</option>
            ${PRICE_RANGES.map(
              (r) => /* HTML */ `<option value="${r.id}">${r.label}</option>`,
            ).join('')}
          </select></label
        ><label
          >Giá từ (triệu đồng)<input
            id="price-min"
            type="number"
            min="0"
            step="1"
            inputmode="numeric"
            placeholder="Ví dụ: 20" /></label
        ><label
          >Giá đến (triệu đồng)<input
            id="price-max"
            type="number"
            min="0"
            step="1"
            inputmode="numeric"
            placeholder="Ví dụ: 800" /></label
        ><label
          >Sắp xếp<select id="catalog-sort">
            <option value="">Mặc định</option>
            <option value="bestseller">Bán chạy nhất</option>
            <option value="name-asc">Tên A–Z</option>
            <option value="price-asc">Giá thấp đến cao</option>
            <option value="price-desc">Giá cao đến thấp</option>
          </select></label
        ><button type="reset" class="secondary">Xóa bộ lọc</button>
      </form>
      <p id="result-count" role="status"></p>
      <div id="results" class="product-grid"></div>
    </section>
    <section
      class="container"
      aria-labelledby="recent-heading"
      data-recent-vehicles
      hidden
    >
      <h2 id="recent-heading">Xe đã xem gần đây</h2>
      <button type="button" class="secondary" data-clear-recent>
        Xóa lịch sử xem
      </button>
      <div class="product-grid" data-recent-list></div>
    </section>
    <aside
      class="compare-tray"
      data-compare-tray
      aria-label="Danh sách so sánh nhanh"
      hidden
    >
      <div class="compare-tray-inner">
        <div class="compare-tray-items" data-compare-tray-items></div>
        <div class="compare-tray-actions">
          <a class="button" data-compare-launch href="${pageURL('compare')}"
            >So sánh ngay →</a
          >
          <button type="button" class="secondary" data-compare-clear>
            Xóa
          </button>
        </div>
      </div>
    </aside>`;

  const productById = new Map(products.map((product) => [product.id, product]));
  let compareIds = readCompareTray();

  const trayEl = main.querySelector('[data-compare-tray]');
  const trayItemsEl = main.querySelector('[data-compare-tray-items]');
  const trayLaunch = main.querySelector('[data-compare-launch]');

  function syncCompareUI() {
    trayEl.hidden = compareIds.length === 0;
    const items = compareIds.map((id) => productById.get(id)).filter(Boolean);
    trayItemsEl.innerHTML = items
      .map(
        (p) => `<span class="compare-tray-chip">
          ${p.image ? `<img src="${prefix}assets/${p.image}" alt="" />` : ''}
          <strong>${p.name}</strong>
          <button type="button" data-compare-remove="${p.id}" aria-label="Bỏ ${p.name}">×</button>
        </span>`,
      )
      .join('');
    trayLaunch.href = pageURL(
      'compare',
      '?models=' + encodeURIComponent(compareIds.join(',')),
    );
    const label = compareIds.length >= 2 ? 'So sánh ngay' : 'Chọn thêm 1 xe để so sánh';
    trayLaunch.innerHTML = `<span>${label}</span>&nbsp; <span>(${compareIds.length}/${maxComparisonVehicles})</span>`;
    trayLaunch.classList.toggle('is-disabled', compareIds.length < 2);

    main.querySelectorAll('[data-compare-toggle]').forEach((btn) => {
      const added = compareIds.includes(btn.dataset.compareToggle);
      btn.classList.toggle('is-added', added);
      btn.setAttribute('aria-pressed', String(added));
      btn.textContent = added ? '✓ Đã chọn so sánh' : '+ So sánh';
    });
  }

  function toggleCompare(id) {
    if (compareIds.includes(id)) {
      compareIds = compareIds.filter((item) => item !== id);
    } else {
      const target = productById.get(id);
      if (!target) return;
      const targetIsScooter = target.group === 'scooter';
      const compatible = compareIds.filter(
        (existing) =>
          (productById.get(existing)?.group === 'scooter') === targetIsScooter,
      );
      compareIds = [...compatible.slice(1 - maxComparisonVehicles), id];
    }
    writeCompareTray(compareIds);
    syncCompareUI();
  }

  main.addEventListener('click', (event) => {
    const toggleBtn = event.target.closest('[data-compare-toggle]');
    if (toggleBtn) {
      toggleCompare(toggleBtn.dataset.compareToggle);
      return;
    }
    const removeBtn = event.target.closest('[data-compare-remove]');
    if (removeBtn) {
      toggleCompare(removeBtn.dataset.compareRemove);
    }
  });

  main.querySelector('[data-compare-clear]').addEventListener('click', () => {
    compareIds = [];
    writeCompareTray(compareIds);
    syncCompareUI();
  });

  // Trợ lý gợi ý chọn xe 30 giây (EV Advisor)
  const advKind = main.querySelector('[data-adv-kind]');
  const advBudget = main.querySelector('[data-adv-budget]');
  const advNeed = main.querySelector('[data-adv-need]');
  const advKm = main.querySelector('[data-adv-km]');
  const advResults = main.querySelector('[data-adv-results]');
  const advCompareBtn = main.querySelector('[data-adv-compare]');
  let lastTopIds = [];

  advKind.addEventListener('change', () => {
    if (advKind.value === 'scooter' && Number(advBudget.value) > 50) {
      advBudget.value = '50';
    } else if (
      advKind.value === 'car' &&
      Number(advBudget.value) > 0 &&
      Number(advBudget.value) <= 50
    ) {
      advBudget.value = '650';
    }
  });

  function runAdvisor() {
    const criteria = {
      kind: advKind.value,
      budgetM: Number(advBudget.value) || 0,
      need: advNeed.value,
      dailyKm: Math.max(5, Number(advKm.value) || 40),
    };
    const ranked = products
      .map((p) => scoreVehicle(p, criteria))
      .filter(Boolean)
      .sort(
        (a, b) =>
          b.score - a.score || (a.product.price || 1e12) - (b.product.price || 1e12),
      )
      .slice(0, 3);

    lastTopIds = ranked
      .map((r) => r.product.id)
      .filter((id) => specModelIds.has(productById.get(id)?.detailPath || id));
    advCompareBtn.hidden = lastTopIds.length < 2;

    if (!ranked.length) {
      advResults.innerHTML =
        '<p class="muted">Chưa có mẫu xe phù hợp trong mức ngân sách này. Hãy nới rộng ngân sách hoặc đổi loại phương tiện.</p>';
      return;
    }

    advResults.innerHTML = `<div class="ev-advisor-cards">${ranked
      .map(({ product: p, score, rangeKm, reasons }) => {
        const detailHref = p.detailPath
          ? pageURL(p.detailPath)
          : pageURL('product', '?id=' + p.id);
        return `<article class="ev-advisor-card">
          <div class="ev-advisor-card-top">
            <span class="ev-match-badge">Phù hợp ${score}%</span>
            <span class="muted">${p.segment}</span>
          </div>
          ${p.image ? `<img src="${prefix}assets/${p.image}" alt="${p.name}" loading="lazy" />` : ''}
          <h3>${p.name}</h3>
          <p class="ev-advisor-price">${Number.isFinite(p.price) ? money(p.price) : 'Xem cấu hình'}${rangeKm ? ` · ~${rangeKm} km` : ''}</p>
          <ul class="ev-advisor-reasons">${reasons.map((r) => `<li>${r}</li>`).join('')}</ul>
          <div class="ev-advisor-card-links">
            <a class="text-link" href="${detailHref}">Chi tiết →</a>
            <a class="text-link" href="${pageURL('on-road-cost', '?model=' + encodeURIComponent(p.id))}">Tính lăn bánh</a>
          </div>
        </article>`;
      })
      .join('')}</div>`;
  }

  main.querySelector('[data-adv-run]').addEventListener('click', runAdvisor);
  advCompareBtn.addEventListener('click', () => {
    if (lastTopIds.length >= 2) {
      location.href = pageURL(
        'compare',
        '?models=' + encodeURIComponent(lastTopIds.join(',')),
      );
    }
  });

  const recentSection = main.querySelector('[data-recent-vehicles]');
  function renderRecent() {
    const recent = recentVehicles
      .read()
      .map((id) => productById.get(id))
      .filter(Boolean);
    recentSection.hidden = !recent.length;
    const favorites = favoriteIds();
    const compareSet = new Set(compareIds);
    recentSection.querySelector('[data-recent-list]').innerHTML = recent
      .map((product) => productCard(product, favorites, compareSet))
      .join('');
  }

  recentSection
    .querySelector('[data-clear-recent]')
    .addEventListener('click', () => {
      recentVehicles.clear();
      renderRecent();
      main.querySelector('#search').focus();
    });
  renderRecent();

  const form = main.querySelector('form.filters'),
    search = main.querySelector('#search'),
    group = main.querySelector('#group'),
    segment = main.querySelector('#segment'),
    seats = main.querySelector('#seats'),
    need = main.querySelector('#need'),
    pricePreset = main.querySelector('#price-preset'),
    priceMin = main.querySelector('#price-min'),
    priceMax = main.querySelector('#price-max'),
    sort = main.querySelector('#catalog-sort');

  group.value = params.get('kind') === 'car'
  ? 'car'
  : params.get('group') || '';
  segment.value = params.get('segment') || '';
  seats.value = params.get('seats') || '';
  need.value = params.get('need') || '';
  priceMin.value = params.get('pmin') || '';
  priceMax.value = params.get('pmax') || '';
  const initialSort = params.get('sort') || '';
  sort.value = initialSort === 'name' ? 'name-asc' : initialSort;
  search.value = params.get('q') || '';

  function syncPricePresetFromInputs() {
    const minStr = priceMin.value.trim();
    const maxStr = priceMax.value.trim();
    const matched = PRICE_RANGES.find(
      (r) =>
        (r.minM === 0 ? minStr === '' || minStr === '0' : minStr === String(r.minM)) &&
        (r.maxM === null ? maxStr === '' : maxStr === String(r.maxM)),
    );
    pricePreset.value = minStr || maxStr ? matched?.id || '' : '';
  }
  syncPricePresetFromInputs();

  pricePreset.addEventListener('change', () => {
    const range = PRICE_RANGES.find((r) => r.id === pricePreset.value);
    if (!range) {
      priceMin.value = '';
      priceMax.value = '';
    } else {
      priceMin.value = range.minM > 0 ? String(range.minM) : '';
      priceMax.value = range.maxM !== null ? String(range.maxM) : '';
    }
    filter();
  });
  priceMin.addEventListener('input', syncPricePresetFromInputs);
  priceMax.addEventListener('input', syncPricePresetFromInputs);

  const collator = new Intl.Collator('vi', {
    numeric: true,
    sensitivity: 'base',
  });

  const toVND = (input) =>
    input.value.trim() === '' ? null : Number(input.value) * 1e6;

  const validPrice = (product) =>
    product.group !== 'historical' &&
    Number.isFinite(product.price) &&
    product.price > 0
      ? product.price
      : null;

  const highlightsById = new Map(
    products.map((product) => [product.id, getVehicleHighlights(product)]),
  );

  const searchIndex = new Map(
    products.map((product) => {
      const info = highlightsById.get(product.id);
      const needWords = info.needs
        .map((id) => NEED_OPTIONS.find((opt) => opt.id === id)?.label || id)
        .join(' ');
      return [
        product.id,
        normalize(
          [
            product.name,
            product.segment,
            needWords,
            info.badge?.label || '',
            info.bestseller ? 'ban chay' : '',
          ].join(' '),
        ).replace(/\s+/g, ''),
      ];
    }),
  );

  function filter() {
    const searchKey = normalize(search.value).replace(/[\s-]+/g, '');
const searchTokens = normalize(search.value).split(/\s+/).filter(Boolean);
    const min = toVND(priceMin),
      max = toVND(priceMax),
      priceActive = min !== null || max !== null,
      seatsActive = seats.value !== '',
      needActive = need.value !== '',
      invalidRange = min !== null && max !== null && min > max;

    const base = products.filter((p) => {
      const info = highlightsById.get(p.id);
      const matchNeed =
        !needActive ||
        (need.value === 'bestseller'
          ? info.bestseller
          : info.needs.includes(need.value));
      return (
        (!group.value ||
  (group.value === 'car'
    ? p.group !== 'scooter'
    : p.group === group.value)) &&
        (!segment.value || p.segment === segment.value) &&
        matchNeed &&
        (
  searchIndex.get(p.id).includes(searchKey) ||
  normalize(p.name).replace(/[\s-]+/g, '').includes(searchKey) ||
  searchTokens.every((token) =>
    searchIndex.get(p.id).includes(token)
  )
)
      );
    });

    const result = invalidRange
      ? []
      : base.filter((p) => {
          const pPrice = validPrice(p);
          return (
            (!priceActive ||
              (pPrice !== null &&
                (min === null || pPrice >= min) &&
                (max === null || pPrice <= max))) &&
            (!seatsActive || String(p.seats) === seats.value)
          );
        });

    if (sort.value === 'bestseller') {
      result.sort((a, b) => {
        const left = highlightsById.get(a.id);
        const right = highlightsById.get(b.id);
        return (
          Number(right.bestseller) - Number(left.bestseller) ||
          left.rank - right.rank ||
          collator.compare(a.name, b.name)
        );
      });
    } else if (sort.value === 'name-asc') {
      result.sort((a, b) => collator.compare(a.name, b.name));
    } else if (sort.value && sort.value.startsWith('price-')) {
      const order = sort.value === 'price-asc' ? 1 : -1;
      result.sort((a, b) => {
        const left = validPrice(a);
        const right = validPrice(b);
        if (left === null) return right === null ? 0 : 1;
        if (right === null) return -1;
        return (left - right) * order;
      });
    }

    const notes = [];
    if (invalidRange) notes.push('Giá tối thiểu đang lớn hơn giá tối đa.');
    const noPrice =
      priceActive && !invalidRange
        ? base.filter((p) => validPrice(p) === null).length
        : 0;
    const noSeats = seatsActive ? base.filter((p) => !p.seats).length : 0;
    if (noPrice) notes.push(`Chưa tính ${noPrice} mẫu chưa có giá snapshot.`);
    if (noSeats) notes.push(`Chưa tính ${noSeats} mẫu chưa có dữ liệu số chỗ.`);

    const favorites = favoriteIds();
    const compareSet = new Set(compareIds);
    main.querySelector('#result-count').textContent =
      `${result.length} mẫu xe phù hợp. ${notes.join(' ')}`.trim();
    main.querySelector('#results').innerHTML = result.length
      ? result
          .map((product) => productCard(product, favorites, compareSet))
          .join('')
      : '<p>Không tìm thấy mẫu xe. Hãy thử tên khác hoặc xóa bộ lọc.</p>';

    const query = new URLSearchParams(location.search);
    for (const key of [
      'kind',
      'group',
      'segment',
      'seats',
      'need',
      'pmin',
      'pmax',
      'q',
      'sort',
    ]) {
      query.delete(key);
    }
    if (group.value) query.set('group', group.value);
    if (segment.value) query.set('segment', segment.value);
    if (seats.value) query.set('seats', seats.value);
    if (need.value) query.set('need', need.value);
    if (priceMin.value.trim()) query.set('pmin', priceMin.value.trim());
    if (priceMax.value.trim()) query.set('pmax', priceMax.value.trim());
    if (search.value.trim()) query.set('q', search.value.trim());
    if (sort.value) query.set('sort', sort.value);

    history.replaceState(
      null,
      '',
      location.pathname + (query.size ? '?' + query : '') + location.hash,
    );
  }

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (event) => {
    if (event.target === pricePreset) return;
    filter();
  });
  form.addEventListener('reset', () =>
    setTimeout(() => {
      pricePreset.value = '';
      filter();
    }, 0),
  );
  filter();
  syncCompareUI();
}
