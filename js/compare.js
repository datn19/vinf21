import {saveControls} from './saved-tools.js';
import { vehicleAsset } from '../data/vehicle-media.js';
import {
  vehicleTypePicker,
  fillModels,
  vehicleType,
  maxComparisonVehicles as maxVehicles,
} from './tool-vehicle-picker.js';
import { products, money } from '../data/products.js';
import {
  vehicleSpecifications,
  getSpecificationFields,
  comparisonStatus,
  referencePrice,
  specificationStatus,
  isMissingSpecification,
  specificationGroupOrder,
} from '../data/vehicle-specifications.js';
import { catalogThumbnails } from '../data/catalog-thumbnails.js';
import { studioImages } from '../data/vehicle-studio-images.js';
import { escapeHTML as esc } from './destination-shared.js';
import { localURL } from './routes.js';

const minVehicles = 2;
const ids = ['left', 'right', 'third', 'fourth'];
const general = 'Thông tin chung';
const missing = 'Chưa có dữ liệu';
// Ảnh studio cùng mẫu xe, dùng làm tham chiếu khi ảnh phiên bản có chữ quảng bá.
const comparisonImages = {
  vf2: 'assets/vf2/white.webp',
  vf3: 'assets/vf3.webp',
  vf5: 'assets/vf5/white.webp',
  vf6: { eco: 'assets/vf6-eco.webp', plus: 'assets/vf6-white.webp' },
  vf7: {
    eco: 'assets/vf7.webp',
    plus: 'assets/colors/vf7/CE18.webp',
    awd: 'assets/vf7.webp',
  },
  vf8: { eco: 'assets/colors/vf8/base.webp', plus: 'assets/vf8.webp' },
  vf9: { eco: 'assets/colors/vf9/CE18.webp', plus: 'assets/vf9.webp' },
  'vf8-new': 'assets/vf8-new/white.webp',
  'vf-mpv7': 'assets/vf-mpv7/white.webp',
};
const measurement =
  /^(\d+(?:[.,]\d+)*)\s*(km\/h|km|mm|kg|kWh|kW|W|HP|Nm|N·m|L|lít|phút|giây)(?:\s*\((NEDC|WLTP)\))?$/iu;
const paths = {
  swap: 'M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',
  chevron: 'm6 9 6 6 6-6',
  remove: 'm6 6 12 12M6 18 18 6',
  dimensions: 'M4 8h16v8H4zM8 8v4m4-4v3m4-3v4',
  power: 'm13 2-8 12h6l-1 8 9-12h-6z',
  road: 'M5 21 9 3m10 18L15 3m-3 2v3m0 3v3m0 3v3',
  battery: 'M3 7h16v10H3zm18 3v4m-13-4v4m-2-2h4m4 0h2',
  chassis: 'M3 12h5m8 0h5M8 6h8v12H8z',
  safety: 'M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Zm-3-10 2 2 4-4',
  screen: 'M3 4h18v13H3zm5 17h8m-4-4v4',
  equipment: 'M4 6h16v12H4zm5 0v12m6-12v12',
  info: 'M12 16v-4m0-4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
};
const groupIcons = {
  'Kích thước': 'dimensions',
  'Động cơ và vận hành': 'power',
  'Quãng đường': 'road',
  Pin: 'battery',
  Sạc: 'power',
  'Khung gầm': 'chassis',
  'An toàn': 'safety',
  'Công nghệ': 'screen',
  'Tiện nghi': 'equipment',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name]}"/></svg>`;
}

function measurementOf(value) {
  const match = measurement.exec(String(value ?? '').trim());
  if (!match) return null;
  const [, text, unit, cycle = ''] = match;
  const normalized = text.replace(/\.(?=\d{3}\b)/gu, '').replace(',', '.');
  const number = Number(normalized);
  return Number.isFinite(number) ? { text, unit, cycle, number } : null;
}

