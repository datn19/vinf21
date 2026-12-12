import {
  vehicleSpecifications,
  referencePrice,
} from '../data/vehicle-specifications.js';
import { detailSpecifications } from '../data/detail-specifications.js';
import { studioImages } from '../data/vehicle-studio-images.js';
import { initTabs } from './components.js';
import { initHorizontalScroll } from './swipe.js';
import { localURL } from './routes.js';
import { money } from '../data/products.js';
import { favoriteIds } from './favorite-store.js';

const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
};
function table(rows, headingId) {
  const result = element('table');
  if (headingId) result.setAttribute('aria-labelledby', headingId);
  else result.setAttribute('aria-label', 'Kích thước');
  const body = result.createTBody();
  for (const field of rows) {
    const row = body.insertRow();
    row.dataset.specField = field.id;
    row.dataset.status = field.status;
    const label = element('th', field.label);
    label.scope = 'row';
    const value = element('td');
    if (field.status === 'not_equipped') value.textContent = 'Không';
    else if (field.status === 'not_applicable')
      value.textContent = 'Không áp dụng';
    else if (field.status === 'conflicted') {
      if (field.value != null) value.append(element('span', field.value));
      value.append(element('span', 'Cần xác nhận', 'spec-confirm'));
    } else if (
      field.status === 'unverified' ||
      field.status === 'mapping_error'
    ) {
      value.append('—', element('span', 'Chưa có dữ liệu', 'visually-hidden'));
      value.title = 'Chưa có dữ liệu';
    } else value.textContent = field.value;
    row.append(label, value);
  }
  return result;
}

