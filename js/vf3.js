import { tabsMarkup } from './components.js';
import { localURL } from './routes.js';
import { createSwipe } from './swipe.js';

const image = (name, alt, lazy = true) =>
  /* HTML */ `<img
    src="${localURL('assets/vf3/' + name + '.webp')}"
    alt="${alt}"
    ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'}
    width="2400"
    height="1400"
  />`;

export function renderVF3(main) {
  document.title = 'VF 3 — VinFast mô phỏng';
  const versions = [
    { id: 'eco', name: 'Eco', price: '285.000.000 VNĐ' },
    { id: 'plus', name: 'Plus', price: '296.000.000 VNĐ' },
  ];
  const gallery = [
    ['rear', 'VF 3 vàng nhìn từ phía sau'],
    ['front', 'VF 3 đỏ trong đô thị'],
    ['city', 'VF 3 vàng nhìn phía trước'],
    ['road', 'VF 3 vàng trên phố'],
  ];
  main.innerHTML = /* HTML */ `<section class="vf3-hero">
      ${image('hero', 'VF 3 trên cao tốc', false)}
      <div>
        <h1>VF 3</h1>
        <p>Xe điện đô thị · 4 chỗ</p>
        <a class="button" href="#vf3-versions">Khám phá phiên bản</a>
      </div>
    </section>
    <section class="container vf3-center" id="vf3-versions">
      <h2>Xe nhỏ - Giá trị lớn</h2>
      <div class="choice-row">
        <button data-vf3-version="eco" aria-pressed="true">VF 3 Eco</button
        ><button data-vf3-version="plus" aria-pressed="false">VF 3 Plus</button>
      </div>
      <div data-vf3-scenes>
        ${versions
          .map(
            (version) =>
              /* HTML */ `<div class="vf3-version-scene">
                <div data-version-image>
                  ${image(version.id, `VF 3 ${version.name}`)}
                </div>
                <dl class="specs">
                  <div>
                    <dt>Quãng đường NEDC</dt>
                    <dd>215 km</dd>
                  </div>
                  <div>
                    <dt>Sạc 10–70%</dt>
                    <dd>36 phút</dd>
                  </div>
                  <div>
                    <dt>Bảo hành xe</dt>
                    <dd>7 năm / 160.000 km*</dd>
                  </div>
                </dl>
                <p class="price" data-version-price>${version.price}</p>
              </div>`,
          )
          .join('')}
      </div>
      <p class="visually-hidden" data-vf3-status role="status"></p>
      <p class="muted">
        *Tùy điều kiện đến trước. Giá tham chiếu, không phải báo giá.
      </p>
      <button data-demo-purchase>Đặt cọc — mô phỏng</button>
    </section>
    <section class="vf3-colour container vf3-center">
      <h2>Màu sắc VF 3</h2>
      ${image('white', 'VF 3 Infinity Blanc')}
      <p>Infinity Blanc</p>
    </section>
    <section class="container vf3-center">
      <h2>Thiết kế đô thị</h2>
      <div class="vf3-gallery" data-slider aria-label="Ngoại thất VF 3">
        ${gallery.map(([name, alt], i) => /* HTML */ `<div data-slide ${i ? 'hidden' : ''}>${image(name, alt)}</div>`).join('')}
        <div class="slider-controls">
          <button data-prev aria-label="Ảnh trước">←</button
          >${gallery.map((_, i) => /* HTML */ `<button data-slide-to="${i}" aria-label="Ảnh ${i + 1}" aria-pressed="${!i}">${i + 1}</button>`).join('')}<button
            data-next
            aria-label="Ảnh tiếp theo"
          >
            →</button
          ><span data-slide-status role="status"></span>
        </div>
      </div>
    </section>
    <section class="vf3-wide">
      ${image('outdoors', 'VF 3 trong không gian ngoài trời')}
      <div class="container vf3-center">
        <dl class="specs">
          <div>
            <dt>Bán kính quay</dt>
            <dd>4,5 m</dd>
          </div>
          <div>
            <dt>Chiều dài cơ sở</dt>
            <dd>2.075 mm</dd>
          </div>
          <div>
            <dt>La-zăng</dt>
            <dd>16 inch</dd>
          </div>
        </dl>
      </div>
    </section>
    <section class="container vf3-center">
      <h2>Không gian nội thất</h2>
      ${image('interior', 'Khoang lái VF 3')}
    </section>
    <section class="container" id="vf3-specifications">
      <h2>Thông số kỹ thuật</h2>
      ${tabsMarkup('vf3-specs', [
        {
          title: 'Kích thước',
          content: table([
            ['Dài × Rộng × Cao', '3.190 × 1.679 × 1.652 mm'],
            ['Số chỗ', '4'],
            ['Mô-men xoắn', '110 Nm'],
          ]),
        },
        {
          title: 'Pin & Sạc',
          content: table([
            ['Quãng đường NEDC', '215 km'],
            ['Sạc 10–70%', '36 phút'],
            ['Sạc DC tối đa', '24 kW'],
          ]),
        },
        {
          title: 'Trang bị',
          content: table([
            ['HSA / ABS', 'Có'],
            ['Cảm biến đỗ xe', 'Phía sau'],
            ['Túi khí', '1'],
            ['Màn hình', '10 inch'],
          ]),
        },
      ])}
      <p class="muted">
        Quãng đường thực tế phụ thuộc điều kiện vận hành.
      </p>
    </section>
    <section class="container vf3-center">
      <h2>Hệ sinh thái toàn diện</h2>
      <img
        src="${localURL('assets/home/hinh-anh-he-sinh-thai-toan-dien-desktop-0210.webp')}"
        alt="Hệ sinh thái VinFast"
        width="960"
        height="960"
        loading="lazy"
        class="vf3-ecosystem"
      /><a class="button secondary" href="${localURL('pages/battery.html')}"
        >Pin và trạm sạc</a
      >
    </section>
    <section class="container vf3-center">
      <h2>VF 3</h2>
      <a class="button" href="${localURL('pages/test-drive.html?model=vf3')}"
        >Đăng ký lái thử — mô phỏng</a
      >
      <p class="muted">
        Không thu thập thông tin liên hệ hoặc xử lý giao dịch.
      </p>
    </section>
    <dialog id="vf3-purchase">
      <h2>Đặt cọc mô phỏng</h2>
      <p>Không tạo đơn hàng, không thanh toán và không gửi dữ liệu.</p>
      <button data-close-purchase>Đóng</button>
    </dialog>`;
  const viewport = main.querySelector('[data-vf3-scenes]');
  const scenes = [...viewport.children];
  const buttons = [...main.querySelectorAll('[data-vf3-version]')];
  const carousel = createSwipe(viewport, scenes, (index) => {
    main.querySelector('#vf3-version-image')?.removeAttribute('id');
    main.querySelector('#vf3-price')?.removeAttribute('id');
    scenes[index].querySelector('[data-version-image]').id =
      'vf3-version-image';
    scenes[index].querySelector('[data-version-price]').id = 'vf3-price';
    buttons.forEach((button, i) =>
      button.setAttribute('aria-pressed', String(i === index)),
    );
    main.querySelector('[data-vf3-status]').textContent =
      `VF 3 ${versions[index].name} · ${versions[index].price}`;
  });
  buttons.forEach((button, i) =>
    button.addEventListener('click', () => carousel.go(i)),
  );
  const modal = main.querySelector('#vf3-purchase');
  main
    .querySelector('[data-demo-purchase]')
    .addEventListener('click', () => modal.showModal());
  main
    .querySelector('[data-close-purchase]')
    .addEventListener('click', () => modal.close());
}

function table(rows) {
  return /* HTML */ `<table>
    <tbody>
      ${rows
        .map(
          ([label, value]) =>
            /* HTML */ `<tr>
              <th scope="row">${label}</th>
              <td>${value}</td>
            </tr>`,
        )
        .join('')}
    </tbody>
  </table>`;
}
