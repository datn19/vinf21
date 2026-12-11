// Tìm kiếm nhanh toàn trang (Ctrl + K): tìm xuyên suốt 42 mẫu xe, phụ kiện, công cụ và dịch vụ,
// hỗ trợ lọc theo nhu cầu (gia đình / doanh nghiệp / đô thị...), khoảng giá, sắp xếp & nhãn bán chạy.
import { products, money, normalize } from '../data/products.js';
import { accessories } from '../data/accessories.js';
import {
  NEED_OPTIONS,
  PRICE_RANGES,
  getVehicleHighlights,
  matchPriceRange,
  needLabelById,
} from '../data/vehicle-highlights.js';
import { localURL } from './routes.js';
import { localizeText } from './language.js';

const TOOL_ITEMS = [
  {
    title: 'So sánh xe VinFast',
    subtitle: 'Đối chiếu 2–3 cấu hình, tô sáng điểm vượt trội',
    category: 'Công cụ',
    href: 'pages/compare.html',
    keywords: 'so sanh compare cau hinh thong so',
  },
  {
    title: 'Dự toán chi phí lăn bánh',
    subtitle: 'Tính giá xe, trước bạ, biển số theo 34 tỉnh/thành',
    category: 'Công cụ',
    href: 'pages/on-road-cost.html',
    keywords: 'lan banh chi phi thue bien so truoc ba',
  },
  {
    title: 'Dự toán vay trả góp',
    subtitle: 'Biểu đồ gốc–lãi Canvas, lịch từng tháng & xuất CSV',
    category: 'Công cụ',
    href: 'pages/installment.html',
    keywords: 'tra gop vay ngan hang lai suat csv',
  },
  {
    title: 'Tính chi phí sử dụng (TCO)',
    subtitle: 'So sánh chi phí vận hành xe điện và xe xăng',
    category: 'Công cụ',
    href: 'pages/operating-cost.html',
    keywords: 'chi phi su dung tco dien xang tiet kiem co2',
  },
  {
    title: 'Tìm Showroom, Xưởng dịch vụ & Trạm sạc',
    subtitle: 'Bản đồ Leaflet 596 địa điểm có nguồn & định vị gần tôi',
    category: 'Bản đồ',
    href: 'pages/locations.html',
    keywords: 'tram sac showroom dai ly xuong dich vu ban do gan toi',
  },
  {
    title: 'Đăng ký lái thử mô phỏng',
    subtitle: 'Chọn mẫu xe, khu vực và ngày dự kiến',
    category: 'Công cụ',
    href: 'pages/test-drive.html',
    keywords: 'lai thu test drive dat lich',
  },
  {
    title: 'Đặt lịch bảo dưỡng & dịch vụ',
    subtitle: 'Bảo dưỡng, sửa chữa và cứu hộ 24/7',
    category: 'Dịch vụ',
    href: 'pages/service-booking.html',
    keywords: 'bao duong sua chua dich vu dat lich',
  },
  {
    title: 'Danh mục tất cả mẫu xe & Trợ lý chọn xe',
    subtitle: 'Lọc, sắp xếp 42 mẫu xe và gợi ý xe phù hợp trong 30 giây',
    category: 'Danh mục',
    href: 'pages/catalog.html',
    keywords: 'danh muc catalog tro ly chon xe goi y',
  },
  {
    title: 'Chính sách bảo hành ô tô',
    subtitle: 'Phạm vi, thời hạn và sổ bảo hành điện tử',
    category: 'Hậu mãi',
    href: 'pages/warranty.html',
    keywords: 'bao hanh chinh sach o to',
  },
  {
    title: 'Pin và giải pháp sạc ô tô',
    subtitle: 'Thông tin pin, sạc công cộng và thiết bị sạc tại nhà',
    category: 'Hậu mãi',
    href: 'pages/battery.html',
    keywords: 'pin tram sac giai phap sac',
  },
];

const collator = new Intl.Collator('vi', {
  numeric: true,
  sensitivity: 'base',
});

