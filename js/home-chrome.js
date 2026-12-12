import { resolveRoute, localURL } from './routes.js';
import { homeMenus, footerGroups } from '../data/home-menu.js';
import { carGroups, scooterGroups } from '../data/home-products.js';
import { extendedProducts } from '../data/extended-products.js';
import { tabsMarkup } from './components.js';

export function referenceLink(item, compact = false) {
  const url = resolveRoute(item.url),
    external = new URL(url, location.href).origin !== location.origin;
  return /* HTML */ `<a
    href="${url}"
    ${compact ? 'data-i18n-compact' : ''}
    ${external ? 'target="_blank" rel="noopener noreferrer" title="Mở trang chính thức; trang này chưa được dựng cục bộ"' : ''}
    >${item.name}${external ? ' <span class="external-marker" aria-label="trang chính thức, tab mới">↗</span>' : ''}</a
  >`;
}

const carDescriptions = {
  'VF 2': 'Xe đô thị cỡ nhỏ',
  'VF 3': 'Xe đô thị cỡ nhỏ',
  'VF 5': 'Xe gia đình',
  'VF 5 Green': 'Xe dịch vụ',
  'VF 6': 'Xe gia đình',
  'VF 7': 'Xe cá nhân thể thao',
  'VF MPV 7': 'Xe đô thị 7 chỗ',
  'VF 8': 'Xe đô thị cỡ lớn',
  'VF 8 Thế hệ mới': 'Xe đô thị cỡ lớn',
  'VF 9': 'Xe doanh nhân',
  'VF Wild': 'Bán tải điện',
  'Minio Green': 'Xe dịch vụ mini',
  'Herio Green': 'Xe dịch vụ',
  'Nerio Green': 'Xe dịch vụ',
  'Limo Green': 'Xe dịch vụ cỡ lớn',
  'EC Van': 'Xe vận tải đô thị',
};

function menuDetails(product) {
  const car = carGroups.some((group) => group.items.includes(product));
  if (!car) {
    const price = product.id === 'drgnfly' ? 18690000 : product.price * 1000000;
    return /* HTML */ `<span
      >Từ ${new Intl.NumberFormat('vi-VN').format(price)} VNĐ</span
    >`;
  }
  const seats =
    product.name === 'VF 9'
      ? '7 chỗ'
      : product.stats.find(([label]) => label === 'Số chỗ ngồi')?.[1] || '';
  return /* HTML */ `<span>${seats}</span
    ><span data-i18n-compact>${carDescriptions[product.name] || ''}</span>`;
}
// Khung sidebar + danh sách sản phẩm dựa trên DOM/header shop chính thức.
// Chưa đối chiếu được với trang chủ production.

function megaContent(menu, index) {
  const groups = menu.groups.filter(
    (g) => g.name !== 'Công cụ hỗ trợ khách hàng',
  );
  const tools = menu.groups.find((g) => g.name === 'Công cụ hỗ trợ khách hàng');
  const knownProducts = [...carGroups, ...scooterGroups].flatMap(
    (g) => g.items,
  );
  const content = tabsMarkup(
    'mega-' + index,
    groups.map((group) => ({
      title: group.name,
      content: /* HTML */ `<div class="mega-product-grid">
        ${group.items
          .map((item) => {
            const name =
              item.name === 'Feliz 2025'
                ? 'Feliz'
                : item.name === 'ZGoo'
                  ? 'Zgoo'
                  : item.name;
            const p = knownProducts.find((p) => p.name === name);
            const archive = extendedProducts.find(
              (product) => product.title === item.name && product.cardImage,
            );
            const image = p?.image || archive?.cardImage;
            const url = resolveRoute(item.url),
              external = new URL(url, location.href).origin !== location.origin;
            return /* HTML */ `<a
              class="mega-product-card ${image ? '' : 'mega-text-card'}"
              href="${url}"
              ${external ? 'target="_blank" rel="noopener noreferrer" title="Trang chính thức, tab mới"' : ''}
              >${image ? /* HTML */ `<img src="${localURL(image)}" alt="" width="340" height="180" loading="lazy" />` : ''}<strong data-i18n-compact>${item.name}${external ? ' ↗' : ''}</strong>${p ? menuDetails(p) : ''}</a
            >`;
          })
          .join('')}
      </div>`,
    })),
  );
  return /* HTML */ `<div class="mega-body ${tools ? 'has-tools' : ''}">
    ${content}${
      tools
        ? /* HTML */ `<aside class="mega-tools">
            <h3>Công cụ hỗ trợ khách hàng</h3>
            ${tools.items.map((item) => referenceLink(item, true)).join('')}
          </aside>`
        : ''
    }
  </div>`;
}

export function homeMenuMarkup() {
  return homeMenus
    .map((menu, i) =>
      menu.url
        ? /* HTML */ `<div class="nav-item nav-direct">
            ${referenceLink(menu, true)}
          </div>`
        : /* HTML */ `<div class="nav-item">
            <button
              type="button"
              class="nav-trigger"
              data-i18n-compact
              aria-expanded="false"
              aria-controls="menu-${i}"
            >
              ${menu.name}
              <span class="nav-chevron" aria-hidden="true"
                ><svg
                  class="nav-chevron-icon"
                  viewBox="0 0 12 12"
                  width="11"
                  height="11"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M2.5 4.25 6 7.75l3.5-3.5" /></svg
              ></span>
            </button>
            <div class="mega-menu" id="menu-${i}" hidden>
              ${megaContent(menu, i)}
            </div>
          </div>`,
    )
    .join('');
}

export function homeFooterMarkup() {
  return /* HTML */ `<div class="footer-grid">
      <div>
        <a
          href="${localURL('index.html')}"
          aria-label="VinFast — trang chủ mô phỏng"
          ><img
            class="footer-source-logo"
            src="${localURL('assets/home/logo-footer-v2.webp')}"
            alt="VinFast"
            width="160"
        /></a>
        <p><strong>Công ty Cổ phần VinFast Việt Nam</strong></p>
        <p>MST/MSDN: 0202357718<br />Cấp lần đầu ngày 19/06/2026.</p>
        <p>
          Khu Kinh tế Đình Vũ - Cát Hải, Đảo Cát Hải, Đặc khu Cát Hải, Thành phố
          Hải Phòng, Việt Nam.
        </p>
        <p>
          Người đại diện: Thái Thị Thanh Hải<br />Chủ tịch Hội đồng quản trị.
        </p>
      </div>
      ${footerGroups
        .map(
          (group) =>
            /* HTML */ `<div>
              <h2>${group.name}</h2>
              ${group.items.map(referenceLink).join('')}
            </div>`,
        )
        .join('')}
    </div>
    <div class="footer-contact-row">
      <div>
        <h2>Dịch vụ khách hàng</h2>
        <p><a href="tel:1900232389">1900 23 23 89 - Nhánh 1</a></p>
      </div>
      <div>
        <h2>Speak-up hotline</h2>
        ${referenceLink({ name: 'vinfast.ethicspoint.com', url: 'https://vinfast.ethicspoint.com/' })}
      </div>
      <div>
        <h2>Hệ sinh thái</h2>
        ${[
          { name: 'Vinhomes', url: 'https://vinhomes.vn' },
          { name: 'Vinmec', url: 'https://vinmec.com' },
          { name: 'Vinpearl', url: 'https://vinpearl.com' },
        ]
          .map(referenceLink)
          .join('')}
      </div>
    </div>
    <p class="footer-note">
      Bản mô phỏng học tập — không phải dịch vụ chính thức. Không nhận đặt cọc,
      không thanh toán và không gửi dữ liệu cá nhân.
    </p>`;
}
