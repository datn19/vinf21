// Tìm kiếm nhanh toàn trang (Ctrl + K): tìm xuyên suốt 42 mẫu xe, phụ kiện, công cụ và dịch vụ.
import { products, money, normalize } from '../data/products.js';
import { accessories } from '../data/accessories.js';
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

let indexCache = null;
function getIndex() {
  if (indexCache) return indexCache;
  const groupLabels = {
    personal: 'Ô tô cá nhân',
    service: 'Ô tô dịch vụ',
    scooter: 'Xe máy / Xe đạp điện',
    historical: 'Xe xăng lịch sử',
  };
  const vehicleEntries = products.map((p) => ({
    title: p.name,
    subtitle: `${groupLabels[p.group] || p.group} · ${p.segment}${Number.isFinite(p.price) && p.group !== 'historical' ? ' · ' + money(p.price) : ''}`,
    category: 'Mẫu xe',
    kind: p.group === 'scooter' ? 'scooter' : 'car',
    image: p.image ? localURL('assets/' + p.image) : '',
    href: localURL(
      p.detailPath
        ? `pages/${p.detailPath}.html`
        : `pages/product.html?id=${p.id}`,
    ),
    search: normalize(
      `${p.name} ${p.segment} ${groupLabels[p.group] || ''} ${p.id}`,
    ),
  }));
  const accessoryEntries = accessories.map((a) => ({
    title: a.name,
    subtitle: `${a.category}${a.price ? ' · ' + money(a.price) : ''}`,
    category: 'Phụ kiện',
    kind: 'accessory',
    image: a.image ? localURL('assets/accessories/' + a.image) : '',
    href: localURL(`pages/accessory.html?id=${encodeURIComponent(a.id)}`),
    search: normalize(`${a.name} ${a.category} phu kien ${a.id}`),
  }));
  const toolEntries = TOOL_ITEMS.map((item) => ({
    ...item,
    kind: 'tool',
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
        <input type="search" class="qs-input" placeholder="Tìm xe (VF 3, VF 7, Evo...), trạm sạc, lăn bánh, trả góp…" autocomplete="off" maxlength="80" aria-label="Nhập từ khóa tìm kiếm nhanh" />
        <kbd class="qs-kbd">ESC</kbd>
      </div>
      <div class="qs-chips" aria-label="Gợi ý nhanh">
        <button type="button" data-i18n-compact data-qs-chip="VF" data-qs-kind="car">Ô tô VF</button>
        <button type="button" data-i18n-compact data-qs-chip="Xe máy" data-qs-kind="scooter">Xe máy điện</button>
        <button type="button" data-i18n-compact data-qs-chip="lăn bánh">Lăn bánh</button>
        <button type="button" data-i18n-compact data-qs-chip="trả góp">Trả góp</button>
        <button type="button" data-i18n-compact data-qs-chip="trạm sạc">Trạm sạc</button>
        <button type="button" data-i18n-compact data-qs-chip="Phụ kiện">Phụ kiện</button>
      </div>
      <div class="qs-results" role="listbox" aria-label="Kết quả tìm kiếm"></div>
      <div class="qs-footer">
        <span>↑↓ chọn · Enter mở · Esc đóng</span>
        <span data-qs-count role="status"></span>
      </div>`;
    document.body.append(dialog);
  }

  const input = dialog.querySelector('.qs-input');
  const resultsEl = dialog.querySelector('.qs-results');
  const countEl = dialog.querySelector('[data-qs-count]');
  let matches = [];
  let activeIndex = 0;
  let activeKind = '';
  let searchFrame = 0;

  function renderList(rawQuery = '', kind = activeKind) {
    const entries = getIndex();
    const q = normalize(rawQuery.trim());
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const pool = kind ? entries.filter((item) => item.kind === kind) : entries;
    matches = tokens.length
      ? pool
          .filter((item) => {
            const localized = normalize(
              `${localizeText(item.title)} ${localizeText(item.subtitle)} ${localizeText(item.category)}`,
            );
            return tokens.every(
              (t) => item.search.includes(t) || localized.includes(t),
            );
          })
          .slice(0, 12)
      : pool.slice(0, 8);
    activeIndex = 0;
    countEl.textContent = matches.length
      ? `${matches.length} kết quả`
      : 'Không có kết quả';
    if (!matches.length) {
      resultsEl.innerHTML =
        '<p class="qs-empty">Không tìm thấy mục phù hợp. Thử gõ tên xe (VF 5, Kinet...) hoặc tên công cụ.</p>';
      return;
    }
    resultsEl.innerHTML = matches
      .map(
        (
          item,
          idx,
        ) => `<a class="qs-item ${idx === 0 ? 'is-active' : ''}" role="option" aria-selected="${idx === 0}" href="${item.href}" data-qs-index="${idx}">
          ${item.image ? `<img src="${item.image}" alt="" loading="lazy" />` : `<span class="qs-badge">${item.category}</span>`}
          <span class="qs-copy"><strong>${item.title}</strong><small>${item.subtitle}</small></span>
          <span class="qs-arrow" aria-hidden="true">→</span>
        </a>`,
      )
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

  function openSearch() {
    if (dialog.open) return;
    activeKind = '';
    cancelAnimationFrame(searchFrame);
    input.value = '';
    renderList('', '');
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
  dialog.querySelectorAll('[data-qs-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      cancelAnimationFrame(searchFrame);
      activeKind = chip.dataset.qsKind || '';
      input.value = activeKind
        ? chip.dataset.qsChip
        : localizeText(chip.dataset.qsChip);
      renderList(chip.dataset.qsChip, activeKind);
      input.focus();
    });
  });
  input.addEventListener('input', () => {
    activeKind = '';
    cancelAnimationFrame(searchFrame);
    searchFrame = requestAnimationFrame(() => renderList(input.value, ''));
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
