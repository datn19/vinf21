import { extendedProducts } from '../data/extended-products.js';
import { localURL } from './routes.js';
import { tabsMarkup, accordionMarkup } from './components.js';
import { specTableMarkup, imageGalleryMarkup } from './product-markup.js';
import { colorGalleryMarkup, initColorGallery } from './color-gallery.js';
import { escapeHTML, pageHeading, sourceMarkup } from './destination-shared.js';
import { money } from '../data/products.js';

const historySource = {
  title: 'Thông báo dừng kinh doanh ô tô xăng ngày 15/07/2022',
  url: 'https://vinfastauto.com/vn_vi/vinfast-chinh-thuc-dung-kinh-doanh-xe-o-to-chay-xang',
};

function showroomMarkup(model, scooter) {
  const id = encodeURIComponent(model.productId);
  const tool = (page, key = 'model') => localURL(`pages/${page}.html?${key}=${id}`);
  return `<section class="container vehicle-showroom" data-showroom>
    <div class="vehicle-showroom-heading">
      <h1>${escapeHTML(model.title)}</h1>
      <div class="vehicle-summary-price-row" data-showroom-price>
        <p class="vehicle-summary-price"><span>Giá niêm yết</span> <strong>${money(model.snapshotPrice)}</strong></p>
      </div>
      <p class="muted">${escapeHTML(model.status)}</p>
    </div>
    ${model.hero ? `<div class="vehicle-showroom-banner${model.hero.background ? ' vehicle-showroom-banner-layered' : ''}">
      ${model.hero.background ? `<img src="${localURL(model.hero.background)}" alt="" />` : ''}
      <img src="${localURL(model.hero.image)}" alt="${escapeHTML(model.title)}" fetchpriority="high" />
    </div>` : ''}
    <div class="vehicle-showroom-viewer" data-showroom-viewer>
      <div class="vehicle-still">${model.image ? `<img src="${localURL(model.image)}" alt="${escapeHTML(model.title)}"${model.hero ? '' : ' fetchpriority="high"'} />` : ''}</div>
    </div>
    <div class="destination-product-hero vehicle-showroom-details">
      <p>${escapeHTML(model.summary)}</p>
      <div data-showroom-summary></div>
      <div class="detail-links">
        <a class="button" href="#specifications">Xem thông số</a>
        <a class="button secondary" href="${tool('test-drive')}">Đăng ký lái thử mô phỏng</a>
        <a class="button secondary" href="${tool('compare', 'models')}">So sánh xe</a>
        <a class="button secondary" href="${tool(scooter ? 'buy-scooter' : 'buy-car')}">Trải nghiệm chọn xe — mô phỏng</a>
      </div>
    </div>
  </section>`;
}