function metricDirection(id) {
  if (
    id === 'reference_price' ||
    /^acceleration_\d+$|^charge_time_\d+_\d+$/.test(id)
  )
    return 'min';
  if (
    /^(?:range_(?:nedc|wltp)(?:_one_battery|_with_optional_battery)?|power_(?:peak|rated)|torque|battery_(?:usable|gross)|storage(?:_two_batteries)?)$/.test(
      id,
    )
  )
    return 'max';
  return null;
}

function bestIndexes(id, values, measured) {
  const direction = metricDirection(id);
  if (!direction) return new Set();
  const scales = measured.map((entry) => {
    if (!entry) return null;
    const cycle =
      entry.cycle.toUpperCase() ||
      id.match(/^range_(nedc|wltp)/)?.[1].toUpperCase() ||
      '';
    const unit = { W: 'kW', 'N·m': 'Nm', lít: 'L' }[entry.unit] || entry.unit;
    return {
      unit,
      cycle,
      number: entry.unit === 'W' ? entry.number / 1000 : entry.number,
    };
  });
  const numbers =
    id === 'reference_price'
      ? values.map((value) => (typeof value === 'number' ? value : null))
      : scales.map((entry) => entry?.number);
  const valid = numbers.filter(Number.isFinite);
  const scale = new Set(
    scales.filter(Boolean).map(({ unit, cycle }) => `${unit}/${cycle}`),
  );
  // Mỗi ô có số phải cùng đơn vị và phép đo. Bỏ qua giá trị có nhiều con số hoặc điều kiện riêng.
  if (
    valid.length < 2 ||
    valid.length !== values.filter((value) => !absence(value)).length ||
    scale.size > 1 ||
    Math.min(...valid) === Math.max(...valid)
  )
    return new Set();
  const best = (direction === 'min' ? Math.min : Math.max)(...valid);
  return new Set(
    numbers.flatMap((number, index) => (number === best ? [index] : [])),
  );
}

function absence(value) {
  const status = specificationStatus(value);
  if (status === 'unverified') return missing;
  if (status === 'not_applicable') return 'Không áp dụng';
  if (status === 'not_equipped') return 'Không';
  return '';
}

function missingMarkup(reason) {
  if (reason !== missing)
    return `<span class="compare-missing">${esc(reason)}</span>`;
  return `<span class="compare-missing" title="${esc(reason)}"><span aria-hidden="true">—</span><span class="visually-hidden">${esc(reason)}</span></span>`;
}

function rowsMarkup(rows) {
  return rows
    .map(({ id, label, values, statuses = [] }) => {
      const measured = values.map(measurementOf);
      const present = values.filter((value) => !absence(value));
      const scales = new Set(
        measured.filter(Boolean).map(({ unit, cycle }) => `${unit}/${cycle}`),
      );
      const unit =
        scales.size === 1 &&
        measured.filter(Boolean).length === present.length &&
        measured.find(Boolean)?.cycle === ''
          ? measured.find(Boolean).unit
          : '';
      const winners = statuses.includes('conflicted')
        ? new Set()
        : bestIndexes(id, values, measured);
      const cells = values.map((value, index) => {
        const status = statuses[index];
        if (status === 'conflicted' && isMissingSpecification(value))
          return '<td data-status="conflicted"><span class="compare-missing">Cần xác nhận</span></td>';
        const reason = absence(value);
        const display = reason
          ? missingMarkup(reason)
          : esc(
              id === 'reference_price' && typeof value==='number'
                ? money(value)
                : unit
                  ? measured[index].text
                  : value,
            );
        const attributes = status ? ` data-status="${status}"` : '';
        const hint = status === 'conflicted' ? ' title="Cần xác nhận"' : '';
        return `<td${attributes}${hint} class="${winners.has(index) ? 'is-best' : ''}">${display}${winners.has(index) ? '<span class="compare-best-mark" title="Chỉ số nổi bật"><span class="visually-hidden">Chỉ số nổi bật</span></span>' : ''}</td>`;
      });
      return `<tr data-field="${esc(id)}"><th scope="row"><span>${esc(label)}</span>${unit && !label.includes(`(${unit})`) ? ` <span class="compare-unit">(${esc(unit)})</span>` : ''}</th>${cells.join('')}</tr>`;
    })
    .join('');
}

