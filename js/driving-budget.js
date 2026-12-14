import { moneyInputs, amountWords } from './money-input.js';
import { vehicleAsset } from '../data/vehicle-media.js';
import { localizeText } from './language.js';
import { products, money } from '../data/products.js';
import { vehicleSpecifications } from '../data/vehicle-specifications.js';
import { exteriorColors } from '../data/exterior-colors.js';
import { typePicker, vehicleType, fillModels } from './tool-vehicle-picker.js';
import { localURL } from './routes.js';
import { pageHeading, sourceMarkup } from './destination-shared.js';
import { plateEstimate, onRoadCost, operatingCost } from './cost-calculations.js';

const batteryPrices = {
  'flazz-max': [15300000, 10500000],
  'evo-lite': [17800000, 13200000],
  evo: [21100000, 15800000],
  'feliz-ii': [24700000, 19000000],
  kyo: [30300000, 25000000],
  viper: [34600000, 29000000],
  kinet: [43900000, 34000000],
};
const provinces =
  'An Giang|Bắc Ninh|Cà Mau|Cần Thơ|Cao Bằng|Đà Nẵng|Đắk Lắk|Điện Biên|Đồng Nai|Đồng Tháp|Gia Lai|Hà Nội|Hà Tĩnh|Hải Phòng|Hồ Chí Minh|Huế|Hưng Yên|Khánh Hòa|Lai Châu|Lâm Đồng|Lạng Sơn|Lào Cai|Nghệ An|Ninh Bình|Phú Thọ|Quảng Ngãi|Quảng Ninh|Quảng Trị|Sơn La|Tây Ninh|Thái Nguyên|Thanh Hóa|Tuyên Quang|Vĩnh Long'.split(
    '|',
  );
const pricesURL =
  'https://vinfastauto.com/vn_vi/vinfast-cong-bo-gia-xe-may-dien-thang-12-2026';
const feesURL =
  'https://xaydungchinhsach.chinhphu.vn/muc-thu-le-phi-dang-ky-xe-bien-so-xe-tu-1-1-2026-119260109175159984.htm';
const number = (name, title, value, max = 1e10, step = 'any') =>
  `<label>${title}<input type="number" name="${name}" required min="0" max="${max}" step="${step}" value="${value}"></label>`;
const row = (label, value) =>
  `<div class="budget-row"><span>${label}</span><strong>${value}</strong></div>`;
const modelMarkup =
  '<label>Dòng xe<select name="model" data-price-model></select></label>';
const batteryMarkup =
  '<label>Phương án pin<select name="battery"></select></label>';
const feeLabels = {
  plate: 'Lệ phí đăng ký biển số',
  road: 'Phí bảo trì đường bộ (1 năm)',
  inspection: 'Phí đăng kiểm',
  insurance: 'Bảo hiểm trách nhiệm dân sự (1 năm)',
  other: 'Chi phí khác',
};

const PETROL_PRESETS = {
  scooter: [
    ['', 'Tự nhập mức tiêu hao cùng phân khúc'],
    ['1.82', '50 cc · 1,82 lít/100 km'],
    ['1.85', '110 cc · 1,85 lít/100 km'],
  ],
  car: [
    ['', 'Tự nhập mức tiêu hao ô tô xăng cùng phân khúc'],
    ['6.2', 'Hatchback / Mini SUV · 6,2 lít/100 km'],
    ['7.2', 'CUV hạng B / C · 7,2 lít/100 km'],
    ['9.8', 'SUV hạng D / E · 9,8 lít/100 km'],
  ],
};

function roadFields() {
  return (
    typePicker +
    modelMarkup +
    '<label>Phiên bản<select name="variant"></select></label>' +
    '<label>Màu ngoại thất<select name="color"></select></label>' +
    batteryMarkup +
    number('price', 'Giá phiên bản tham khảo (đồng, có thể chỉnh)', 0) +
    number('paint', 'Phụ phí màu giả định (đồng)', 0) +
    '<label>Tỉnh/thành đăng ký<select name="province" required><option value="">Chọn địa phương</option>' +
    provinces.map((p) => `<option translate="no">${p}</option>`).join('') +
    '</select></label>' +
    '<label data-zone hidden><input type="checkbox" name="special"> Đăng ký tại đặc khu thuộc tỉnh/thành</label>' +
    '<details class="budget-assumptions" open><summary>Điều chỉnh giả định về phí</summary>' +
    '<p class="muted">Nhập các khoản phí bắt buộc. Chỉ nhập 0 khi khoản đó bằng 0.</p>' +
    number('registrationRate', 'Tỷ lệ trước bạ giả định (%)', 0, 100) +
    Object.entries(feeLabels)
      .map(([key, label]) => number(key, label + ' (đồng)', 0))
      .join('') +
    '</details>'
  );
}

