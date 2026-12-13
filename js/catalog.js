import {allPublic} from './api.js';
import { localizeText as t } from './language.js';
import { vehicleAsset } from '../data/vehicle-media.js';
import { products, money, normalize } from '../data/products.js';
import {
  NEED_OPTIONS,
  PRICE_RANGES,
  getVehicleHighlights,
  needLabelById,
} from '../data/vehicle-highlights.js';
import { catalogThumbnails } from '../data/catalog-thumbnails.js';
import { vehicleSpecifications } from '../data/vehicle-specifications.js';
import { prefix, pageURL } from './navigation.js';
import { favoriteIds } from './favorite-store.js';
import { recentVehicles } from './recent-vehicles.js';
import { maxComparisonVehicles } from './tool-vehicle-picker.js';
import { VEHICLE_SORT_OPTIONS, sortVehicleResults } from './vehicle-sort.js';
import { advisorMarkup, mountAdvisor } from './catalog-advisor.js';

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

export function card(p) {
  return productCard(p, favoriteIds(), new Set(readCompareTray()));
}

function productCard(p, favorites, compareSet = new Set(), eager = false) {
  const favorite = favorites.has(p.id);
  const canCompare = specModelIds.has(p.detailPath || p.id);
  const inCompare = compareSet.has(p.id);
  const detailHref = p.detailPath
    ? pageURL(p.detailPath)
    : pageURL('product', '?id=' + p.id);
  const thumbnail = catalogThumbnails[p.image];
  const image = p.image
    ? `<img src="${vehicleAsset(p.image, prefix)}" alt="${p.name}" ${
        eager ? 'fetchpriority="high"' : 'loading="lazy"'
      } decoding="async"${
        thumbnail
          ? ` srcset="${prefix}assets/${thumbnail[0]} 1x, ${vehicleAsset(p.image, prefix)} 2x" width="${thumbnail[1]}" height="${thumbnail[2]}"`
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
    ${p.id === 'ebus' ? `<div class="product-tags ebus-card-meta"><span class="product-tag" data-i18n-compact>Xe buýt điện EB 6 · 6,2 m</span><span class="product-tag" data-i18n-compact>Đô thị: tổng sức chứa 30 người</span><span class="product-tag" data-i18n-compact>Học sinh: tối đa 30 người</span></div>` : ''}
    <div class="product-price-row">
      <p>
        ${
          p.group === 'historical'
            ? Number.isFinite(p.price) ? t('Giá tham khảo:') + ' ' + money(p.price) : t('Chưa công bố')
            : Number.isFinite(p.price)
              ? t('Giá bán:') + ' ' + money(p.price)
              : t('Chưa công bố')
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

const catalogGroups = [
  ['', 'Tất cả'],
  ['car', 'Tất cả ô tô'],
  ['personal', 'Xe cá nhân'],
  ['service', 'Xe dịch vụ'],
  ['scooter', 'Xe máy điện'],
  ['historical', 'Xe xăng'],
];

const catalogNeeds = [
  ...NEED_OPTIONS.map(({ id, shortLabel }) => [id, shortLabel]),
  ['bestseller', 'Bán chạy'],
];

const filterIcons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  filters:
    '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};

function filterIcon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${filterIcons[name]}</svg>`;
}