export function renderDestinationProduct(main, page) {
  const model = extendedProducts.find((product) => product.id === page.id);
  const historical = page.kind === 'historical';
  const scooter = page.kind === 'scooter';
  const bus = page.id === 'ebus';
  const docs = scooter
    ? 'scooter-documents'
    : bus
      ? 'ebus-documents'
      : 'car-documents';
  const warranty = historical
    ? 'car-documents'
    : scooter
      ? 'scooter-warranty'
      : bus
        ? 'ebus-warranty'
        : 'warranty';
  const asset = (file) => localURL(`assets/extended/${page.id}/${file}`);
  const colors = !model.variantId && model.colors?.map(([name, hex, file]) => ({
    name,
    hex,
    image: asset(file),
  }));
  const related = extendedProducts
    .filter((product) => product.kind === page.kind && product.id !== page.id)
    .slice(0, 3);
  const hero = model.variantId
    ? showroomMarkup(model, scooter)
    : pageHeading(
      page,
      historical
        ? 'Hồ sơ sản phẩm lịch sử · Đã dừng kinh doanh xe mới'
        : 'Khám phá thiết kế, trang bị và thông số sản phẩm',
    ) +
    `
    <section class="container detail-intro destination-product-hero">
      <div><h2>${historical ? 'Dấu ấn sản phẩm' : 'Tổng quan'}</h2><p>${model.summary}</p>
        ${historical ? '<p class="info">VinFast thông báo dừng kinh doanh ô tô xăng từ 15/07/2022. Trang này lưu thông tin lịch sử; không cung cấp cấu hình mua xe mới hoặc đặt cọc.</p>' : '<p class="muted">Thông số theo nguồn được đối chiếu ngày 12/11/2026. Giá bán và ưu đãi xem tại nguồn chính thức.</p>'}
        <div class="detail-links">
          <a class="button" href="#specifications">Xem thông số</a>
        </div>
      </div>
      <img src="${localURL(model.gallery?.[0]?.path || model.image)}" alt="${page.title}" fetchpriority="high" />
    </section>`;
  if (model.variantId) document.title = `${page.title} — VinFast mô phỏng`;
  main.innerHTML = hero + `
    ${model.note ? `<aside class="container info"><p>${model.note}</p></aside>` : ''}
    ${colors ? `<section class="container"><h2>Ảnh màu xe trong hồ sơ</h2><p>Ảnh lưu trữ có thể thuộc các phiên bản trang bị khác nhau; đây không phải bộ cấu hình đặt mua.</p>${colorGalleryMarkup(page.id, colors)}</section>` : ''}
    ${
      model.gallery?.length
        ? `<section class="container"><h2>Hình ảnh ${page.title}</h2>${
            model.gallery.length === 1 && typeof model.gallery[0] === 'string'
              ? `<img class="destination-presentation" src="${asset(model.gallery[0])}" alt="${page.title} — hình giới thiệu chính thức" loading="lazy" />`
              : imageGalleryMarkup(
                  'Hình ảnh ' + page.title,
                  model.gallery.map((item, index) => {
                    if (typeof item !== 'string')
                      return { ...item, image: item.path ? localURL(item.path) : asset(item.file) };
                    return {
                      image: asset(item),
                      alt: `${page.title} — ${item.startsWith('interior') ? 'nội thất' : item.startsWith('exterior') ? 'ngoại thất' : 'hình ảnh sản phẩm ' + (index + 1)}`,
                    };
                  }),
                )
          }</section>`
        : ''
    }
    <section class="container" id="specifications"><h2>Thông số và trang bị</h2>
      ${tabsMarkup(page.id + '-specs', [
        { title: 'Kích thước', content: specTableMarkup(model.dimensions) },
        { title: 'Vận hành', content: specTableMarkup(model.performance) },
        ...(model.battery.length
          ? [{ title: 'Pin và sạc', content: specTableMarkup(model.battery) }]
          : []),
        { title: 'Trang bị', content: specTableMarkup(model.equipment) },
      ])}
      <p class="muted">${historical ? 'Trang bị phụ thuộc phiên bản và năm sản xuất. Thông tin lưu trữ không xác nhận tình trạng của một xe đã qua sử dụng.' : 'Quãng đường và thời gian sạc là số liệu thử nghiệm của nhà sản xuất, phụ thuộc cấu hình pin, tải trọng, điều kiện đường và thiết bị sạc. NEDC không phải quãng đường được bảo đảm trong mọi điều kiện.'}</p>
    </section>
    <section class="container"><h2>Sử dụng và chăm sóc xe</h2>
      ${accordionMarkup(page.id + '-documents', 'Chọn đúng tài liệu cho xe', `<p>Đối chiếu tên xe, phiên bản, năm sản xuất và cấu hình pin trước khi dùng tài liệu. Sổ bảo hành và hướng dẫn sử dụng có mục đích khác nhau.</p><a href="${localURL('pages/' + docs + '.html')}">Tra cứu tài liệu ${scooter ? 'xe máy điện' : bus ? 'EBus' : 'ô tô'}</a>`)}
      ${accordionMarkup(page.id + '-warranty', 'Bảo hành và dịch vụ', `<p>Phạm vi bảo hành phụ thuộc hồ sơ xe, ngày kích hoạt và điều kiện sử dụng. Hãy đối chiếu sổ bảo hành, nhất là với xe lịch sử hoặc xe sử dụng cho dịch vụ.</p><a href="${localURL('pages/' + warranty + '.html')}">Thông tin bảo hành</a> · <a href="${localURL('pages/locations.html')}">Tra cứu đơn vị dịch vụ</a>`)}
      <div class="detail-links"><a class="button secondary" href="${localURL('pages/' + docs + '.html')}">Tài liệu xe</a>
      ${historical || bus ? `<a class="button" href="${localURL('pages/service-booking.html')}">Đặt lịch dịch vụ mô phỏng</a>` : `<a class="button" href="${localURL('pages/' + (scooter ? 'buy-scooter' : 'buy-car') + '.html?model=' + page.productId)}">Trải nghiệm chọn xe — mô phỏng</a>`}
      ${model.variantId ? `<a class="button secondary" href="${localURL('pages/on-road-cost.html?model=' + page.productId)}">Dự toán chi phí lăn bánh</a>
        ${scooter ? `<a class="button secondary" href="${localURL('pages/operating-cost.html?model=' + page.productId)}">Tính chi phí sử dụng</a>` : ''}` : ''}</div>
    </section>
    ${model.faq?.length ? `<section class="container vehicle-faq"><h2>Câu hỏi thường gặp</h2>
      ${model.faq.map(([question, answer], index) => accordionMarkup(page.id + '-faq-' + index, escapeHTML(question), '<p>' + escapeHTML(answer) + '</p>')).join('')}
    </section>` : ''}
    <section class="container"><h2>Sản phẩm liên quan</h2><div class="product-grid">${related.map((product) => `<article class="product-card">${product.cardImage || product.image ? `<img src="${localURL(product.cardImage || product.image)}" alt="${product.title}" loading="lazy" />` : ''}<h3>${product.title}</h3><a class="text-link" href="${localURL('pages/' + product.id + '.html')}">Khám phá ${product.title} →</a></article>`).join('')}</div></section>
    ${sourceMarkup(page, [...(model.documents || []), ...(model.imageSources || []), ...(historical ? [historySource] : [])], model.sourceDate?.split('-').reverse().join('/'))}`;
  if (colors)
    initColorGallery(main.querySelector('[data-color-gallery]'), colors);
}