let indexCache = null;
function getIndex() {
  if (indexCache) return indexCache;
  const groupLabels = {
    personal: 'Ô tô cá nhân',
    service: 'Ô tô dịch vụ',
    scooter: 'Xe máy / Xe đạp điện',
    historical: 'Xe xăng lịch sử',
  };
  const vehicleEntries = products.map((p) => {
    const info = getVehicleHighlights(p);
    const validPrice =
      p.group !== 'historical' && Number.isFinite(p.price) && p.price > 0
        ? p.price
        : null;
    const needSearch = info.needs
      .map((id) => NEED_OPTIONS.find((opt) => opt.id === id)?.label || id)
      .join(' ');
    return {
      id: p.id,
      title: p.name,
      subtitle: `${groupLabels[p.group] || p.group} · ${p.segment}${validPrice ? ' · ' + money(validPrice) : ''}`,
      category: 'Mẫu xe',
      kind: p.group === 'scooter' ? 'scooter' : 'car',
      isVehicle: true,
      price: validPrice,
      needs: info.needs,
      badge: info.badge,
      bestseller: info.bestseller,
      rank: info.rank,
      image: p.image ? localURL('assets/' + p.image) : '',
      href: localURL(
        p.detailPath
          ? `pages/${p.detailPath}.html`
          : `pages/product.html?id=${p.id}`,
      ),
      search: normalize(
        `${p.name} ${p.segment} ${groupLabels[p.group] || ''} ${p.id} ${needSearch} ${info.badge?.label || ''} ${info.bestseller ? 'ban chay noi bat' : ''}`,
      ),
    };
  });
  const accessoryEntries = accessories.map((a) => ({
    id: a.id,
    title: a.name,
    subtitle: `${a.category}${a.price ? ' · ' + money(a.price) : ''}`,
    category: 'Phụ kiện',
    kind: 'accessory',
    isVehicle: false,
    price: Number.isFinite(a.price) && a.price > 0 ? a.price : null,
    needs: [],
    badge: null,
    bestseller: false,
    rank: 200,
    image: a.image ? localURL('assets/accessories/' + a.image) : '',
    href: localURL(`pages/accessory.html?id=${encodeURIComponent(a.id)}`),
    search: normalize(`${a.name} ${a.category} phu kien ${a.id}`),
  }));
  const toolEntries = TOOL_ITEMS.map((item) => ({
    ...item,
    kind: 'tool',
    isVehicle: false,
    price: null,
    needs: [],
    badge: null,
    bestseller: false,
    rank: 150,
    image: '',
    href: localURL(item.href),
    search: normalize(`${item.title} ${item.subtitle} ${item.keywords}`),
  }));
  indexCache = [...vehicleEntries, ...toolEntries, ...accessoryEntries];
  return indexCache;
}