function specificationRows(sides) {
  const maps = sides.map(
    (side) => new Map(side.fields.map((field) => [field.id, field])),
  );
  const fields = new Map();
  for (const map of maps) {
    for (const [id, field] of map) {
      if (!fields.has(id)) fields.set(id, field);
    }
  }
  const groups = new Map([
    [
      general,
      [
        {
          id: 'segment',
          label: 'Phân khúc',
          values: sides.map(({ product }) => product.segment),
        },
        {
          id: 'reference_price',
          label: 'Giá tham chiếu',
          values: sides.map(({ model, variant }) => referencePrice(model,variant)),
          statuses: sides.map(({ model, variant }) =>
            comparisonStatus(model, variant, 'reference_price', general, referencePrice(model,variant)),
          ),
        },
      ],
    ],
  ]);
  for (const group of specificationGroupOrder) groups.set(group, []);
  for (const { id, label, group } of fields.values()) {
    const statuses = sides.map(({ model, variant }, i) =>
      comparisonStatus(model, variant, id, group, maps[i].get(id)?.value),
    );
    groups.get(group)?.push({
      id,
      label,
      statuses,
      values: maps.map((map, index) =>
        statuses[index] === 'not_applicable' ? 'Không áp dụng' : map.get(id)?.value,
      ),
    });
  }
  return groups;
}

function footerMarkup(sides) {
  const actions = sides.map(({ product }) => {
    const query = '?model=' + encodeURIComponent(product.id);
    return `<td><div class="compare-cell-links"><a href="${localURL('pages/on-road-cost.html' + query)}">Tính lăn bánh</a><a href="${localURL('pages/installment.html' + query)}">Trả góp</a></div></td>`;
  });
  return `<tr><th scope="row">Dự toán chi phí</th>${actions.join('')}</tr>`;
}

function vehicleCell(id, index) {
  return `<td class="compare-vehicle" data-slot="${index}">
    <div class="compare-picture">
      <div class="compare-image"><img width="360" height="160" decoding="async" alt=""></div>
      <span class="compare-reference" hidden>Ảnh tham chiếu</span>
      <button type="button" class="compare-icon compare-remove" data-remove="${index}" aria-label="Bỏ xe khỏi so sánh" hidden>${icon('remove')}</button>
      <button type="button" class="compare-icon compare-swap" data-swap="${index}" aria-label="Đổi chỗ với xe bên cạnh" hidden>${icon('swap')}</button>
    </div>
    <div class="compare-pickers">
      <label><span class="visually-hidden">Mẫu xe</span><select id="${id}" data-model></select></label>
      <label><span class="visually-hidden">Phiên bản</span><select id="${id}-variant" data-variant></select></label>
    </div>
  </td>`;
}

function renderCounter(region, count, previous) {
  if (count === previous) return;
  region.querySelector('[data-count]').textContent = count;
  region
    .querySelector('.compare-digit')
    .style.setProperty('--digit-offset', count - minVehicles);
}