function renderSpecificationTabs(section, visual, data, state) {
  const title = element('h2', 'Thông số kỹ thuật');
  title.id = 'technical-title';
  const tabs = element('div', null, 'spec-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-labelledby', title.id);
  const layout = element('div', null, 'vehicle-technical-grid');
  const information = element('div', null, 'vehicle-spec-information');
  information.id = 'spec-panels';
  const groups = data.panels.map(({ key, title, items }) => {
    const button = element('button', title);
    button.type = 'button';
    button.id = 'spec-tab-' + key;
    button.dataset.specTab = key;
    button.setAttribute('role', 'tab');
    const panel = element('section', null, 'vehicle-spec-group');
    panel.id = 'spec-panel-' + key;
    button.setAttribute('aria-controls', panel.id);
    const heading = element('h3', title);
    heading.id = panel.id + '-heading';
    panel.setAttribute('aria-labelledby', heading.id);
    const content = element('div', null, 'vehicle-spec-content');
    content.append(table(items, heading.id));
    const header = element('div', null, 'spec-panel-header');
    header.append(
      heading,
      element('span', 'Cuộn để xem thêm', 'spec-scroll-hint'),
    );
    panel.append(header, content);
    tabs.append(button);
    information.append(panel);
    return { button, panel, content, key };
  });
  if (!groups.some((group) => group.key === state.active))
    state.active = groups[0]?.key;
  layout.append(visual, information);
  section.replaceChildren(title, tabs, layout);
  section.dataset.tabs = '';
  for (const { button, panel, key } of groups) {
    const active = key === state.active;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    panel.hidden = !active;
    panel.setAttribute('role', 'tabpanel');
  }
  function reveal(button) {
    const offset =
      button.getBoundingClientRect().left - tabs.getBoundingClientRect().left;
    if (offset < 0 || offset + button.offsetWidth > tabs.clientWidth)
      tabs.scrollLeft += offset + (button.offsetWidth - tabs.clientWidth) / 2;
  }
  if (groups.length) reveal(tabs.querySelector('[aria-selected=true]'));
  initTabs(section, (_panel, button) => {
    state.active = button.dataset.specTab;
    reveal(button);
  });
  initHorizontalScroll(section);
  return groups;
}
export function mountVehicleSpecifications(main, viewer) {
  const model = vehicleSpecifications.find((item) => item.id === viewer.id);
  if (!model) return;
  main.classList.add('vehicle-detail-layout');
  const showroom = main.querySelector('[data-showroom]');
  // Giữ các gallery/màu xe; chỉ thay khối phiên bản và bảng thông số.
  const oldSpecs = [...main.querySelectorAll('section')].find(
    (section) =>
      section.querySelector('table') &&
      (section.matches(
        '.verified-specifications, #specifications, #vf5-specifications, #viper-specifications',
      ) ||
        /Thông số|Specifications/i.test(
          section.querySelector('h2')?.textContent || '',
        )),
  );
  const specifications = element(
    'section',
    null,
    'container vehicle-technical',
  );
  specifications.id = oldSpecs?.id || 'vehicle-technical';
  specifications.dataset.vehicleTechnical = model.id;
  const oldVersions =
    main
      .querySelector('[data-vf3-scenes], [data-vf7-scenes], [data-suv-scenes]')
      ?.closest('section') ||
    (model.id === 'vf6'
      ? main.querySelector('.configuration')
      : main.querySelector('#product-summary'));
  const summary = element('section', null, 'container vehicle-summary');
  summary.id = oldVersions?.id || 'vehicle-summary';
  summary.dataset.vehicleSummary = model.id;
  if (!showroom)
    summary.append(
      element(
        'p',
        model.historical ? 'HỒ SƠ XE LỊCH SỬ' : 'KHÁM PHÁ PHIÊN BẢN',
        'vehicle-kicker',
      ),
      element('h2', model.variants.length > 1 ? 'Chọn phiên bản' : model.name),
    );
  const choices = element('div', null, 'vehicle-variant-choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Chọn phiên bản ' + model.name);
  choices.hidden = model.variants.length === 1;
  const content = element('div', null, 'vehicle-summary-content');
  const loading = element('p', '', 'vehicle-source-note');
  loading.setAttribute('role', 'status');
  summary.append(choices, content, loading);
  if (showroom)
    showroom.querySelector('[data-showroom-summary]').append(summary);
  else {
    if (oldVersions) oldVersions.replaceWith(summary);
    main.querySelector('section')?.after(summary);
  }
  if (oldSpecs && oldSpecs !== oldVersions && oldSpecs.isConnected)
    oldSpecs.replaceWith(specifications);
  else summary.after(specifications);
  // Đưa toàn bộ cấu hình lên trước bảng; giữ nguyên node và các listener đang có.
  const viewerRoot = main.querySelector('[data-vehicle-viewer]');
  let configurator = viewerRoot;
  while (configurator?.parentElement && configurator.parentElement !== main)
    configurator = configurator.parentElement;
  if (showroom) showroom.after(specifications);
  else {
    if (configurator && configurator !== summary) summary.after(configurator);
    (configurator || summary).after(specifications);
  }
  const state = { active: null };
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target === visual) {
        specifications.style.setProperty(
          '--spec-height',
          Math.round(visual.offsetHeight - 58) + 'px',
        );
        continue;
      }
      const content = target.closest('.vehicle-spec-content');
      if (!content) continue;
      const scrollable = content.scrollHeight > content.clientHeight + 1;
      content.parentElement.classList.toggle('is-scrollable', scrollable);
      if (scrollable) content.tabIndex = 0;
      else content.removeAttribute('tabindex');
    }
  });
  const visual = element('figure');
  const illustration = new Image();
  if (viewer.image) {
    illustration.src = localURL(studioImages[viewer.image] || viewer.image);
    illustration.alt = model.name + ' — hình tham chiếu kích thước';
    visual.append(
      illustration,
      element('figcaption', 'Ảnh tham chiếu, không phải bản vẽ theo tỉ lệ'),
    );
  }
  const visualData = element('div', '', 'spec-dimensions');
  visual.append(visualData);
  const buttons = model.variants.map((variant, index) => {
    const button = element('button', variant.name);
    button.type = 'button';
    button.dataset.specVariant = index;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => select(index));
    choices.append(button);
    return button;
  });
  let request = 0;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  async function select(index) {
    const pending = ++request;
    const variant = model.variants[index];
    loading.textContent = 'Đang chuẩn bị phiên bản…';
    let image =
      !showroom && (variant.image || viewer.image) ? new Image() : null;
    if (image) {
      image.src = localURL(variant.image || viewer.image);
      image.alt = `${model.name} — ${variant.image ? variant.name : 'ảnh tham chiếu chung, chưa có ảnh riêng phiên bản'}`;
      try {
        await image.decode();
      } catch {
        // A missing variant photo must not prevent access to specifications.
        image = null;
      }
    }
    if (pending !== request) return;
    const next = element('div', null, showroom ? '' : 'vehicle-summary-scene');
    const description = element('div');
    if (!showroom)
      description.append(
        element(
          'h3',
          model.variants.length > 1
            ? `${model.name} · ${variant.name}`
            : model.name,
        ),
      );
    const price = element(
      'p',
      variant.price != null
        ? money(variant.price)
        : referencePrice(model, variant) ||
            '\u0047i\u00e1: ch\u01b0a x\u00e1c minh theo phi\u00ean b\u1ea3n/th\u1eddi \u0111i\u1ec3m',
      'vehicle-summary-price',
    );
    const favoriteButton = element('button');
    favoriteButton.type = 'button';
    favoriteButton.className = 'favorite-button vehicle-favorite-button';
    favoriteButton.dataset.favorite = model.id;
    favoriteButton.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
    function syncFavoriteButton() {
      const active = favoriteIds().has(model.id);
      favoriteButton.classList.toggle('is-favorite', active);
      favoriteButton.setAttribute('aria-pressed', String(active));
      favoriteButton.setAttribute(
        'aria-label',
        active ? 'Bỏ khỏi danh sách yêu thích' : 'Thêm vào danh sách yêu thích',
      );
      favoriteButton.title = active
        ? 'Bỏ khỏi yêu thích'
        : 'Thêm vào yêu thích';
    }
    syncFavoriteButton();
    const priceRow = element('div', null, 'vehicle-summary-price-row');
    if (showroom)
      showroom.querySelector('[data-showroom-price]').append(favoriteButton);
    else {
      priceRow.append(price, favoriteButton);
      description.append(priceRow);
    }
    const quick = element('dl', null, 'vehicle-quick-stats');
    for (const [label, value] of [
      ...variant.quick,
      ...variant.rows.slice(0, 2),
    ].slice(0, 4)) {
      const item = element('div');
      item.append(element('dt', label), element('dd', value));
      quick.append(item);
    }
    description.append(quick);
    if (image) next.append(image);
    next.append(description);
    // Ảnh đã decode mới cập nhật cùng tên, giá và bảng; không xóa khung lúc chờ tải.
    content.replaceChildren(next);
    if (!motion.matches)
      next.animate([{ opacity: 0.65 }, { opacity: 1 }], {
        duration: 250,
        easing: 'ease-out',
      });
    buttons.forEach((button, i) =>
      button.setAttribute('aria-pressed', String(i === index)),
    );
    summary.dataset.selectedVariant = String(index);
    observer.disconnect();
    observer.observe(visual);
    const data = detailSpecifications(model, index);
    visualData.replaceChildren(table(data.dimensions));
    visualData.hidden = !data.dimensions.length;
    const groups = renderSpecificationTabs(specifications, visual, data, state);
    for (const { content } of groups) {
      observer.observe(content);
      observer.observe(content.firstElementChild);
    }
    const references = element('details', null, 'spec-references');
    references.append(element('summary', 'Nguồn và ghi chú'));
    const source = element('a', 'Thông tin từ VinFast');
    source.href = model.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    const note = element(
      'p',
      `${model.historical ? 'Xe đã dừng kinh doanh mới. ' : ''}Dữ liệu tham chiếu ngày ${model.sourceDate}. Giá không phải báo giá. Quãng đường, thời gian sạc phụ thuộc điều kiện thử nghiệm. ${model.note}`,
      'vehicle-source-note',
    );
    const missing = element(
      'p',
      `Chưa đủ dữ liệu: ${model.missing.join('; ')}.`,
      'vehicle-source-note',
    );
    missing.hidden = model.missing.length === 0;
    if (model.sourceDocuments) {
      note.replaceChildren(
        element('span', 'Dữ liệu tham chiếu ngày'),
        ' ' + model.sourceDate + '. ',
        element('span', 'Giá không phải báo giá.'),
      );
      missing.replaceChildren(element('span', 'Chưa đủ dữ liệu'), ': ');
      model.missing.forEach((item, index) => {
        if (index) missing.append(' · ');
        missing.append(element('span', item));
      });
    }
    references.append(note, missing);
    if (model.sourceDocuments && model.note)
      references.append(element('p', model.note, 'vehicle-source-note'));
    for (const conflict of model.conflicts)
      references.append(element('p', conflict, 'vehicle-source-note'));
    references.append(source);
    const documents =
      model.sourceDocuments ||
      (model.additionalSources || []).map((url) => ({
        title: 'Brochure đối chiếu',
        url,
      }));
    const links = new Map(documents.map(({ title, url }) => [url, title]));
    for (const url of data.sources)
      if (!links.has(url)) links.set(url, new URL(url).hostname);
    links.delete(model.source);
    for (const [url, title] of links) {
      references.append(' · ');
      const brochure = element('a', title);
      brochure.href = url;
      brochure.target = '_blank';
      brochure.rel = 'noopener noreferrer';
      references.append(brochure);
    }
    specifications.append(references);
    loading.textContent =
      !image && !showroom && variant.image
        ? 'Không tải được ảnh phiên bản.'
        : variant.image || showroom
          ? ''
          : 'Ảnh tham chiếu chung; chưa có ảnh riêng cho cấu hình này.';
    main.dispatchEvent(
      new CustomEvent('vehiclevariantchange', { detail: { index } }),
    );
  }
  select(0);
}