function filterMarkup(seatOptions) {
  return /* HTML */ `<form class="catalog-filter" role="search">
    <div class="catalog-categories" role="group" aria-label="Nhóm xe">
      ${catalogGroups.map(([id, label]) => `<button type="button" data-catalog-group="${id}" aria-pressed="false" data-i18n-compact>${label}</button>`).join('')}
    </div>
    <div class="catalog-search-row">
      <label class="catalog-search">
        ${filterIcon('search')}
        <input
          id="search"
          type="search"
          maxlength="80"
          placeholder="Ví dụ: VF 6, Kinet"
          aria-label="Tìm mẫu xe"
          autocomplete="off"
        />
      </label>
      <button
        type="button"
        class="catalog-filter-toggle"
        aria-expanded="false"
        aria-controls="catalog-filter-panel"
      >
        ${filterIcon('filters')}<span>Bộ lọc</span>
      </button>
    </div>
    <div class="catalog-filter-panel" id="catalog-filter-panel" inert>
      <div class="catalog-filter-clip">
        <div class="catalog-filter-content">
          <fieldset class="catalog-needs">
            <legend>Nhu cầu</legend>
            <div class="catalog-need-chips">
              ${catalogNeeds.map(([id, label]) => `<button type="button" data-catalog-need="${id}" aria-pressed="false">${label}</button>`).join('')}
            </div>
          </fieldset>
          <div class="catalog-filter-fields">
            <label
              >Phân khúc<select id="segment">
                <option value="">Tất cả</option>
                ${[...new Set(products.map((p) => p.segment))].map((name) => `<option>${name}</option>`).join('')}
              </select></label
            >
            <label
              >Số chỗ<select id="seats">
                <option value="">Tất cả</option>
                ${seatOptions.map((n) => `<option value="${n}">${n} chỗ</option>`).join('')}
              </select></label
            >
            <label
              >Khoảng giá nhanh<select id="price-preset">
                <option value="">Mọi mức giá</option>
                ${PRICE_RANGES.map(({ id, label }) => `<option value="${id}">${label}</option>`).join('')}
              </select></label
            >
            <label
              >Giá từ (triệu đồng)<input
                id="price-min"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                placeholder="Ví dụ: 20"
            /></label>
            <label
              >Giá đến (triệu đồng)<input
                id="price-max"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                placeholder="Ví dụ: 800"
            /></label>
          </div>
          <div class="catalog-filter-actions">
            <button type="reset" class="catalog-clear">Xóa bộ lọc</button>
            <button type="button" class="catalog-view-results"></button>
          </div>
        </div>
      </div>
    </div>
    <div class="catalog-active" hidden>
      <div class="catalog-active-chips"></div>
      <button type="reset" class="catalog-clear">Xóa bộ lọc</button>
    </div>
    <div class="catalog-results-bar">
      <p id="result-count" role="status"></p>
      <div class="catalog-sort">
        <span id="catalog-sort-purpose" class="catalog-filter-sr">Sắp xếp</span>
        <button
          id="catalog-sort"
          type="button"
          aria-haspopup="listbox"
          aria-expanded="false"
          aria-controls="catalog-sort-options"
          aria-describedby="catalog-sort-purpose"
        >
          <span>Xe nổi bật</span>${filterIcon('chevron')}
        </button>
        <div
          id="catalog-sort-options"
          class="catalog-sort-list"
          role="listbox"
          aria-label="Sắp xếp"
          inert
        >
          ${VEHICLE_SORT_OPTIONS.map(([id, label]) => `<button type="button" role="option" data-sort-option="${id}" aria-selected="false" tabindex="-1"><span>${label}</span>${filterIcon('check')}</button>`).join('')}
        </div>
      </div>
    </div>
    <p class="catalog-filter-note" role="status" hidden></p>
  </form>`;
}