export function renderCompare(main) {
  const models = new Map(
    vehicleSpecifications.map((model) => [model.id, model]),
  );
  const eligible = products.filter((product) =>
    models.has(product.detailPath || product.id),
  );
  const byId = new Map(eligible.map((product) => [product.id, product]));
  const modelOf = (product) => models.get(product.detailPath || product.id);
  const params = new URLSearchParams(location.search);
  const requestedModels = (params.get('models') || '').split(',');
  const requestedVariants = (params.get('variants') || '').split(',');
  const presets = requestedModels
    .map((id, index) => ({
      product: byId.get(id.trim()),
      variantId: requestedVariants[index],
    }))
    .filter(({ product }) => product)
    .slice(0, maxVehicles);
  const openGroups = new Set([general, 'Kích thước']);
  const groups = new Map();
  const renderedRows = new WeakMap();
  let selections = [];
  let previousCount = 0;

  main.innerHTML = `<section class="container compare-page">
    <div class="compare-toolbar">
      ${vehicleTypePicker(true)}
      <button type="button" data-add-vehicle>Thêm xe thứ 3</button>
    </div>
    <p id="compare-status" class="compare-status" role="status"></p>
    <div class="compare-frame">
    <div class="compare-pinned" aria-hidden="true"><div></div></div>
    <div id="comparison" class="compare-scroll" role="region" aria-label="Bảng so sánh xe" tabindex="0">
      <table class="compare-table" aria-describedby="compare-status">
        <caption class="visually-hidden">Thông số tham chiếu theo phiên bản</caption>
        <colgroup><col class="compare-label-column"><col span="2" class="compare-car-columns"></colgroup>
        <thead>
          <tr class="compare-vehicles">
            <td class="compare-intro"><h1 class="compare-counter">
              <span class="compare-counter-start">So sánh</span>
              <span class="visually-hidden" data-count aria-live="polite"></span>
              <span class="compare-digit" aria-hidden="true">
                <span class="compare-digit-track"><span>2</span><span>3</span><span>4</span></span>
              </span>
              <span class="compare-counter-end">mẫu xe</span>
            </h1></td>
          </tr>
          <tr class="compare-sticky"><th scope="col">Tiêu chí</th></tr>
        </thead>
        <tfoot></tfoot>
      </table>
    </div>
    </div>
  </section>`;

  const type = main.querySelector('[name=vehicleType]');
  const add = main.querySelector('[data-add-vehicle]');
  const status = main.querySelector('#compare-status');
  const region = main.querySelector('#comparison');
  const frame = region.parentElement;
  const pinned = frame.querySelector('.compare-pinned');
  const pinnedViewport = pinned.firstElementChild;
  const siteHeader = document.querySelector('#site-header');
  const table = region.querySelector('table');
  const vehicles = table.querySelector('.compare-vehicles');
  const sticky = table.querySelector('.compare-sticky');
  const footer = table.querySelector('tfoot');

  function syncPinnedHeader() {
    pinnedViewport.scrollLeft = region.scrollLeft;
    pinned.classList.toggle(
      'is-visible',
      sticky.getBoundingClientRect().top <
        siteHeader.getBoundingClientRect().bottom,
    );
  }

  const headerSize = new ResizeObserver(() => {
    frame.style.setProperty(
      '--compare-header-top',
      `${siteHeader.offsetHeight}px`,
    );
    syncPinnedHeader();
  });
  headerSize.observe(siteHeader);
  window.addEventListener('scroll', syncPinnedHeader, { passive: true });
  region.addEventListener('scroll', syncPinnedHeader, { passive: true });

  function config(product, variantId = modelOf(product).variants[0].id) {
    return { product, variantId };
  }

  function reset(preset = [], count = minVehicles) {
    const matching = eligible.filter(
      (product) => vehicleType(product) === type.value,
    );
    const defaults = ['vf3', 'vf5', 'vf7', 'vf8'].map((id) => byId.get(id));
    selections = [];
    for (let index = 0; index < count; index++) {
      const desired = preset[index]?.product || defaults[index];
      const next = matching.includes(desired)
        ? desired
        : matching.find(
            (product) => !selections.some((side) => side.product === product),
          );
      const requested = preset[index]?.product === next
        ? preset[index].variantId
        : undefined;
      const variantId = modelOf(next).variants.find(
        (variant) => variant.id === requested,
      )?.id;
      selections.push(config(next, variantId));
    }
    update();
  }

  function updateVehicle({ product, model, variant }, index) {
    const cell = vehicles.cells[index + 1];
    const heading = sticky.cells[index + 1];
    const selectionKey = `${product.id}:${variant.id}`;
    cell.querySelector('[data-remove]').hidden =
      selections.length <= minVehicles;
    cell.querySelector('[data-swap]').hidden = index === selections.length - 1;
    if (cell.dataset.selection === selectionKey) return;

    const picker = cell.querySelector('[data-model]');
    if (picker.dataset.type !== type.value) {
      fillModels(picker, eligible, type.value);
      picker.dataset.type = type.value;
    }
    picker.value = product.id;
    const variantPicker = cell.querySelector('[data-variant]');
    if (variantPicker.dataset.product !== product.id) {
      variantPicker.replaceChildren(
        ...model.variants.map(({ id, name }) => new Option(name, id)),
      );
      variantPicker.disabled = model.variants.length <= 1;
      variantPicker.dataset.product = product.id;
    }
    variantPicker.value = variant.id;
    heading.innerHTML = `<span>${esc(product.name)}</span><small>${esc(variant.name)}</small>`;
    const image = cell.querySelector('img');
    const thumbnail = catalogThumbnails[product.image]?.[0];
    const productImage = vehicleAsset(product.image);
    const referenceImage =
      studioImages[productImage] ||
      (thumbnail ? `assets/${thumbnail}` : productImage);
    const studio =
      model.id === 'ebus' ? referenceImage : comparisonImages[model.id];
    const reference =
      typeof studio === 'string' ? studio : studio?.[variant.id];
    const path =
      reference ||
        studioImages[variant.image] ||
        variant.image ||
        referenceImage;
    const src = path ? localURL(path) : '';
    const fallback = localURL(referenceImage);
    image.alt = product.name;
    const referenceLabel = cell.querySelector('.compare-reference');
    referenceLabel.hidden = !(
      model.variants.length > 1 &&
      (reference || !variant.image)
    );
    image.hidden = !src;
    if (!src) {
      image.removeAttribute('src');
      delete image.dataset.src;
    } else if (image.dataset.src !== src) {
      image.onerror = () => {
        image.onerror = null;
        if (image.src !== fallback) image.src = fallback;
        referenceLabel.hidden = false;
      };
      image.src = src;
      image.dataset.src = src;
    }
    cell.dataset.selection = selectionKey;
  }

  function renderGroups(sides, duplicate) {
    for (const [groupIndex, [group, rows]] of [
      ...specificationRows(sides),
    ].entries()) {
      let body = groups.get(group);
      if (!rows.length && !body) continue;
      const expanded = openGroups.has(group);
      const colSpan = sides.length + 1;
      if (!body) {
        body = document.createElement('tbody');
        body.dataset.group = group;
        const id = 'compare-group-' + groupIndex;
        body.innerHTML = `<tr class="compare-group"><th scope="rowgroup" colspan="${colSpan}"><button type="button" id="${id}" data-group-toggle aria-expanded="${expanded}"><span class="compare-group-label">${icon(groupIcons[group] || 'info')}<span>${esc(group)}</span>${icon('chevron')}</span></button></th></tr>`;
        const next = [...groups.values()].find(
          (node) =>
            specificationGroupOrder.indexOf(node.dataset.group) >
            specificationGroupOrder.indexOf(group),
        );
        table.insertBefore(body, next || footer);
        groups.set(group, body);
      }
      body.hidden = duplicate || !rows.length;
      body.rows[0].cells[0].colSpan = colSpan;
      const markup = rowsMarkup(rows);
      if (renderedRows.get(body) !== markup) {
        while (body.rows.length > 1) body.deleteRow(1);
        body.insertAdjacentHTML('beforeend', markup);
        for (const row of body.querySelectorAll('[data-field]'))
          row.hidden = !expanded;
        renderedRows.set(body, markup);
      }
    }
  }

  function update() {
    const count = selections.length;
    frame.style.setProperty('--compare-count', count);
    table.querySelector('.compare-car-columns').span = count;
    renderCounter(region, count, previousCount);
    previousCount = count;
    add.disabled = count >= maxVehicles;
    const addText =
      count === 2
        ? 'Thêm xe thứ 3'
        : count === 3
          ? 'Thêm xe thứ 4'
          : 'Tối đa 4 xe';
    if (add.dataset.label !== addText) {
      add.textContent = addText;
      add.dataset.label = addText;
    }

    while (vehicles.cells.length < count + 1) {
      const index = vehicles.cells.length - 1;
      vehicles.insertAdjacentHTML('beforeend', vehicleCell(ids[index], index));
      sticky.insertAdjacentHTML('beforeend', '<th scope="col"></th>');
    }
    while (vehicles.cells.length > count + 1) {
      vehicles.deleteCell(-1);
      sticky.deleteCell(-1);
    }

    const sides = selections.map(({ product, variantId }, index) => {
      const model = modelOf(product);
      const variantIndex = model.variants.findIndex(
        ({ id }) => id === variantId,
      );
      const side = {
        product,
        model,
        variant: model.variants[variantIndex],
        fields: getSpecificationFields(model, variantIndex),
      };
      updateVehicle(side, index);
      return side;
    });
    const duplicate =
      new Set(sides.map(({ model, variant }) => `${model.id}:${variant.id}`))
        .size < count;
    const message = duplicate ? 'Hãy chọn các cấu hình khác nhau.' : '';
    if (status.dataset.message !== message) {
      status.textContent = message;
      status.dataset.message = message;
    }
    status.hidden = !duplicate;
    footer.hidden = duplicate;
    renderGroups(sides, duplicate);
    const markup = footerMarkup(sides);
    if (renderedRows.get(footer) !== markup) {
      footer.innerHTML = markup;
      renderedRows.set(footer, markup);
    }
    pinnedViewport.innerHTML = `<table class="compare-table">${table.querySelector('colgroup').outerHTML}<thead>${sticky.outerHTML}</thead></table>`;
    syncPinnedHeader();
  }

  type.addEventListener('change', () => reset([], selections.length));
  add.addEventListener('click', () => {
    if (selections.length >= maxVehicles) return;
    const product = eligible.find(
      (product) =>
        vehicleType(product) === type.value &&
        !selections.some((side) => side.product === product),
    );
    selections.push(config(product));
    update();
    if (add.disabled)
      vehicles.cells[selections.length]
        .querySelector('[data-model]')
        .focus({ preventScroll: true });
  });
  region.addEventListener('change', ({ target }) => {
    const cell = target.closest('[data-slot]');
    if (!cell) return;
    const index = Number(cell.dataset.slot);
    selections[index] = target.matches('[data-model]')
      ? config(byId.get(target.value))
      : config(selections[index].product, target.value);
    update();
  });
  region.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-group-toggle')) {
      const body = button.closest('tbody');
      const expanded = button.getAttribute('aria-expanded') === 'true';
      if (expanded) openGroups.delete(body.dataset.group);
      else openGroups.add(body.dataset.group);
      button.setAttribute('aria-expanded', String(!expanded));
      for (const row of body.querySelectorAll('[data-field]'))
        row.hidden = expanded;
    } else if (button.hasAttribute('data-swap')) {
      const index = Number(button.dataset.swap);
      [selections[index], selections[index + 1]] = [
        selections[index + 1],
        selections[index],
      ];
      update();
    } else if (
      button.hasAttribute('data-remove') &&
      selections.length > minVehicles
    ) {
      const index = Number(button.dataset.remove);
      selections.splice(index, 1);
      update();
      vehicles.cells[Math.min(index + 1, selections.length)]
        .querySelector('[data-model]')
        .focus({ preventScroll: true });
    }
  });

  if (presets.length) type.value = vehicleType(presets[0].product);
  reset(presets, Math.max(minVehicles, presets.length));
  saveControls(main.querySelector('.compare-toolbar'),'saved-comparisons',()=>{
    const vehicles=selections.map(({product,variantId})=>({modelId:product.id,variantId}));
    if(new Set(vehicles.map(x=>x.modelId+':'+x.variantId)).size!==vehicles.length)return;
    return {vehicles};
  },{restore(row){
    const choices=row.vehicles.map(x=>({product:byId.get(x.modelId),variantId:x.variantId}));
    if(choices.some(x=>!x.product||!modelOf(x.product).variants.some(v=>v.id===x.variantId)))throw Error();
    type.value=vehicleType(choices[0].product);reset(choices,choices.length);
  }});
}
