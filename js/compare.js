import { typePicker, fillModels, vehicleType } from './tool-vehicle-picker.js';
import { products, money } from '../data/products.js';
import {
  vehicleSpecifications,
  getSpecificationFields,
  specificationGroupOrder,
} from '../data/vehicle-specifications.js';
import { escapeHTML as esc } from './destination-shared.js';
import { localURL } from './routes.js';

const missing = 'Chưa có dữ liệu';

function selectedVariant(select, model) {
  const index = model.variants.findIndex(
    (variant) => variant.id === select.value,
  );
  return Math.max(0, index);
}

function metricDirection(label) {
  if (/giá tham chiếu|thời gian sạc|tăng tốc/i.test(label)) return 'min';
  if (
    /quãng đường|phạm vi|nedc|wltp|công suất|mô-men|dung lượng pin|cốp|tốc độ tối đa|khoảng sáng gầm|tải trọng/i.test(
      label,
    )
  )
    return 'max';
  return null;
}

function parseComparableNumber(raw, label) {
  if (raw == null || raw === missing) return null;
  const text = String(raw).trim();
  if (!text || /chưa|theo cấu hình|đang cập nhật/i.test(text)) return null;
  if (/giá tham chiếu/i.test(label)) {
    const digits = text.replace(/[^\d]/g, '');
    return digits ? Number(digits) : null;
  }
  const normalized = text.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.');
  const match = normalized.match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function bestIndexes(label, values) {
  const dir = metricDirection(label);
  if (!dir) return new Set();
  const nums = values.map((v) => parseComparableNumber(v, label));
  const valid = nums.filter((n) => Number.isFinite(n));
  if (valid.length < 2) return new Set();
  const best = dir === 'max' ? Math.max(...valid) : Math.min(...valid);
  const worst = dir === 'max' ? Math.min(...valid) : Math.max(...valid);
  if (best === worst) return new Set();
  return new Set(
    nums.map((n, i) => (n === best ? i : -1)).filter((i) => i >= 0),
  );
}

function rowsMarkup(group, rows, colCount, diffOnly) {
  const visible = diffOnly
    ? rows.filter(([, ...vals]) => {
        const normalized = vals.map((v) => String(v ?? missing).trim());
        return new Set(normalized).size > 1;
      })
    : rows;
  if (!visible.length) return '';
  return `<tbody><tr><th scope="rowgroup" colspan="${colCount + 1}">${esc(group)}</th></tr>
    ${visible
      .map(([label, ...vals]) => {
        const winners = bestIndexes(label, vals);
        const cells = vals
          .map((val, idx) => {
            const win = winners.has(idx);
            return `<td class="${win ? 'is-best' : ''}">${esc(val ?? missing)}${win ? ' <span class="compare-best-tag">Nổi bật</span>' : ''}</td>`;
          })
          .join('');
        return `<tr><th scope="row">${esc(label)}</th>${cells}</tr>`;
      })
      .join('')}
  </tbody>`;
}

function comparisonTable(sides, diffOnly) {
  const colCount = sides.length;
  const maps = sides.map(
    (side) => new Map(side.fields.map((field) => [field.id, field])),
  );
  const allFields = new Map();
  for (const map of [...maps].reverse()) {
    for (const [id, field] of map) allFields.set(id, field);
  }
  const general = rowsMarkup(
    'Thông tin chung',
    [
      ['Phân khúc', ...sides.map((side) => side.product.segment)],
      [
        'Giá tham chiếu',
        ...sides.map((side) =>
          Number.isFinite(side.variant.price)
            ? money(side.variant.price)
            : null,
        ),
      ],
    ],
    colCount,
    diffOnly,
  );
  const specifications = specificationGroupOrder
    .map((group) =>
      rowsMarkup(
        group,
        [...allFields.values()]
          .filter((field) => field.group === group)
          .map((field) => [
            field.label,
            ...maps.map((map) => map.get(field.id)?.value),
          ]),
        colCount,
        diffOnly,
      ),
    )
    .join('');

  const quickActions = sides
    .map(({ product }) => {
      const q = '?model=' + encodeURIComponent(product.id);
      return `<td><div class="compare-cell-links"><a href="${localURL('pages/on-road-cost.html' + q)}">Tính lăn bánh</a> · <a href="${localURL('pages/installment.html' + q)}">Trả góp</a></div></td>`;
    })
    .join('');

  const sources = sides.map(({ model, fields }) => {
    const urls = [
      ...new Set(
        [model.source, ...fields.map((field) => field.source)].filter(Boolean),
      ),
    ];
    return `<td>${esc(model.sourceDate)} · ${urls.map((url, index) => `<a data-official href="${esc(url)}" target="_blank" rel="noopener noreferrer">Nguồn ${index + 1}</a>`).join(' · ')}</td>`;
  });

  return `<table>
    <caption>Thông số tham chiếu theo phiên bản · Tự động tô sáng chỉ số nổi bật hơn</caption>
    <colgroup span="1"></colgroup><colgroup span="${colCount}"></colgroup>
    <thead>
      <tr><th scope="col" rowspan="2">Tiêu chí</th><th scope="colgroup" colspan="${colCount}">Mẫu xe và phiên bản</th></tr>
      <tr>${sides.map(({ model, variant }) => `<th scope="col">${esc(model.name)} · ${esc(variant.name)}</th>`).join('')}</tr>
    </thead>
    ${general}${specifications}
    <tfoot>
      <tr><th scope="row">Dự toán chi phí</th>${quickActions}</tr>
      <tr><th scope="row">Nguồn và ngày tham chiếu</th>${sources.join('')}</tr>
    </tfoot>
  </table>`;
}

export function renderCompare(main) {
  const models = new Map(
    vehicleSpecifications.map((model) => [model.id, model]),
  );
  const eligible = products.filter((product) =>
    models.has(product.detailPath || product.id),
  );
  const byId = new Map(eligible.map((product) => [product.id, product]));

  const urlModels = (new URLSearchParams(location.search).get('models') || '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => byId.has(id))
    .slice(0, 3);

  main.innerHTML = `<section class="container">
    <p class="eyebrow">So sánh thông minh</p>
    <h1>So sánh cấu hình xe</h1>
    <p>Chọn 2 hoặc 3 mẫu xe và phiên bản để đối chiếu trực tiếp. Các chỉ số vượt trội hơn được tự động tô sáng; NEDC, WLTP và các điều kiện đo khác được trình bày riêng.</p>
    <div class="compare-toolbar">
      ${typePicker}
      <label class="compare-diff-toggle"><input type="checkbox" id="compare-diff-only" /> Chỉ hiện điểm khác nhau</label>
      <div class="compare-toolbar-actions">
        <button type="button" class="secondary" data-swap-sides>Đổi chỗ Xe 1 ↔ 2</button>
        <button type="button" class="secondary" data-toggle-third>+ Thêm xe thứ 3</button>
      </div>
    </div>
    <div class="filters compare-selectors">
      ${['left', 'right', 'third']
        .map(
          (side, index) => `<div class="compare-side-group" data-side-group="${side}" ${side === 'third' ? 'hidden' : ''}>
        <label>Xe ${index + 1}<select id="${side}"></select></label>
        <label>Phiên bản xe ${index + 1}<select id="${side}-variant"></select></label>
      </div>`,
        )
        .join('')}
    </div>
    <p id="compare-status" role="status"></p>
    <div class="table-scroll" id="comparison" role="region" aria-label="Bảng so sánh xe" tabindex="0"></div>
  </section>`;

  const region = main.querySelector('#comparison');
  const status = main.querySelector('#compare-status');
  const diffCheckbox = main.querySelector('#compare-diff-only');
  const toggleThirdBtn = main.querySelector('[data-toggle-third]');
  const swapBtn = main.querySelector('[data-swap-sides]');
  const thirdGroup = main.querySelector('[data-side-group="third"]');

  const allSides = ['left', 'right', 'third'].map((id) => ({
    id,
    product: main.querySelector('#' + id),
    variant: main.querySelector('#' + id + '-variant'),
  }));
  let showThird = urlModels.length === 3;

  function activeSides() {
    return showThird ? allSides : allSides.slice(0, 2);
  }

  function syncThirdUI() {
    thirdGroup.hidden = !showThird;
    toggleThirdBtn.textContent = showThird ? '− Bỏ xe thứ 3' : '+ Thêm xe thứ 3';
  }

  function updateOptions(side) {
    const product = byId.get(side.product.value);
    if (!product) return;
    const model = models.get(product.detailPath || product.id);
    side.variant.innerHTML = model.variants
      .map(
        (variant) =>
          `<option value="${esc(variant.id)}">${esc(variant.name)}</option>`,
      )
      .join('');
    side.variant.disabled = model.variants.length <= 1;
  }

  function compare() {
    const current = activeSides().map((side) => {
      const product = byId.get(side.product.value);
      const model = models.get(product.detailPath || product.id);
      const index = selectedVariant(side.variant, model);
      return {
        product,
        model,
        variant: model.variants[index],
        fields: getSpecificationFields(model, index),
      };
    });
    const keys = current.map((s) => `${s.model.id}::${s.variant.id}`);
    const duplicate = new Set(keys).size !== keys.length;
    region.hidden = duplicate;
    region.innerHTML = duplicate
      ? ''
      : comparisonTable(current, diffCheckbox.checked);
    status.textContent = duplicate
      ? 'Hãy chọn các cấu hình khác nhau.'
      : `Đang so sánh ${current.map((s) => `${s.model.name} · ${s.variant.name}`).join(' / ')}.`;
  }

  const type = main.querySelector('[name=vehicleType]');
  if (urlModels.length) {
    const first = byId.get(urlModels[0]);
    if (first) type.value = vehicleType(first);
  }

  function refreshModels(presetIds = []) {
    const defaults = type.value === 'car' ? ['vf3', 'vf5', 'vf7'] : [];
    allSides.forEach((side, index) => {
      fillModels(side.product, eligible, type.value);
      const desired = presetIds[index] || defaults[index];
      if (
        desired &&
        [...side.product.options].some((option) => option.value === desired)
      ) {
        side.product.value = desired;
      } else {
        side.product.selectedIndex = Math.min(
          index,
          side.product.options.length - 1,
        );
      }
      updateOptions(side);
    });
    syncThirdUI();
    compare();
  }

  type.addEventListener('change', () => refreshModels());
  diffCheckbox.addEventListener('change', compare);
  toggleThirdBtn.addEventListener('click', () => {
    showThird = !showThird;
    syncThirdUI();
    if (showThird) {
      const used = new Set([allSides[0].product.value, allSides[1].product.value]);
      const thirdOption = [...allSides[2].product.options].find(
        (opt) => !used.has(opt.value),
      );
      if (thirdOption) {
        allSides[2].product.value = thirdOption.value;
        updateOptions(allSides[2]);
      }
    }
    compare();
  });
  swapBtn.addEventListener('click', () => {
    const p0 = allSides[0].product.value;
    const v0 = allSides[0].variant.value;
    const p1 = allSides[1].product.value;
    const v1 = allSides[1].variant.value;
    allSides[0].product.value = p1;
    updateOptions(allSides[0]);
    allSides[0].variant.value = v1;
    allSides[1].product.value = p0;
    updateOptions(allSides[1]);
    allSides[1].variant.value = v0;
    compare();
  });

  refreshModels(urlModels);
  for (const side of allSides) {
    side.product.addEventListener('change', () => {
      updateOptions(side);
      compare();
    });
    side.variant.addEventListener('change', compare);
  }
}
