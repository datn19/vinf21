import {saveControls,estimateData,restoreInputs} from './saved-tools.js';
import { moneyInputs } from './money-input.js';
import { mountLoanChart } from './loan-chart.js';
import { products, money } from '../data/products.js';
import { localURL } from './routes.js';
import { loanSchedule } from './cost-calculations.js';
import { pageHeading, sourceMarkup, escapeHTML } from './destination-shared.js';

const activeProducts = () =>
  products.filter(
    (product) =>
      product.group !== 'historical' &&
      Number.isFinite(product.price) &&
      product.price > 0,
  );
const numeric = (name, label, value, max = 1e10, step = 'any') =>
  `<label>${label}<input name="${name}" type="number" min="0" max="${max}" step="${step}" value="${value}" required /></label>`;
const sampleModels = () =>
  `<label>Điền giá từ snapshot danh mục (tùy chọn)<select data-price-model><option value="">Tự nhập giá giả định</option>${activeProducts()
    .map((product) => `<option value="${product.id}">${product.name}</option>`)
    .join(
      '',
    )}</select></label><p class="muted">Giá danh mục là snapshot của đồ án, không phải báo giá hiện tại. Có thể sửa số tiền bên dưới.</p>`;
const actions =
  '<div class="destination-inline"><button class="button" type="submit">Tính dự toán</button><button class="button secondary" type="reset">Đặt lại giả định</button></div>';

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function renderCostTool(main, page) {
  if (page.id !== 'installment') {
    main.innerHTML =
      '<section class="container"><p role="status">Đang tải công cụ dự toán…</p></section>';
    try {
      const { renderDrivingBudget } = await import('./driving-budget.js');
      renderDrivingBudget(main, page);
    } catch {
      main.innerHTML =
        '<section class="container"><p role="alert">Chưa tải được công cụ dự toán. Vui lòng tải lại trang.</p></section>';
    }
    return;
  }
  const fields =
    sampleModels() +
    numeric('price', 'Giá xe giả định (đồng)', 500000000) +
    numeric('downPayment', 'Số tiền trả trước (đồng)', 150000000) +
    numeric('annualRate', 'Lãi suất cố định giả định (%/năm)', 8, 100) +
    numeric('months', 'Thời hạn (tháng)', 60, 120, '1') +
    '<label>Phương pháp tính<select name="method"><option value="annuity">Tổng trả mỗi tháng bằng nhau</option><option value="principal">Gốc trả đều, lãi trên dư nợ giảm dần</option></select></label>';
  const explanation =
    'Lãi tháng = dư nợ đầu kỳ × lãi suất năm / 12. Hai phương pháp khác nhau ở cách phân bổ gốc. Lãi suất được giữ cố định toàn kỳ; chưa gồm phí vay, bảo hiểm khoản vay, ưu đãi hoặc phạt trả trước.';
  main.innerHTML =
    pageHeading(
      page,
      'Mô phỏng học tập · Tính toán trong trình duyệt, không gửi hồ sơ hoặc tạo giao dịch',
    ) +
    `<section class="container"><aside class="info"><h2>Giả định do bạn quyết định</h2><p>Các giá trị ví dụ không phải biểu phí, lãi suất ngân hàng hay mức tiêu thụ được bảo đảm của một mẫu xe. Kết quả chỉ minh họa phép tính.</p><p class="budget-handoff-note" data-handoff-note hidden></p></aside></section>
    <section class="container destination-tools"><form data-cost-form>${fields}${actions}</form>
      <aside class="destination-result"><h2>Kết quả dự toán</h2><div data-cost-result role="status"><p>Nhập giả định và chọn “Tính dự toán”.</p></div>
      <div class="budget-next-actions">
        <button type="button" class="button secondary" data-download-schedule hidden>Tải lịch trả góp CSV</button>
        <button type="button" class="button secondary" data-print-schedule hidden>In / Lưu PDF</button>
        <a class="button secondary" data-back-onroad href="${localURL('pages/on-road-cost.html')}">← Dự toán lăn bánh</a>
      </div></aside></section>
    <section class="container"><h2>Cách tính và phạm vi</h2><p>${explanation}</p><div data-loan-chart></div><div class="destination-table" data-schedule></div></section>${sourceMarkup(page)}`;
  const form = main.querySelector('[data-cost-form]');
  moneyInputs(form, ['price','downPayment']);
  const result = main.querySelector('[data-cost-result]');
  const scheduleHost = main.querySelector('[data-schedule]');
  const exportButton = main.querySelector('[data-download-schedule]');
  const printButton = main.querySelector('[data-print-schedule]');
  const backOnRoad = main.querySelector('[data-back-onroad]');
  const handoffNote = main.querySelector('[data-handoff-note]');
  const chartHost = main.querySelector('[data-loan-chart]');
  let disposeChart;
  let schedule = null,snapshot;
  saveControls(result,'saved-estimates',()=>snapshot,{tool:'installment',refreshPrice:()=>{if(modelSelect.value){applyModelPrice(modelSelect.value);form.requestSubmit()}},restore(row){restoreInputs(form,row.inputs);form.requestSubmit()}});

  const modelSelect = form.querySelector('[data-price-model]');
  function applyModelPrice(id) {
    const product = activeProducts().find((product) => product.id === id);
    if (product) form.elements.price.value = product.price;
    if (backOnRoad) {
      backOnRoad.href = localURL(
        'pages/on-road-cost.html' +
          (id ? '?model=' + encodeURIComponent(id) : ''),
      );
    }
  }
  const urlParams = new URLSearchParams(location.search);
  const incomingPrice = Number(urlParams.get('price'));
  const fromOnRoad = urlParams.get('from') === 'on-road-cost';
  if (modelSelect) {
    const model = urlParams.get('model');
    if (
      model &&
      [...modelSelect.options].some((option) => option.value === model)
    ) {
      modelSelect.value = model;
      applyModelPrice(model);
    }
    modelSelect.addEventListener('change', () =>
      applyModelPrice(modelSelect.value),
    );
  }
  if (Number.isFinite(incomingPrice) && incomingPrice > 0) {
    const rounded = Math.round(incomingPrice);
    form.elements.price.value = rounded;
    form.elements.downPayment.value = Math.round(rounded * 0.2);
    if (fromOnRoad && handoffNote) {
      handoffNote.hidden = false;
      handoffNote.textContent = `Đã nhận tổng dự toán lăn bánh (${money(rounded)}) từ công cụ Lăn bánh và điền sẵn trả trước 20%. Bạn có thể chỉnh lại giả định bên dưới.`;
    }
  }
  function clearResult() {
    result.textContent =
      'Giả định đã thay đổi. Chọn “Tính dự toán” để cập nhật.';
    disposeChart?.();
    disposeChart = undefined;
    chartHost.replaceChildren();
    scheduleHost.replaceChildren();
    exportButton.hidden = true;
    printButton.hidden = true;
    schedule = null;snapshot=undefined;
  }
  form.addEventListener('input', clearResult);
  form.addEventListener('change', clearResult);
  form.addEventListener('reset', () => setTimeout(clearResult, 0));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(
      [...new FormData(form)].map(([key, value]) => [
        key,
        key === 'method' ? value : Number(value),
      ]),
    );
    try {
      const calculated = loanSchedule(values);
      const {principal,totalInterest,total}=calculated;
      snapshot=estimateData(form,'installment',{principal,totalInterest,total,includingDownPayment:total+values.downPayment});

      disposeChart?.();
      schedule = calculated.schedule;
      chartHost.innerHTML = `<figure class="destination-loan-chart">
          <figcaption>Gốc và lãi từng kỳ (đồng)</figcaption>
          <p><span class="loan-principal">Gốc</span> <span class="loan-interest">Lãi</span></p>
          <canvas role="img" aria-label="Biểu đồ cột chồng gốc và lãi. Số liệu chi tiết trong bảng lịch trả góp bên dưới.">Xem số liệu trong bảng lịch trả góp bên dưới.</canvas>
        </figure>`;
      disposeChart = mountLoanChart(
        chartHost.querySelector('figure'),
        schedule,
      );
      result.innerHTML = `<p>Tiền vay: <strong>${money(calculated.principal)}</strong></p><p>Tổng lãi: ${money(calculated.totalInterest)}</p><p>Tổng gốc và lãi: <strong>${money(calculated.total)}</strong></p><p>Tổng gồm trả trước: ${money(calculated.total + values.downPayment)}</p><p>Kỳ đầu / kỳ cuối: ${money(schedule[0].payment)} / ${money(schedule.at(-1).payment)}</p>`;
      scheduleHost.innerHTML = `<h3 id="loan-table-heading">Lịch trả góp minh họa</h3><table aria-labelledby="loan-table-heading"><thead><tr><th scope="col">Tháng</th><th scope="col">Dư nợ đầu kỳ</th><th scope="col">Gốc</th><th scope="col">Lãi</th><th scope="col">Thanh toán</th><th scope="col">Dư nợ cuối kỳ</th></tr></thead><tbody>${schedule.map((row) => `<tr><th scope="row">${row.month}</th>${['opening', 'principal', 'interest', 'payment', 'balance'].map((key) => `<td>${money(row[key])}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row" colspan="2">Tổng các kỳ</th><td>${money(calculated.principal)}</td><td>${money(calculated.totalInterest)}</td><td>${money(calculated.total)}</td><td>${money(schedule.at(-1).balance)}</td></tr></tfoot></table><p class="muted">Hiển thị làm tròn đến đồng; phép tính nội bộ dùng độ chính xác đầy đủ.</p>`;
      exportButton.hidden = false;
      printButton.hidden = false;
    } catch (error) {
      clearResult();
      result.textContent = error.message;
    }
  });
  printButton.addEventListener('click', () => window.print());
  if (fromOnRoad && Number.isFinite(incomingPrice) && incomingPrice > 0) {
    form.requestSubmit();
  }
  exportButton.addEventListener('click', () => {
    if (!schedule) return;
    const rows = schedule.map((row) =>
      [
        row.month,
        row.opening,
        row.principal,
        row.interest,
        row.payment,
        row.balance,
      ]
        .map((value) => Math.round(value))
        .join(','),
    );
    download(
      'lich-tra-gop-mo-phong.csv',
      '\ufeffThang,Du no dau ky,Goc,Lai,Thanh toan,Du no cuoi ky\r\n' +
        rows.join('\r\n'),
      'text/csv;charset=utf-8',
    );
  });
}

export async function renderShopSimulation(main,page){return (await import('./shop.js')).shop(main,page)}
