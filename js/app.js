import { renderVF5 } from './vf5.js';
import { destinations } from '../data/destinations.js';
import { renderDestination } from './destinations.js';
import { renderViper } from './viper.js';
import { renderPremia } from './premia.js';
import { renderVF7 } from './vf7.js';
import { renderLargeSUV } from './large-suv.js';
import { renderNewCar } from './new-cars.js';
import { renderWild } from './vf-wild.js';
import { renderEvoGrand } from './evo-grand.js';
import { initHorizontalScroll } from './swipe.js';
import { renderVingroup, renderScooterWarranty } from './company-pages.js';
import {
  renderAbout,
  renderMaintenance,
  renderRepair,
  renderScooterBattery,
  renderServiceBooking,
} from './support-pages.js';
import { renderAccessories, renderAccessory } from './accessories.js';
import { renderRescue } from './rescue.js';
import { renderVF3 } from './vf3.js';
import { localizeLinks } from './routes.js';
import { renderReference } from './reference.js';
import { renderHome } from './home.js';
import { mountNavigation, prefix, pageURL } from './navigation.js';
import {
  initTabs,
  initAccordions,
  initSlider,
  tabsMarkup,
  accordionMarkup,
} from './components.js';
import { products, money } from '../data/products.js';
import { card, renderCatalog } from './catalog.js';
import { renderDataStatus } from './data-status.js';
import { renderProduct } from './product.js';
import { renderTestDrive } from './forms.js';
import { initFavoriteButtons } from './favorite-store.js';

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
          <p class="muted">
            Nội dung dưới đây được diễn giải cho đồ án; chưa xác minh hành vi
            accordion của trang gốc.
          </p>
          ${accordionMarkup('warranty-book', 'Tra cứu sổ bảo hành ở đâu?', '<p>Trang tham chiếu cho biết VinFast sử dụng sổ bảo hành điện tử. Khách hàng được đại lý hướng dẫn khi bàn giao xe.</p>')}${accordionMarkup('warranty-conditions', 'Có áp dụng cùng một thời hạn cho mọi xe không?', '<p>Không. Mẫu xe và mục đích sử dụng có thể có điều kiện khác nhau. Hãy xem toàn bộ chính sách tại nguồn chính thức.</p>')}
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
        <p>Tóm tắt nội dung tham chiếu cho đồ án.</p>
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
      <p class="muted">
        Cách trình bày bằng tabs dưới đây là bổ sung cho đồ án.
      </p>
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
  ...Object.fromEntries(
    destinations.map((page) => [page.id, () => renderDestination(main, page)]),
  ),
  vf2: () => renderNewCar(main, 'vf2'),
  'vf8-new': () => renderNewCar(main, 'vf8-new'),
  'vf-mpv7': () => renderNewCar(main, 'vf-mpv7'),
  'vf-wild': () => renderWild(main),
  vf8: () => renderLargeSUV(main, 'vf8'),
  vf9: () => renderLargeSUV(main, 'vf9'),
  vf7: () => renderVF7(main),
  'evo-grand': () => renderEvoGrand(main),
  'evo-grand-premia': () => renderPremia(main),
  vf5: () => renderVF5(main),
  viper: () => renderViper(main),
  vingroup: () => renderVingroup(main),
  'scooter-warranty': () => renderScooterWarranty(main),
  about: () => renderAbout(main),
  maintenance: () => renderMaintenance(main),
  repair: () => renderRepair(main),
  'scooter-battery': () => renderScooterBattery(main),
  'service-booking': () => renderServiceBooking(main),
  accessories: () => renderAccessories(main),
  accessory: () => renderAccessory(main),
  rescue: () => renderRescue(main),
  vf3: () => renderVF3(main),
  reference: () => renderReference(main),
  home: () => renderHome(main),
  catalog: () => renderCatalog(main),
  'data-status': () => renderDataStatus(main),
  product: () => renderProduct(main),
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
  'test-drive': () => renderTestDrive(main),
};
const render = renderers[document.body.dataset.page];
if (render) render();
else
  main.innerHTML = /* HTML */ `<section class="container">
    <h1>404 — Không tìm thấy trang</h1>
    <a class="button" href="${prefix}index.html">Về trang chủ</a>
  </section>`;
initTabs();
initAccordions();
initSlider();
localizeLinks();
initHorizontalScroll();
initFavoriteButtons();