function energyFields() {
  return (
    typePicker +
    modelMarkup +
    batteryMarkup +
    '<div data-rental hidden>' +
    number('rentPerMonth', 'Phí thuê pin giả định (đồng/tháng)', 0) +
    '<div data-swap><label>Sạc tại nhà / đổi pin <output data-share></output><input type="range" name="homeShare" min="0" max="100" value="50"></label>' +
    number('swapPerKm', 'Chi phí đổi pin bình quân giả định (đồng/km)', 0) +
    '</div></div>' +
    '<label>Thời gian sử dụng<select name="years"><option value="2">2 năm</option><option value="3" selected>3 năm</option><option value="4">4 năm</option><option value="5">5 năm</option></select></label>' +
    number('monthlyKm', 'Quãng đường mỗi tháng (km)', 1000, 20000, 1) +
    '<input aria-label="Điều chỉnh quãng đường mỗi tháng" type="range" name="kmSlider" min="0" max="20000" value="1000">' +
    '<details class="budget-assumptions"><summary>Giả định cho hai xe cùng phân khúc</summary>' +
    number('kwhPer100', 'Điện tại công tơ (kWh/100 km)', 3, 100) +
    number('electricityPrice', 'Đơn giá điện (đồng/kWh)', 3000) +
    '<label>Xe xăng đối chiếu<select name="petrolClass"></select></label>' +
    number('litresPer100', 'Xe xăng đối chiếu (lít/100 km)', 2, 100) +
    number('petrolPrice', 'Đơn giá xăng (đồng/lít)', 22000) +
    number('electricMaintenance', 'Bảo dưỡng xe điện (đồng/năm)', 0) +
    number('petrolMaintenance', 'Bảo dưỡng xe xăng (đồng/năm)', 0) +
    '</details>'
  );
}

function drawComparisonCanvas(canvas, electricTotal, petrolTotal, modelName) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const containerWidth = Math.max(260, Math.floor(canvas.parentElement.clientWidth || 560));
  const height = 112;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = containerWidth * dpr;
  canvas.height = height * dpr;
  canvas.style.height = height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const dark = document.documentElement.dataset.theme === 'dark';
  const textColor = dark ? '#e2e8f0' : '#1f2125';
  const mutedColor = dark ? '#94a3b8' : '#536271';
  const trackColor = dark ? '#1e293b' : '#e6ebf2';
  const electricColor = dark ? '#3b82f6' : '#1464f4';
  const petrolColor = dark ? '#64748b' : '#717983';

  const max = Math.max(1, electricTotal, petrolTotal);
  const items = [
    { label: `${localizeText('Xe điện')} (${modelName})`, value: electricTotal, color: electricColor },
    { label: localizeText('Xe xăng đối chiếu'), value: petrolTotal, color: petrolColor },
  ];

  ctx.clearRect(0, 0, containerWidth, height);
  ctx.font = `600 12px ${getComputedStyle(canvas.parentElement).fontFamily}`;

  items.forEach((item, index) => {
    const top = index * 54 + 6;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'left';
    ctx.fillText(item.label, 0, top + 12);

    ctx.fillStyle = mutedColor;
    ctx.textAlign = 'right';
    ctx.fillText(localizeText(money(item.value)), containerWidth, top + 12);

    const barY = top + 20;
    const barH = 18;
    const fillW = Math.max(item.value > 0 ? 6 : 0, (containerWidth * item.value) / max);

    ctx.fillStyle = trackColor;
    ctx.beginPath();
    ctx.roundRect?.(0, barY, containerWidth, barH, 6) ?? ctx.rect(0, barY, containerWidth, barH);
    ctx.fill();

    if (fillW > 0) {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.roundRect?.(0, barY, fillW, barH, 6) ?? ctx.rect(0, barY, fillW, barH);
      ctx.fill();
    }
  });
}

