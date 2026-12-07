import { products, money } from '../data/products.js';
import {
  vehicleSpecifications,
  getSpecificationFields,
  specificationGroupOrder,
} from '../data/vehicle-specifications.js';
import { escapeHTML as esc } from './destination-shared.js';

const groupLabels = {
  personal: 'Ô tô cá nhân',
  service: 'Xe dịch vụ',
  scooter: 'Xe máy điện',
  historical: 'Xe lịch sử',
};
const missing = 'Chưa có dữ liệu';

function selectedVariant(select, model) {
  const index = model.variants.findIndex(
    (variant) => variant.id === select.value,
  );
  return Math.max(0, index);
}

function rowsMarkup(group, rows) {
  if (!rows.length) return '';
  return `<tbody><tr><th scope="rowgroup" colspan="3">${esc(group)}</th></tr>
    ${rows.map(([label, left, right]) => `<tr><th scope="row">${esc(label)}</th><td>${esc(left ?? missing)}</td><td>${esc(right ?? missing)}</td></tr>`).join('')}
  </tbody>`;
}

function comparisonTable(left, right) {
  const sides = [left, right];
  const maps = sides.map(
    (side) => new Map(side.fields.map((field) => [field.id, field])),
  );
  const allFields = new Map([...maps[1], ...maps[0]]);
  const general = rowsMarkup('Thông tin chung', [
    ['Phân khúc', left.product.segment, right.product.segment],
    [
      'Giá tham chiếu',
      ...sides.map((side) =>
        Number.isFinite(side.variant.price) ? money(side.variant.price) : null,
      ),
    ],
  ]);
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
      ),
    )
    .join('');
  const sources = sides.map(({ model, fields }) => {
    const urls = [
      ...new Set(
        [model.source, ...fields.map((field) => field.source)].filter(Boolean),
      ),
    ];
    return `<td>${esc(model.sourceDate)} · ${urls.map((url, index) => `<a href="${esc(url)}" target="_blank" rel="noopener">Nguồn ${index + 1}</a>`).join(' · ')}</td>`;
  });
  return `<table>
    <caption>Thông số tham chiếu theo phiên bản</caption>
    <colgroup span="1"></colgroup><colgroup span="2"></colgroup>
    <thead>
      <tr><th scope="col" rowspan="2">Tiêu chí</th><th scope="colgroup" colspan="2">Mẫu xe và phiên bản</th></tr>
      <tr>${sides.map(({ model, variant }) => `<th scope="col">${esc(model.name)} · ${esc(variant.name)}</th>`).join('')}</tr>
    </thead>
    ${general}${specifications}
    <tfoot><tr><th scope="row">Nguồn và ngày tham chiếu</th>${sources.join('')}</tr></tfoot>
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
  const modelOptions = Object.entries(groupLabels)
    .map(([group, label]) => {
      const options = eligible.filter((product) => product.group === group);
      return options.length
        ? `<optgroup label="${label}">${options.map((product) => `<option value="${esc(product.id)}">${esc(product.name)}</option>`).join('')}</optgroup>`
        : '';
    })
    .join('');

  main.innerHTML = `<section class="container">
    <p class="eyebrow">Chức năng bổ sung cho đồ án</p>
    <h1>So sánh hai cấu hình xe</h1>
    <p>Chọn mẫu xe và phiên bản để đối chiếu. NEDC, WLTP và các điều kiện đo khác được trình bày riêng. Giá chỉ dùng để tham khảo.</p>
    <div class="filters">
      ${['left', 'right']
        .map(
          (
            side,
            index,
          ) => `<label>Xe ${index + 1}<select id="${side}">${modelOptions}</select></label>
        <label>Phiên bản xe ${index + 1}<select id="${side}-variant"></select></label>`,
        )
        .join('')}
    </div>
    <p id="compare-status" role="status"></p>
    <div class="table-scroll" id="comparison" role="region" aria-label="Bảng so sánh xe" tabindex="0"></div>
  </section>`;
  const region = main.querySelector('#comparison');
  const status = main.querySelector('#compare-status');
  const sides = ['left', 'right'].map((id) => ({
    product: main.querySelector('#' + id),
    variant: main.querySelector('#' + id + '-variant'),
  }));

  function updateOptions(side) {
    const product = byId.get(side.product.value);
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
    const [left, right] = sides.map((side) => {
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
    const duplicate =
      left.model.id === right.model.id && left.variant.id === right.variant.id;
    region.hidden = duplicate;
    region.innerHTML = duplicate ? '' : comparisonTable(left, right);
    status.textContent = duplicate
      ? 'Hãy chọn hai cấu hình khác nhau.'
      : `Đang so sánh ${left.model.name} · ${left.variant.name} và ${right.model.name} · ${right.variant.name}.`;
  }

  sides[0].product.value = byId.has('vf3') ? 'vf3' : eligible[0].id;
  sides[1].product.value = byId.has('vf5') ? 'vf5' : eligible[1].id;
  for (const side of sides) {
    updateOptions(side);
    side.product.addEventListener('change', () => {
      updateOptions(side);
      compare();
    });
    side.variant.addEventListener('change', compare);
  }
  compare();
}
