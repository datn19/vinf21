import { illustratedPanel, initInfoMedia, serviceLinks } from './info-panels.js';
import { initHorizontalScroll } from './swipe.js';
import { initSubpageMotion } from './motion.js';
import { localizeLinks, siteRoot } from './routes.js';
import { mountNavigation, prefix, pageURL } from './navigation.js';
import {
  initTabs,
  initAccordions,
  initSlider,
  tabsMarkup,
  accordionMarkup,
} from './components.js';
import { initFavoriteButtons } from './favorite-store.js';
import { photoFallbacks } from '../data/lineup-additions.js';

if (photoFallbacks.size) {
  document.addEventListener('error', ({ target }) => {
    if (!(target instanceof HTMLImageElement) || !target.src.startsWith(siteRoot.href)) return;
    const fallback = photoFallbacks.get(target.src.slice(siteRoot.href.length));
    if (fallback) target.src = fallback;
  }, true);
}

mountNavigation();
const main = document.querySelector('main');
const sourceLink = (url) =>
  /* HTML */ `<a
    data-official
    href="${url}"
    target="_blank"
    rel="noopener noreferrer"
    >Trang tham chiếu chính thức ↗</a
  >`;

function warranty() {
  main.innerHTML = /* HTML */ `<section class="page-heading">
      <div class="container">
        <p class="eyebrow">Dịch vụ hậu mãi · Ô tô điện</p>
        <h1>Chính sách bảo hành</h1>
        <p>
          Bản tóm tắt phục vụ đồ án. Điều kiện chính thức cần xem tại nguồn.
        </p>
      </div>
    </section>
    <div class="container service-cover"><img src="${prefix}assets/home/showcase-bh-1.webp" alt="Chính sách bảo hành ô tô"></div>
    <div class="container article-layout">
      <nav aria-label="Mục lục">
        <a href="#scope">Phạm vi</a><a href="#period">Thời hạn</a
        ><a href="#questions">Câu hỏi thường gặp</a>
      </nav>
      <article>
        <section id="scope">
          <h2>Phạm vi bảo hành</h2>
          <p>
            Trang chính thức trình bày phạm vi lỗi phần mềm, linh kiện và lắp
            ráp, kèm yêu cầu sử dụng và bảo dưỡng đúng cách. Việc áp dụng phụ
            thuộc điều kiện và các trường hợp loại trừ.
          </p>
        </section>
        <section id="period">
          <h2>Thời hạn tham chiếu cho VF 6</h2>
          <p>
            Ở điều kiện sử dụng tiêu chuẩn: 7 năm hoặc 160.000 km, tùy điều kiện
            nào đến trước. Đây không phải toàn bộ chính sách cho mọi loại xe và
            mục đích sử dụng.
          </p>
          <a href="${pageURL('product', '?id=vf6')}">Xem VF 6</a>
        </section>
        <section id="questions">
          <h2>Câu hỏi thường gặp</h2>
          <a href="${pageURL('car-documents')}">Tra cứu sổ bảo hành ô tô</a>
          ${accordionMarkup('warranty-book', 'Tra cứu sổ bảo hành', '<p>Trang tham chiếu cho biết VinFast sử dụng sổ bảo hành điện tử. Khách hàng được đại lý hướng dẫn khi bàn giao xe.</p>')}${accordionMarkup('warranty-conditions', 'Thời hạn theo mẫu xe', '<p>Không. Mẫu xe và mục đích sử dụng có thể có điều kiện khác nhau. Hãy xem toàn bộ chính sách tại nguồn chính thức.</p>')}
        </section>
        ${sourceLink('https://vinfastauto.com/vn_vi/chinh-sach-bao-hanh-oto')}
      </article>
    </div>`;
}