export function renderDrivingBudget(main, page) {
  const road = page.id === 'on-road-cost';
  const choices = products.filter(
    (p) => p.group !== 'historical' && p.id !== 'drgnfly',
  );
  const initial = choices.find(
    (p) => p.id === new URLSearchParams(location.search).get('model'),
  );
  const explanation = road
    ? 'Giá cấu hình bằng giá phiên bản cộng phụ phí màu. Tổng cộng thêm trước bạ (giá cấu hình nhân tỷ lệ nhập), biển số và các phí đã nhập. Ước tính biển số lần đầu dùng giá cấu hình làm trị giá giả định; có thể điều chỉnh theo hồ sơ.'
    : 'Quãng đường bằng km/tháng × 12 × số năm. Chi phí điện bằng km sạc tại nhà × kWh/100 km ÷ 100 × đơn giá điện, cộng km đổi pin × đồng/km, tiền thuê pin và bảo dưỡng. Xe xăng dùng cùng quãng đường, mức tiêu hao và đơn giá xăng. Ước tính CO₂ giảm phát thải tính theo hệ số tham chiếu 2,31 kg CO₂/lít xăng.';
  main.innerHTML =
    pageHeading(
      page,
      road
        ? 'Dự toán mô phỏng · Nối trực tiếp sang tính trả góp & chi phí vận hành'
        : 'So sánh chi phí vận hành ô tô điện & xe máy điện · Ước tính CO₂ giảm phát thải',
    ) +
    `<section class="container destination-tools driving-budget"><form data-cost-form><h2>Cấu hình xe</h2>
    ${road ? roadFields() : energyFields()}
    <div class="destination-inline"><button type="submit">Tính dự toán</button><button type="reset" class="button secondary">Đặt lại</button></div></form>
    <aside class="destination-result"><figure><img data-preview alt=""><figcaption></figcaption></figure>
    <h2>${road ? 'Bảng dự toán chi tiết' : 'So sánh chi phí sử dụng'}</h2>
    <div data-cost-result role="status"></div>${road ? '' : '<figure data-chart><figcaption>Biểu đồ chi phí vận hành · Xe điện (xanh), xe xăng (xám)</figcaption><canvas width="640" height="112" role="img" aria-label="So sánh tổng chi phí xe điện và xe xăng"></canvas></figure>'}
    <div class="budget-next-actions" data-next-actions hidden></div></aside></section>
    <section class="container"><h2>Cách tính và giả định</h2><p>${explanation}</p><p>${road ? 'Giá khởi tạo lấy từ danh mục hoặc bảng giá theo pin. Chưa áp dụng ưu đãi thương mại.' : 'Mức tiêu hao, đơn giá, chi phí đổi pin và bảo dưỡng đều là giả định có thể chỉnh. Hỗ trợ cả ô tô điện và xe máy điện.'}</p>
    <a data-official href="${pricesURL}">Bảng giá theo phương án pin của VinFast</a>
    ${road ? ` · <a data-official href="${feesURL}">Căn cứ dự toán biển số năm 2026</a>` : ''}</section>` +
    sourceMarkup(page, [], '07/12/2026');
  const form = main.querySelector('form');
  moneyInputs(form, ['price','paint',...Object.keys(feeLabels),'rentPerMonth','swapPerKm','electricityPrice','petrolPrice','electricMaintenance','petrolMaintenance']);
  const f = form.elements;
  const result = main.querySelector('[data-cost-result]');
  const nextActions = main.querySelector('[data-next-actions]');
  const canvas = main.querySelector('canvas');
  let product, versions, colors, estimateTotal, readyPDF;
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (road) f.price.min = 1;
  let lastChartState = null;

  function populatePetrolPresets(kind) {
    if (road || !f.petrolClass) return;
    const list = PETROL_PRESETS[kind] || PETROL_PRESETS.scooter;
    f.petrolClass.replaceChildren(
      ...list.map(([value, label]) => new Option(label, value)),
    );
  }

  function applyKindDefaults(kind) {
    if (road) return;
    populatePetrolPresets(kind);
    if (kind === 'car') {
      f.kwhPer100.value = 15;
      f.litresPer100.value = 7.2;
    } else {
      f.kwhPer100.value = 3;
      f.litresPer100.value = 2;
    }
  }

  function initialize() {
    f.vehicleType.value = initial
      ? vehicleType(initial)
      : road
        ? 'car'
        : 'scooter';
    if (!road) applyKindDefaults(f.vehicleType.value);
    loadModels(initial?.id);
  }
  function loadModels(selected) {
    fillModels(f.model, choices, f.vehicleType.value, {
      selected,
    });
    configure();
  }
  function configure() {
    product = choices.find((p) => p.id === f.model.value);
    const key = product.detailPath || product.id;
    versions = vehicleSpecifications.find((m) => m.id === key)?.variants || [];
    colors = exteriorColors[key]?.colors || [];
    if (road) {
      f.variant.replaceChildren(
        ...versions.map((v, i) => new Option(v.name, i)),
      );
      f.color.replaceChildren(
        new Option('Ảnh phiên bản', ''),
        ...colors.map((c, i) => new Option(c.name, i)),
      );
      for (const name of [
        'road',
        'inspection',
        'insurance',
        'other',
        'registrationRate',
        'paint',
      ]) {
        f[name].disabled =
          ['road', 'inspection'].includes(name) &&
          vehicleType(product) === 'scooter';
        f[name].closest('label').hidden = f[name].disabled;
        f[name].value = ['road', 'inspection', 'insurance'].includes(name) && !f[name].disabled ? '' : 0;
      }
      f.registrationRate.value = vehicleType(product) === 'scooter' ? 2 : 0;
    }
    f.battery.replaceChildren(
      new Option(
        batteryPrices[product.id] ? 'Mua kèm pin' : 'Cấu hình tham chiếu',
        'included',
      ),
    );
    if (batteryPrices[product.id])
      f.battery.add(new Option('Thuê pin', 'rent'));
    f.battery.disabled = f.battery.length === 1;
    if (road) setPrice();
    else {
      f.rentPerMonth.value = 0;
      f.swapPerKm.value = 0;
      f.homeShare.value = 50;
    }
    update();
  }
  function setPrice() {
    const variant = versions[f.variant.value];
    f.price.value =
      batteryPrices[product.id]?.[f.battery.value === 'rent' ? 1 : 0] ??
      (variant ? variant.price : product.price) ??
      '';
    f.price.placeholder = 'Chưa có giá phiên bản, hãy nhập giá giả định';
    setPlate();
  }
  function setPlate() {
    const zone = ['Hà Nội', 'Hồ Chí Minh'].includes(f.province.value);
    form.querySelector('[data-zone]').hidden = !zone;
    if (!zone) f.special.checked = false;
    f.plate.value = f.province.value ? plateEstimate(
      product,
      Number(f.price.value) + Number(f.paint.value),
      f.province.value,
      f.special.checked,
    ) : '';
  }
  function update() {
    readyPDF = undefined;
    const variant = road && versions[f.variant.value];
    const color = road && colors[f.color.value];
    const image = main.querySelector('[data-preview]');
    const path = color?.image || variant?.image || vehicleAsset(product.image);
    image.hidden = !path;
    if (!path) image.removeAttribute('src');
    else if (image.src !== localURL(path)) image.src = localURL(path);
    image.alt = product.name;
    main.querySelector('figcaption').textContent = [
      product.name,
      variant?.name,
      color?.name,
      color && !color.image ? 'Ảnh phiên bản tham khảo' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    if (!road) {
      const renting = f.battery.value === 'rent';
      const swapping = renting && Boolean(batteryPrices[product.id]);
      form.querySelector('[data-rental]').hidden = !renting;
      form.querySelector('[data-swap]').hidden = !swapping;
      f.rentPerMonth.disabled = !renting;
      f.homeShare.disabled = f.swapPerKm.disabled = !swapping;
      form.querySelector('[data-share]').value =
        f.homeShare.value + '% / ' + (100 - f.homeShare.value) + '%';
    }
    if (road) f.paint.max = Math.min(999999999999, 1e12 - Number(f.price.value));
    if (!form.checkValidity()) {
      result.textContent =
        road && !f.province.value
          ? 'Chọn tỉnh/thành để ước tính phí biển số.'
          : road && !f.price.value
          ? 'Chưa có giá phiên bản. Nhập giá giả định để tính dự toán.'
          : 'Kiểm tra các giá trị đã nhập để xem dự toán.';
      if (canvas) canvas.parentElement.hidden = true;
      nextActions.hidden = true;
      lastChartState = null;
      return;
    }
    const values = Object.fromEntries(
      [...new FormData(form)].map(([k, v]) => [k, Number(v)]),
    );
    if (road) {
      const price = values.price + values.paint;
      const fees = {
        ...values,
        price,
        road: f.road.disabled ? 0 : values.road,
        inspection: f.inspection.disabled ? 0 : values.inspection,
      };
      const { registration, total } = onRoadCost(fees);
      estimateTotal = total;
      const expanded = result.querySelector('details')?.open;
      result.innerHTML =
        row('Giá phiên bản', money(values.price)) +
        row('Phụ phí màu', money(values.paint)) +
        row('Giá xe sau ưu đãi (chưa áp dụng ưu đãi)', money(price)) +
        `<details ${expanded ? 'open' : ''}><summary class="budget-fee-heading"><span>Phí theo quy định Nhà nước</span><strong>${money(total - price - values.other)}</strong><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></summary>` +
        row('Lệ phí trước bạ', money(registration)) +
        Object.entries(feeLabels)
          .filter(([k]) => k !== 'other' && !f[k].disabled)
          .map(([k, l]) => row(l, money(fees[k])))
          .join('') +
        '</details>' +
        row('Chi phí khác', money(values.other)) +
        row('Tổng dự toán lăn bánh', money(total));

      const installmentParams = new URLSearchParams({
        model: product.id,
        price: String(Math.round(total)),
        from: 'on-road-cost',
      });
      nextActions.hidden = false;
      nextActions.innerHTML = `
        <a class="button" href="${localURL('pages/installment.html?' + installmentParams)}">Tính trả góp từ tổng lăn bánh →</a>
        <a class="button secondary" href="${localURL('pages/operating-cost.html?model=' + encodeURIComponent(product.id))}">Tính chi phí sử dụng</a>
        <button type="button" class="button secondary" data-print-budget>Tải dự toán PDF</button>
      `;
    } else {
      const { distance, electricTotal, petrolTotal, difference } =
        operatingCost(values);
      const percent = petrolTotal
        ? ((Math.abs(difference) / petrolTotal) * 100).toLocaleString('vi-VN', {
            maximumFractionDigits: 1,
          }) + '%'
        : 'chưa có mức xăng làm cơ sở';
      const co2Kg = Math.round(((distance / 100) * values.litresPer100) * 2.31);
      const trees = Math.max(0, Math.round(co2Kg / 21));
      result.innerHTML =
        row('Xe điện · ' + product.name, money(electricTotal)) +
        row('Xe xăng cùng phân khúc (giả định)', money(petrolTotal)) +
        row(
          difference >= 0 ? 'Tiết kiệm' : 'Xe điện cao hơn',
          money(Math.abs(difference)) + ' · ' + percent,
        ) +
        (co2Kg > 0
          ? `<div class="budget-co2-pill">Ước tính giảm phát thải trực tiếp: <strong>${new Intl.NumberFormat('vi-VN').format(co2Kg)} kg CO₂</strong> (~${new Intl.NumberFormat('vi-VN').format(trees)} cây xanh hấp thụ/năm)</div>`
          : '');
      if (
        f.battery.value === 'rent' &&
        (!values.rentPerMonth || (values.homeShare < 100 && !values.swapPerKm))
      ) {
        result.insertAdjacentHTML(
          'beforeend',
          '<small>Phí thuê hoặc đổi pin đang bằng 0 trong giả định. Nhập mức phí theo hợp đồng để so sánh sát hơn.</small>',
        );
      }
      canvas.parentElement.hidden = false;
      lastChartState = { electricTotal, petrolTotal, modelName: product.name };
      drawComparisonCanvas(canvas, electricTotal, petrolTotal, product.name);
      canvas.setAttribute(
        'aria-label',
        'Xe điện ' + money(electricTotal) + ', xe xăng ' + money(petrolTotal),
      );
      nextActions.hidden = false;
      nextActions.innerHTML = `
        <a class="button" href="${localURL('pages/on-road-cost.html?model=' + encodeURIComponent(product.id))}">Dự toán lăn bánh ${product.name} →</a>
        <a class="button secondary" href="${localURL('pages/installment.html?model=' + encodeURIComponent(product.id))}">Tính trả góp</a>
        <button type="button" class="button secondary" data-print-budget>In / Lưu PDF</button>
      `;
    }
  }

  nextActions.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-print-budget]');
    if (!button) return;
    if (!road) return window.print();
    if (!form.reportValidity() || !Number.isFinite(estimateTotal)) return;
    if (readyPDF) {
      const { file, download, preview } = readyPDF;
      try {
        if (!preview && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file] });
          return;
        }
      } catch (error) {
        if (error.name === 'AbortError') return;
        button.textContent = localizeText('Mở PDF để lưu');
        readyPDF = { file, download, preview: true };
        return;
      }
      download(file, appleMobile);
      return;
    }
    const lang = document.documentElement.lang || 'vi';
    const selected = field => field.selectedOptions[0]?.textContent || '—';
    const preview = main.querySelector('[data-preview]');
    const fallback = vehicleAsset(product.image);
    const data = {
      title: localizeText('Dự toán lăn bánh'),
      date: new Date().toLocaleDateString(lang),
      model: product.name,
      images: [preview.getAttribute('src'), fallback && localURL(fallback)],
      configuration: [selected(f.variant), selected(f.color), selected(f.battery)],
      place: localizeText('Tỉnh/thành đăng ký') + ' · ' + selected(f.province) +
        (f.special.checked ? ' · ' + localizeText('Đăng ký tại đặc khu thuộc tỉnh/thành') : ''),
      rows: [...result.querySelectorAll('.budget-row, .budget-fee-heading')].map(el => [
        el.querySelector('span').textContent, el.querySelector('strong').textContent,
        el.parentElement.tagName === 'DETAILS' && el.tagName !== 'SUMMARY',
      ]),
      words: amountWords(Math.round(estimateTotal), lang),
      note: localizeText('Mô phỏng học tập. Đây không phải báo giá chính thức của VinFast.'),
    };
    button.disabled = true;
    try {
      const { createEstimateFile, downloadEstimateFile } = await import('./estimate-pdf.js');
      const file = await createEstimateFile(data, localURL('assets/fonts/Mulish.ttf'));
      if (!button.isConnected) return;
      if (appleMobile || navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        readyPDF = { file, download: downloadEstimateFile };
        button.textContent = localizeText(navigator.canShare?.({ files: [file] }) ? 'Chia sẻ hoặc lưu PDF' : 'Mở PDF để lưu');
      } else downloadEstimateFile(file);
    } catch {
      button.textContent = localizeText('Không thể tạo PDF. Thử lại');
    } finally {
      button.disabled = false;
    }
  });

  if (canvas) {
    const redraw = () => {
      if (lastChartState && !canvas.parentElement.hidden) {
        drawComparisonCanvas(
          canvas,
          lastChartState.electricTotal,
          lastChartState.petrolTotal,
          lastChartState.modelName,
        );
      }
    };
    new ResizeObserver(redraw).observe(canvas.parentElement);
    window.addEventListener('themechange', redraw);
    window.addEventListener('site-language-change', redraw);
  }

  form.addEventListener('input', ({ target }) => {
    if (target.tagName === 'SELECT') return;
    if (road && ['province', 'special', 'paint', 'price'].includes(target.name))
      setPlate();
    if (target === f.litresPer100) f.petrolClass.value = '';
    if (target === f.kmSlider) f.monthlyKm.value = target.value;
    if (target === f.monthlyKm && target.validity.valid)
      f.kmSlider.value = target.value;
    update();
  });
  form.addEventListener('change', ({ target }) => {
    if (target.tagName !== 'SELECT') return;
    if (target === f.vehicleType) {
      if (!road) applyKindDefaults(f.vehicleType.value);
      return loadModels();
    }
    if (target === f.model) return configure();
    if (target === f.petrolClass && target.value)
      f.litresPer100.value = target.value;
    if (road && target === f.variant) {
      f.color.value = '';
      f.paint.value = 0;
    }
    if (road && target === f.color) f.paint.value = 0;
    if (road && [f.variant, f.battery].includes(target)) setPrice();
    if (road && [f.color, f.province].includes(target)) setPlate();
    update();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    update();
  });
  form.addEventListener('reset', () => queueMicrotask(initialize));
  initialize();
}