export function renderCatalog(main) {
 let catalogRows=products;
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
        lịch sử.
        <a class="text-link" href="${pageURL('data-status')}"
          >Xem trạng thái dữ liệu thông số</a
        >.
      </p>

      ${advisorMarkup()}

      ${filterMarkup(seatOptions)}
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
          ${p.image ? `<img src="${vehicleAsset(p.image, prefix)}" alt="" />` : ''}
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

  mountAdvisor(main.querySelector('#ev-advisor'));

  const recentSection = main.querySelector('[data-recent-vehicles]');
  window.addEventListener('recentchange',renderRecent);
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

  const form = main.querySelector('.catalog-filter');
  const input = (selector) => form.querySelector(selector);
  const search = input('#search');
  const segment = input('#segment');
  const seats = input('#seats');
  const pricePreset = input('#price-preset');
  const priceMin = input('#price-min');
  const priceMax = input('#price-max');
  const groupButtons = [...form.querySelectorAll('[data-catalog-group]')];
  const needButtons = [...form.querySelectorAll('[data-catalog-need]')];
  const panel = input('#catalog-filter-panel');
  const toggle = input('.catalog-filter-toggle');
  const viewResults = input('.catalog-view-results');
  const active = input('.catalog-active');
  const chips = input('.catalog-active-chips');
  const resultCount = input('#result-count');
  const note = input('.catalog-filter-note');
  const sortControl = input('.catalog-sort');
  const sortTrigger = input('#catalog-sort');
  const sortLabel = sortTrigger.querySelector('span');
  const sortList = input('#catalog-sort-options');
  const sortOptions = [...sortList.querySelectorAll('[data-sort-option]')];
  const requestedGroup =
    params.get('kind') === 'car' ? 'car' : params.get('group');
  const requestedNeed = params.get('need');
  const requestedSort =
    params.get('sort') === 'name' ? 'name-asc' : params.get('sort');
  let group = catalogGroups.some(([value]) => value === requestedGroup)
    ? requestedGroup
    : '';
  let need = catalogNeeds.some(([value]) => value === requestedNeed)
    ? requestedNeed
    : '';
  let sortExplicit = VEHICLE_SORT_OPTIONS.some(
    ([value]) => value === requestedSort,
  );
  let sort = sortExplicit ? requestedSort : 'featured';

  segment.value = params.get('segment') || '';
  seats.value = params.get('seats') || '';
  if (segment.selectedIndex < 0) segment.selectedIndex = 0;
  if (seats.selectedIndex < 0) seats.selectedIndex = 0;
  priceMin.value = params.get('pmin') || '';
  priceMax.value = params.get('pmax') || '';
  search.value = params.get('q') || '';

  function setPanel(open) {
    toggle.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
  }

  function setSortMenu(
    open,
    restoreFocus = false,
    index = sortOptions.findIndex(
      (option) => option.dataset.sortOption === sort,
    ),
  ) {
    if (open) {
      const bounds = sortTrigger.getBoundingClientRect();
      const headerBottom = document
        .querySelector('#site-header')
        .getBoundingClientRect().bottom;
      const above = Math.max(0, bounds.top - headerBottom);
      const below = window.innerHeight - bounds.bottom;
      const opensUp = below < sortList.scrollHeight + 6 && above > below;
      sortControl.classList.toggle('opens-up', opensUp);
      sortList.style.maxHeight = `${Math.max(44, (opensUp ? above : below) - 8)}px`;
    }
    sortTrigger.setAttribute('aria-expanded', String(open));
    sortList.inert = !open;
    if (open) focusSortOption(index);
    else if (restoreFocus) sortTrigger.focus({ preventScroll: true });
  }

  function focusSortOption(index) {
    const target =
      sortOptions[(index + sortOptions.length) % sortOptions.length];
    sortOptions.forEach((option) => {
      option.tabIndex = option === target ? 0 : -1;
    });
    target.focus({ preventScroll: true });
    const start = target.offsetTop;
    if (start < sortList.scrollTop) {
      sortList.scrollTop = start;
    } else if (start + target.offsetHeight > sortList.scrollTop + sortList.clientHeight) {
      sortList.scrollTop = start + target.offsetHeight - sortList.clientHeight;
    }
  }

  function renderControls() {
    groupButtons.forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.catalogGroup === group),
      ),
    );
    needButtons.forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.catalogNeed === need),
      ),
    );
    sortOptions.forEach((option) =>
      option.setAttribute(
        'aria-selected',
        String(option.dataset.sortOption === sort),
      ),
    );
    if (sortLabel.dataset.sort !== sort) {
      sortLabel.textContent = VEHICLE_SORT_OPTIONS.find(
        ([id]) => id === sort,
      )[1];
      sortLabel.dataset.sort = sort;
    }

    const range = PRICE_RANGES.find(({ id }) => id === pricePreset.value);
    const selections = [
      ['search', search.value.trim()],
      ['group', group && catalogGroups.find(([id]) => id === group)[1]],
      ['segment', segment.value],
      ['seats', seats.value && `${seats.value} chỗ`],
      ['need', need && catalogNeeds.find(([id]) => id === need)[1]],
      ...(range
        ? [['price', range.label]]
        : [
            [
              'priceMin',
              priceMin.value && `Giá từ (triệu đồng) · ${priceMin.value}`,
            ],
            [
              'priceMax',
              priceMax.value && `Giá đến (triệu đồng) · ${priceMax.value}`,
            ],
          ]),
    ].filter(([, label]) => label);
    const signature = JSON.stringify(selections);
    if (chips.dataset.selection === signature) return;
    chips.dataset.selection = signature;
    chips.replaceChildren(
      ...selections.map(([key, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.removeFilter = key;
        const action = document.createElement('span');
        action.className = 'catalog-filter-sr visually-hidden';
        action.textContent = 'Bỏ bộ lọc';
        const text = document.createElement('span');
        text.textContent = label;
        if (key === 'search') text.translate = false;
        const remove = document.createElement('span');
        remove.setAttribute('aria-hidden', 'true');
        remove.textContent = '×';
        button.append(action, text, remove);
        return button;
      }),
    );
    active.hidden = !selections.length;
  }

  function syncPricePresetFromInputs() {
    const minStr = priceMin.value.trim();
    const maxStr = priceMax.value.trim();
    const matched = PRICE_RANGES.find(
      (r) =>
        (r.minM === 0
          ? minStr === '' || minStr === '0'
          : minStr === String(r.minM)) &&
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
      needActive = need !== '',
      invalidRange = min !== null && max !== null && min > max;

    const base = catalogRows.filter((p) => {
      const info = highlightsById.get(p.id);
      const matchNeed =
        !needActive ||
        (need === 'bestseller' ? info.bestseller : info.needs.includes(need));
      return (
        (!group ||
          (group === 'car' ? p.group !== 'scooter' : p.group === group)) &&
        (!segment.value || p.segment === segment.value) &&
        matchNeed &&
        (searchIndex.get(p.id).includes(searchKey) ||
          normalize(p.name)
            .replace(/[\s-]+/g, '')
            .includes(searchKey) ||
          searchTokens.every((token) => searchIndex.get(p.id).includes(token)))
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

    const sorted = sortVehicleResults(
      result,
      sort,
      (product) => ({
        name: product.name,
        price: validPrice(product),
        rank: highlightsById.get(product.id).rank,
        bestseller: highlightsById.get(product.id).bestseller,
      }),
      search.value,
    );

    const notes = [];
    if (invalidRange) notes.push('Giá tối thiểu đang lớn hơn giá tối đa.');
    const noPrice =
      priceActive && !invalidRange
        ? base.filter((p) => validPrice(p) === null).length
        : 0;
    const noSeats = seatsActive ? base.filter((p) => !p.seats).length : 0;
    if (noPrice) notes.push(`Chưa tính ${noPrice} mẫu chưa có giá tham chiếu.`);
    if (noSeats) notes.push(`Chưa tính ${noSeats} mẫu chưa có dữ liệu số chỗ.`);

    const favorites = favoriteIds();
    const compareSet = new Set(compareIds);
    renderControls();
    resultCount.textContent = `${result.length} kết quả`;
    viewResults.textContent =
      result.length === 1 ? 'Xem 1 mẫu xe' : `Hiển thị ${result.length} mẫu xe`;
    note.hidden = !notes.length;
    note.replaceChildren(
      ...notes.map((text) => {
        const message = document.createElement('span');
        message.textContent = text;
        return message;
      }),
    );
    priceMax.setAttribute('aria-invalid', String(invalidRange));
    main.querySelector('#results').innerHTML = sorted.length
      ? sorted
          .map((product, index) =>
            productCard(product, favorites, compareSet, index < 3),
          )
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
    if (group) query.set('group', group);
    if (segment.value) query.set('segment', segment.value);
    if (seats.value) query.set('seats', seats.value);
    if (need) query.set('need', need);
    if (priceMin.value.trim()) query.set('pmin', priceMin.value.trim());
    if (priceMax.value.trim()) query.set('pmax', priceMax.value.trim());
    if (search.value.trim()) query.set('q', search.value.trim());
    if (sortExplicit) query.set('sort', sort);

    const nextUrl =
      location.pathname + (query.size ? '?' + query : '') + location.hash;
    if (nextUrl !== location.pathname + location.search + location.hash) {
      history.replaceState(null, '', nextUrl);
    }
  }

  toggle.addEventListener('click', () => setPanel(panel.inert));
  viewResults.addEventListener('click', () => {
    setPanel(false);
    toggle.focus({ preventScroll: true });
  });
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panel.contains(event.target)) {
      setPanel(false);
      toggle.focus({ preventScroll: true });
    }
  });

  groupButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (group === button.dataset.catalogGroup) return;
      group = button.dataset.catalogGroup;
      filter();
    });
  });
  needButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.catalogNeed;
      need = need === value ? '' : value;
      filter();
    });
  });

  sortTrigger.addEventListener('click', () => setSortMenu(sortList.inert));
  sortControl.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sortList.inert) {
      event.preventDefault();
      event.stopPropagation();
      setSortMenu(false, true);
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const index = sortOptions.indexOf(document.activeElement);
      const last = sortOptions.length - 1;
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? last
            : index === -1
              ? event.key === 'ArrowUp'
                ? last
                : 0
              : index + (event.key === 'ArrowUp' ? -1 : 1);
      if (sortList.inert) setSortMenu(true, false, next);
      else focusSortOption(next);
    }
  });
  sortControl.addEventListener('focusout', (event) => {
    if (!sortList.inert && !sortControl.contains(event.relatedTarget))
      setSortMenu(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!sortList.inert && !sortControl.contains(event.target))
      setSortMenu(false);
  });
  sortList.addEventListener('click', (event) => {
    const option = event.target.closest('[data-sort-option]');
    if (!option) return;
    sort = option.dataset.sortOption;
    sortExplicit = true;
    setSortMenu(false, true);
    filter();
  });

  chips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-filter]');
    if (!button) return;
    const key = button.dataset.removeFilter;
    if (key === 'group') group = '';
    else if (key === 'need') need = '';
    else if (key === 'price') {
      priceMin.value = '';
      priceMax.value = '';
    } else {
      ({ search, segment, seats, priceMin, priceMax })[key].value = '';
    }
    syncPricePresetFromInputs();
    filter();
    (chips.querySelector('button') || search).focus({ preventScroll: true });
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  let inputTimer;
  form.addEventListener('input', (event) => {
    if (event.target === pricePreset) return;
    clearTimeout(inputTimer);
    if (event.target.tagName === 'SELECT') {
      filter();
    } else {
      inputTimer = setTimeout(filter, 180);
    }
  });
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    for (const field of [
      search,
      segment,
      seats,
      pricePreset,
      priceMin,
      priceMax,
    ])
      field.value = '';
    group = '';
    need = '';
    sort = 'featured';
    sortExplicit = false;
    if (active.contains(document.activeElement))
      search.focus({ preventScroll: true });
    filter();
  });
  filter();
  syncCompareUI();
  allPublic('vehicles', products.length).then((rows) => {
    const byId = new Map(rows.map((x) => [x.productId, x]));
    catalogRows = products.map((p) => {
      const v = byId.get(p.id);
      return v && Number.isFinite(v.price) ? { ...p, price: v.price } : p;
    });
    if (catalogRows.some((p,i) => p.price !== products[i].price)) filter();
  }).catch(() => {});
}