function battery() {
  main.innerHTML = /* HTML */ `<section class="page-heading">
      <div class="container">
        <p class="eyebrow">Pin và trạm sạc</p>
        <h1>Pin ô tô điện</h1>
        <p>Tra cứu hợp đồng pin, thiết bị sạc và địa điểm sạc.</p>
      </div>
    </section>
    <section class="container narrow">
      <aside class="info">
        <h2>Thông báo dịch vụ</h2>
        <p>
          Theo trang tham chiếu, dịch vụ thuê pin ô tô ngừng cung cấp mới từ
          01/03/2025; chương trình chuyển thuê sang mua ngừng hỗ trợ từ
          01/05/2026. Khách hàng hiện hữu và hợp đồng đang thực hiện có điều
          kiện riêng.
        </p>
      </aside>
      ${illustratedPanel('https://static-cms-prod.vinfastauto.com/oto-tram-sac-dc-250kw_0.webp', 'Trụ sạc DC 250 kW',
        `<h2>Trạm sạc công cộng</h2><p>VinFast giới thiệu trụ AC 11 kW và trụ DC 20, 30, 60, 80, 120, 150 và 250 kW. Công suất thực tế còn phụ thuộc vào xe và trạng thái pin.</p>
        <p>Kiểm tra loại cổng, biểu phí và phí sau khi kết thúc phiên sạc trước khi sử dụng.</p>
        <div class="inline-links"><a class="button" href="${pageURL('locations')}">Tìm trạm sạc</a>
        ${sourceLink('https://vinfastauto.com/vn_vi/tram-sac-oto-dien')}</div>`)}

      ${tabsMarkup('battery', [
        {
          title: 'Pin ô tô',
          content: `<h2>Thông tin pin</h2><p>Trang nguồn lưu chính sách theo dòng xe và thời điểm hợp đồng. Người đang thuê pin cần đối chiếu hồ sơ của mình; bản mô phỏng không tính phí thuê hoặc quản lý hợp đồng.</p><a href="${pageURL('car-documents')}">Tra cứu sổ bảo hành ô tô</a>`,
        },
        {
          title: 'Giải pháp sạc',
          content: `<h2>Các hình thức sạc</h2><p>Nguồn giới thiệu sạc công cộng và thiết bị sạc di động. Chọn thiết bị tương thích theo tài liệu xe; tốc độ sạc phụ thuộc xe, nguồn điện và điều kiện vận hành.</p><a href="${pageURL('locations')}">Tra cứu địa điểm và mở hệ thống bản đồ chính thức</a><p class="muted">Không hiển thị trạng thái cổng sạc trực tiếp trong bản mô phỏng.</p>`,
        },
      ])}${sourceLink('https://vinfastauto.com/vn_vi/dich-vu-pin-oto-dien')}
    </section>`;
}