export function mountQuickSearch(beforeOpen, afterClose) {
  let dialog = document.querySelector('#quick-search-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'quick-search-dialog';
    dialog.className = 'quick-search-dialog';
    dialog.setAttribute('aria-label', 'Tìm kiếm nhanh toàn trang');
    dialog.innerHTML = `<div class="qs-header">
        <svg class="qs-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
        <input type="search" class="qs-input" placeholder="Tìm xe (VF 3, VF 7, Evo...), nhu cầu gia đình/doanh nghiệp, lăn bánh…" autocomplete="off" maxlength="80" aria-label="Nhập từ khóa tìm kiếm nhanh" />
        <kbd class="qs-kbd">ESC</kbd>
      </div>
      <div class="qs-controls" aria-label="Bộ lọc và sắp xếp tìm kiếm nhanh">
        <select class="qs-select" data-qs-need aria-label="Lọc theo nhu cầu">
          <option value="">Tất cả nhu cầu</option>
          ${NEED_OPTIONS.map((opt) => `<option value="${opt.id}">${opt.label}</option>`).join('')}
        </select>
        <select class="qs-select" data-qs-price aria-label="Lọc theo khoảng giá">
          <option value="">Mọi mức giá</option>
          ${PRICE_RANGES.map((r) => `<option value="${r.id}">${r.label}</option>`).join('')}
        </select>
        <select class="qs-select" data-qs-sort aria-label="Sắp xếp kết quả">
          <option value="featured">Nổi bật &amp; bán chạy</option>
          <option value="bestseller">Bán chạy nhất</option>
          <option value="price-asc">Giá thấp đến cao</option>
          <option value="price-desc">Giá cao đến thấp</option>
          <option value="name-asc">Tên A–Z</option>
        </select>
        <button type="button" class="qs-reset" data-qs-reset hidden>Đặt lại</button>
      </div>
      <div class="qs-chips" aria-label="Gợi ý nhanh">
        <button type="button" data-i18n-compact data-qs-bestseller="true" aria-pressed="false">Bán chạy</button>
        <button type="button" data-i18n-compact data-qs-need-chip="family" aria-pressed="false">Gia đình</button>
        <button type="button" data-i18n-compact data-qs-need-chip="business" aria-pressed="false">Doanh nghiệp</button>
        <button type="button" data-i18n-compact data-qs-chip="VF" data-qs-kind="car">Ô tô VF</button>
        <button type="button" data-i18n-compact data-qs-chip="Xe máy" data-qs-kind="scooter">Xe máy điện</button>
        <button type="button" data-i18n-compact data-qs-chip="lăn bánh">Lăn bánh</button>
        <button type="button" data-i18n-compact data-qs-chip="trả góp">Trả góp</button>
        <button type="button" data-i18n-compact data-qs-chip="trạm sạc">Trạm sạc</button>
      </div>
      <div class="qs-results" role="listbox" aria-label="Kết quả tìm kiếm"></div>
      <div class="qs-footer">
        <a class="qs-catalog-link" data-qs-catalog-link href="${localURL('pages/catalog.html')}">Xem trong Danh mục xe →</a>
        <span data-qs-count role="status"></span>
      </div>`;
    document.body.append(dialog);
  }

  const input = dialog.querySelector('.qs-input');
  const needSelect = dialog.querySelector('[data-qs-need]');
  const priceSelect = dialog.querySelector('[data-qs-price]');
  const sortSelect = dialog.querySelector('[data-qs-sort]');
  const resetBtn = dialog.querySelector('[data-qs-reset]');
  const catalogLink = dialog.querySelector('[data-qs-catalog-link]');
  const resultsEl = dialog.querySelector('.qs-results');
  const countEl = dialog.querySelector('[data-qs-count]');
  const bestsellerChip = dialog.querySelector('[data-qs-bestseller]');
  const needChips = [...dialog.querySelectorAll('[data-qs-need-chip]')];

  let matches = [];
  let activeIndex = 0;
  let activeKind = '';
  let bestsellerOnly = false;
  let searchFrame = 0;

  function syncChipStates() {
    if (bestsellerChip) {
      bestsellerChip.classList.toggle('is-selected', bestsellerOnly);
      bestsellerChip.setAttribute('aria-pressed', String(bestsellerOnly));
    }
    needChips.forEach((chip) => {
      const selected = needSelect.value === chip.dataset.qsNeedChip;
      chip.classList.toggle('is-selected', selected);
      chip.setAttribute('aria-pressed', String(selected));
    });
    const hasFilter = Boolean(
      input.value.trim() ||
        activeKind ||
        needSelect.value ||
        priceSelect.value ||
        bestsellerOnly ||
        sortSelect.value !== 'featured',
    );
    resetBtn.hidden = !hasFilter;

    // Đồng bộ liên kết mở thẳng sang Danh mục xe với cùng bộ lọc hiện tại.
    const url = new URL(localURL('pages/catalog.html'));
    if (input.value.trim()) url.searchParams.set('q', input.value.trim());
    if (needSelect.value) url.searchParams.set('need', needSelect.value);
    else if (bestsellerOnly) url.searchParams.set('need', 'bestseller');
    const range = PRICE_RANGES.find((r) => r.id === priceSelect.value);
    if (range) {
      if (range.minM > 0) url.searchParams.set('pmin', String(range.minM));
      if (range.maxM !== null) url.searchParams.set('pmax', String(range.maxM));
    }
    if (sortSelect.value && sortSelect.value !== 'featured') {
      url.searchParams.set('sort', sortSelect.value);
    } else if (bestsellerOnly) {
      url.searchParams.set('sort', 'bestseller');
    }
    catalogLink.href = url.href;
  }

  function renderList(rawQuery = input.value) {
    const entries = getIndex();
    const q = normalize(rawQuery.trim());
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const selectedNeed = needSelect.value;
    const selectedPrice = priceSelect.value;
    const selectedSort = sortSelect.value;
    const vehicleFilterActive = Boolean(
      selectedNeed ||
        selectedPrice ||
        bestsellerOnly ||
        selectedSort === 'bestseller' ||
        selectedSort === 'price-asc' ||
        selectedSort === 'price-desc',
    );

    let pool = entries.filter((item) => {
      if (activeKind && item.kind !== activeKind) return false;
      if (vehicleFilterActive && !item.isVehicle) return false;
      if (bestsellerOnly && !item.bestseller) return false;
      if (selectedNeed && !item.needs.includes(selectedNeed)) return false;
      if (selectedPrice && !matchPriceRange(item.price, selectedPrice))
        return false;
      return true;
    });

    if (tokens.length) {
      pool = pool.filter((item) => {
        const localized = normalize(
          `${localizeText(item.title)} ${localizeText(item.subtitle)} ${localizeText(item.category)}`,
        );
        return tokens.every(
          (t) => item.search.includes(t) || localized.includes(t),
        );
      });
    }

    const sorted = [...pool];
    if (selectedSort === 'price-asc' || selectedSort === 'price-desc') {
      const dir = selectedSort === 'price-asc' ? 1 : -1;
      sorted.sort((a, b) => {
        if (a.price === null) return b.price === null ? a.rank - b.rank : 1;
        if (b.price === null) return -1;
        return (a.price - b.price) * dir || a.rank - b.rank;
      });
    } else if (selectedSort === 'name-asc') {
      sorted.sort((a, b) => collator.compare(a.title, b.title));
    } else if (selectedSort === 'bestseller' || selectedSort === 'featured') {
      sorted.sort(
        (a, b) =>
          Number(b.bestseller) - Number(a.bestseller) ||
          a.rank - b.rank ||
          collator.compare(a.title, b.title),
      );
    }

    const limit = vehicleFilterActive || tokens.length ? 16 : 8;
    matches = sorted.slice(0, limit);
    activeIndex = 0;
    syncChipStates();

    const total = sorted.length;
    countEl.textContent = total
      ? `${total} kết quả`
      : 'Không có kết quả';
    if (!matches.length) {
      resultsEl.innerHTML =
        '<p class="qs-empty">Không tìm thấy mẫu xe hoặc mục phù hợp với bộ lọc hiện tại. Thử nới rộng khoảng giá hoặc đổi nhu cầu.</p>';
      return;
    }

    resultsEl.innerHTML = matches
      .map((item, idx) => {
        const badgeMarkup = item.badge
          ? `<span class="qs-pill is-${item.badge.tone}" data-i18n-compact>${item.badge.label}</span>`
          : '';
        const needTags = item.needs.length
          ? `<span class="qs-tags">${item.needs
              .slice(0, 2)
              .map(
                (id) =>
                  `<span class="qs-tag" data-i18n-compact>${needLabelById(id)}</span>`,
              )
              .join('')}</span>`
          : '';
        return `<a class="qs-item ${idx === 0 ? 'is-active' : ''}" role="option" aria-selected="${idx === 0}" href="${item.href}" data-qs-index="${idx}">
          ${item.image ? `<img src="${item.image}" alt="" loading="lazy" />` : `<span class="qs-badge">${item.category}</span>`}
          <span class="qs-copy">
            <span class="qs-title-row"><strong>${item.title}</strong>${badgeMarkup}</span>
            <small>${item.subtitle}</small>
            ${needTags}
          </span>
          <span class="qs-arrow" aria-hidden="true">→</span>
        </a>`;
      })
      .join('');
  }

  function highlight(index) {
    const items = [...resultsEl.querySelectorAll('.qs-item')];
    if (!items.length) return;
    activeIndex = (index + items.length) % items.length;
    items.forEach((el, i) => {
      const active = i === activeIndex;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', String(active));
      if (active) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function resetAll() {
    activeKind = '';
    bestsellerOnly = false;
    input.value = '';
    needSelect.value = '';
    priceSelect.value = '';
    sortSelect.value = 'featured';
    renderList('');
  }

  function openSearch() {
    if (dialog.open) return;
    cancelAnimationFrame(searchFrame);
    resetAll();
    beforeOpen?.(dialog);
    dialog.showModal();
    input.focus();
  }

  dialog.addEventListener('close', () => {
    if (!dialog.open) afterClose?.();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  needSelect.addEventListener('change', () => renderList());
  priceSelect.addEventListener('change', () => renderList());
  sortSelect.addEventListener('change', () => renderList());
  resetBtn.addEventListener('click', () => {
    resetAll();
    input.focus();
  });

  bestsellerChip?.addEventListener('click', () => {
    bestsellerOnly = !bestsellerOnly;
    activeKind = '';
    if (bestsellerOnly) sortSelect.value = 'bestseller';
    else if (sortSelect.value === 'bestseller') sortSelect.value = 'featured';
    renderList();
    input.focus();
  });

  needChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const nextNeed = chip.dataset.qsNeedChip;
      needSelect.value = needSelect.value === nextNeed ? '' : nextNeed;
      activeKind = '';
      renderList();
      input.focus();
    });
  });

  dialog.querySelectorAll('[data-qs-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      cancelAnimationFrame(searchFrame);
      activeKind = chip.dataset.qsKind || '';
      bestsellerOnly = false;
      needSelect.value = '';
      priceSelect.value = '';
      sortSelect.value = 'featured';
      input.value = activeKind
        ? chip.dataset.qsChip
        : localizeText(chip.dataset.qsChip);
      renderList(chip.dataset.qsChip);
      input.focus();
    });
  });

  input.addEventListener('input', () => {
    activeKind = '';
    cancelAnimationFrame(searchFrame);
    searchFrame = requestAnimationFrame(() => renderList(input.value));
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      highlight(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      highlight(activeIndex - 1);
    } else if (event.key === 'Enter' && matches[activeIndex]) {
      event.preventDefault();
      location.href = matches[activeIndex].href;
    } else if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
  });

  return {
    open: openSearch,
    toggle() {
      if (dialog.open) dialog.close();
      else openSearch();
    },
  };
}