const renderers = {
  vf2: () => import('./new-cars.js').then((m) => m.renderNewCar(main, 'vf2')),
  'vf8-new': () =>
    import('./new-cars.js').then((m) => m.renderNewCar(main, 'vf8-new')),
  'vf-mpv7': () =>
    import('./new-cars.js').then((m) => m.renderNewCar(main, 'vf-mpv7')),
  'vf-wild': () => import('./vf-wild.js').then((m) => m.renderWild(main)),
  vf8: () =>
    import('./large-suv.js').then((m) => m.renderLargeSUV(main, 'vf8')),
  vf9: () =>
    import('./large-suv.js').then((m) => m.renderLargeSUV(main, 'vf9')),
  vf7: () => import('./vf7.js').then((m) => m.renderVF7(main)),
  'evo-grand': () =>
    import('./evo-grand.js').then((m) => m.renderEvoGrand(main)),
  'evo-grand-premia': () =>
    import('./premia.js').then((m) => m.renderPremia(main)),
  vf5: () => import('./vf5.js').then((m) => m.renderVF5(main)),
  viper: () => import('./viper.js').then((m) => m.renderViper(main)),
  vingroup: () =>
    import('./company-pages.js').then((m) => m.renderVingroup(main)),
  'scooter-warranty': () =>
    import('./company-pages.js').then((m) => m.renderScooterWarranty(main)),
  about: () => import('./support-pages.js').then((m) => m.renderAbout(main)),
  maintenance: () =>
    import('./support-pages.js').then((m) => m.renderMaintenance(main)),
  repair: () => import('./support-pages.js').then((m) => m.renderRepair(main)),
  'scooter-battery': () =>
    import('./support-pages.js').then((m) => m.renderScooterBattery(main)),
  'service-booking': () =>
    import('./service-booking.js').then((m) => m.renderServiceBooking(main)),
  accessories: () =>
    import('./accessories.js').then((m) => m.renderAccessories(main)),
  accessory: () =>
    import('./accessories.js').then((m) => m.renderAccessory(main)),
  rescue: () => import('./rescue.js').then((m) => m.renderRescue(main)),
  vf3: () => import('./vf3.js').then((m) => m.renderVF3(main)),
  reference: () =>
    import('./reference.js').then((m) => m.renderReference(main)),
  home: () => import('./home.js').then((m) => m.renderHome(main)),
  catalog: () => import('./catalog.js').then((m) => m.renderCatalog(main)),
  'data-status': () =>
    import('./data-status.js').then((m) => m.renderDataStatus(main)),
  product: () => import('./product.js').then((m) => m.renderProduct(main)),
  'test-drive': () => import('./forms.js').then((m) => m.renderTestDrive(main)),
  warranty,
  battery,
  compare: async () => {
    main.innerHTML =
      '<section class="container"><p role="status">Đang tải bảng so sánh…</p></section>';
    try {
      const { renderCompare } = await import('./compare.js');
      renderCompare(main);
    } catch {
      main.innerHTML =
        '<section class="container"><p role="alert">Chưa tải được bảng so sánh. Vui lòng tải lại trang.</p></section>';
    }
  },
};

async function renderPage() {
  const id = document.body.dataset.page;
  const initialHash = location.hash;
  const render = Object.hasOwn(renderers, id) && renderers[id];
  if (render) await render();
  else {
    const { destinations } = await import('../data/destinations.js');
    const page = destinations.find((item) => item.id === id);
    if (page) {
      const { renderDestination } = await import('./destinations.js');
      await renderDestination(main, page);
    } else {
      main.innerHTML = /* HTML */ `<section class="container">
        <h1>404 — Không tìm thấy trang</h1>
        <a class="button" href="${prefix}index.html">Về trang chủ</a>
      </section>`;
    }
  }

  if (/^(?:(?:scooter|ebus)-)?(?:warranty|maintenance|repair|rescue|battery)$|^(?:car|scooter|ebus)-documents$/.test(id)) {
    main.insertAdjacentHTML('beforeend', serviceLinks(id));
  }
  initInfoMedia(main);
  initTabs(main);
  initAccordions(main);
  initSlider(main);
  localizeLinks();
  initHorizontalScroll(main);
  initFavoriteButtons();
  if (id !== 'home') initSubpageMotion(main);
  if (
    initialHash &&
    performance.getEntriesByType('navigation')[0]?.type === 'navigate'
  ) {
    // A lazy renderer can insert the fragment target after native navigation.
    requestAnimationFrame(() => {
      if (location.hash !== initialHash || window.scrollY !== 0) return;
      let anchor = initialHash.slice(1);
      try {
        anchor = decodeURIComponent(anchor);
      } catch {}
      const target = document.getElementById(anchor);
      if (target && target !== main && main.contains(target))
        target.scrollIntoView({ behavior: 'instant' });
    });
  }
}

export const pageReady = renderPage();

// Tải trước (Prefetch) các trang nội bộ khi người dùng rê chuột vào link
const prefetchedUrls = new Set();
document.addEventListener('pointerenter', (e) => {
  if (!(e.target instanceof Element)) return;
  const link = e.target.closest('a[href]');
  if (!link) return;
  const url = link.href;
  if (
    !url.startsWith(location.origin) ||
    url === location.href ||
    link.hasAttribute('download') ||
    prefetchedUrls.has(url)
  ) return;

  prefetchedUrls.add(url);
  const hint = document.createElement('link');
  hint.rel = 'prefetch';
  hint.href = url;
  document.head.appendChild(hint);
}, true);

