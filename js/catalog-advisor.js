import { vehicleAsset } from '../data/vehicle-media.js';
import { money } from '../data/products.js';
import { catalogThumbnails } from '../data/catalog-thumbnails.js';
import { escapeHTML as escape } from './destination-shared.js';
import { pageURL, prefix } from './navigation.js';
import {
  advisorBudget,
  advisorConflict,
  advisorKinds,
  advisorNeeds,
  needsCommercialPurpose,
  recommendForAdvisor,
} from './advisor-recommendation.js';

export function advisorMarkup() {
  return  ` <details class="ev-advisor" id="ev-advisor">
    <summary class="ev-advisor-summary">
      <div>
        <strong>Trợ lý chọn xe</strong
        ><small>Gợi ý theo quãng đường, nhu cầu và ngân sách của bạn</small>
      </div>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </summary>
    <div class="ev-advisor-body">
      <form class="ev-advisor-grid" novalidate>
        <label
          >Loại phương tiện
          <select data-adv-kind>
            ${advisorKinds.map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}
          </select>
        </label>
        <label
          >Quãng đường mỗi ngày (km)
          <input
            type="number"
            data-adv-km
            min="0"
            step="any"
            value="40"
            required
          />
        </label>
        <details class="ev-advisor-needs">
          <summary aria-controls="advisor-needs-options">
            <span
              ><strong>Nhu cầu sử dụng</strong
              ><span data-adv-need-summary></span
            ></span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div id="advisor-needs-options">
            <fieldset>
              <legend class="visually-hidden">Nhu cầu sử dụng</legend>
              <div data-adv-needs></div>
            </fieldset>
            <button type="button" class="secondary" data-adv-confirm>
              Xác nhận
            </button>
          </div>
        </details>
        <fieldset class="ev-budget">
          <legend>Khoảng ngân sách</legend>
          <div class="ev-budget-track">
            <input aria-label="Ngân sách tối thiểu" type="range" data-adv-min />
            <input aria-label="Ngân sách tối đa" type="range" data-adv-max />
          </div>
          <div class="ev-budget-values">
            <div>
              <span>Tối thiểu</span> <output data-adv-min-value></output>
            </div>
            <div><span>Tối đa</span> <output data-adv-max-value></output></div>
          </div>
        </fieldset>
        <div class="ev-advisor-actions">
          <button type="submit" class="button" data-adv-run>
            Gợi ý Top 3 xe phù hợp
          </button>
          <a class="button secondary" data-adv-compare hidden
            >So sánh Top gợi ý →</a
          >
        </div>
      </form>
      <div class="ev-advisor-results" data-adv-results role="status"></div>
    </div>
  </details>`;
}

function resultCard(
  {
    product,
    variant,
    score,
    price,
    rangeLabel,
    rangeQualifier,
    reasons,
    limitation,
  },
  index,
  kind,
) {
  const detail = product.detailPath
    ? pageURL(product.detailPath)
    : pageURL('product', '?id=' + product.id);
  const thumb = catalogThumbnails[product.image]?.[0] || product.image;
  const cost =
    kind === 'scooter'
      ? 'operating-cost'
      : kind === 'car' || product.recommendationUse === 'passenger-fleet'
        ? 'on-road-cost'
        : null;
  return `<article class="ev-advisor-card">
    <div class="ev-advisor-card-top"><strong>#${index + 1}</strong><span class="ev-match-badge"><span>Điểm phù hợp</span> ${Math.round(score)}/100</span></div>
    ${thumb ? `<img src="${escape(vehicleAsset(thumb, prefix))}" alt="${escape(product.name)}" loading="lazy">` : ''}
    <h3>${escape(product.name)}</h3>
    ${product.preorder ? `<p class="muted">${escape(product.availability)}</p>` : ''}
    ${variant.id === 'reference' ? '' : `<p>${escape(variant.name)}</p>`}
    <p class="ev-advisor-price">${price == null ? (product.id === 'ebus' ? 'Liên hệ để biết giá' : 'Chưa có giá tham chiếu') : money(price)}</p>
    ${rangeLabel ? `<p><span>Quãng đường công bố</span> · <span>${escape(rangeLabel)}</span> ${rangeQualifier ? `· <span>${escape(rangeQualifier)}</span>` : ''}</p>` : ''}
    <ul class="ev-advisor-reasons">${reasons.map(([label, value]) => `<li><span>${escape(label)}</span>${value == null ? '' : `<span> · </span><span>${escape(value)}</span>`}</li>`).join('')}</ul>
    ${limitation ? `<p class="muted">${escape(limitation)}</p>` : ''}
    <div class="ev-advisor-card-links"><a class="text-link" href="${detail}">Chi tiết →</a>
      ${cost ? `<a class="text-link" href="${pageURL(cost, '?model=' + encodeURIComponent(product.id))}">${kind === 'scooter' ? 'Tính chi phí sử dụng' : 'Tính lăn bánh'}</a>` : ''}</div>
  </article>`;
}

export function mountAdvisor(root) {
  const find = (name) => root.querySelector('[data-adv-' + name + ']');
  const form = root.querySelector('form');
  const kind = find('kind'),
    distance = find('km'),
    minimum = find('min'),
    maximum = find('max');
  const minOutput = find('min-value'),
    maxOutput = find('max-value');
  const needsMenu = root.querySelector('.ev-advisor-needs');
  const needsList = find('needs'),
    summary = find('need-summary'),
    compare = find('compare');
  const results = find('results');
  let bounds;
  let min = 0,
    max = 650e6;

  const selectedNeeds = () =>
    [...needsList.querySelectorAll(':checked')].map((input) => input.value);
  function updateSummary() {
    const needs = selectedNeeds();
    summary.replaceChildren();
    const label = document.createElement('span');
    label.textContent = needs.length
      ? advisorNeeds[needs[0]][0]
      : 'Chọn nhu cầu';
    summary.append(label);
    if (needs.length > 1) summary.append(' +' + (needs.length - 1));
  }
  function updateBudget() {
    const top = max ?? bounds.unlimited;
    minimum.value = min;
    maximum.value = top;
    minOutput.textContent = money(min);
    maxOutput.textContent = max == null ? 'Không giới hạn' : money(max);
    minimum.setAttribute('aria-valuetext', minOutput.textContent);

    maximum.setAttribute(
      'aria-valuetext',
      max == null ? '∞' : maxOutput.textContent,
    );
    const track = minimum.parentElement;
    track.style.setProperty(
      '--budget-from',
      (min / bounds.unlimited) * 100 + '%',
    );
    track.style.setProperty(
      '--budget-to',
      (top / bounds.unlimited) * 100 + '%',
    );
    track.classList.toggle('thumbs-meet', min === top);
  }
  function resetResults() {
    results.replaceChildren();
    compare.hidden = true;
  }
  function configure(needs) {
    resetResults();
    const permitted = advisorKinds.find((row) => row[0] === kind.value)[4];
    needsList.innerHTML = permitted
      .map(
        (key) =>
          `<label><input type="checkbox" value="${key}" ${needs.includes(key) ? 'checked' : ''}><span>${advisorNeeds[key][0]}</span></label>`,
      )
      .join('');
    needsMenu.hidden = !permitted.length;
    needsMenu.open = false;
    updateSummary();
    bounds = advisorBudget(kind.value);
    const round = (value) =>
      Math.min(bounds.ceiling, Math.round(value / bounds.step) * bounds.step);
    min = round(min);
    if (max != null) max = Math.max(min, round(max));
    for (const input of [minimum, maximum]) {
      input.min = 0;
      input.max = bounds.unlimited;
      input.step = bounds.step;
    }
    updateBudget();
  }
  function closeNeeds(focus = false) {
    needsMenu.open = false;
    if (focus) needsMenu.querySelector('summary').focus();
  }
  kind.addEventListener('change', () => configure(selectedNeeds()));
  needsList.addEventListener('change', () => {
    updateSummary();
    resetResults();
  });
  find('confirm').addEventListener('click', () => closeNeeds(true));
  root.addEventListener('toggle', () => {
    if (!root.open) closeNeeds();
  });
  document.addEventListener('pointerdown', (event) => {
    if (needsMenu.open && !needsMenu.contains(event.target)) closeNeeds();
  });
  needsMenu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && needsMenu.open) {
      event.preventDefault();
      closeNeeds(true);
    }
  });
  minimum.addEventListener('input', () => {
    min = Math.min(Number(minimum.value), max ?? bounds.ceiling);
    updateBudget();
    resetResults();
  });
  maximum.addEventListener('input', () => {
    const value = Math.max(min, Number(maximum.value));
    max = value === bounds.unlimited ? null : value;
    updateBudget();
    resetResults();
  });
  distance.addEventListener('input', () => {
    distance.removeAttribute('aria-invalid');
    resetResults();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    resetResults();
    closeNeeds();
    if (!distance.validity.valid || !Number.isFinite(distance.valueAsNumber)) {
      distance.setAttribute('aria-invalid', 'true');
      results.textContent = 'Hãy nhập quãng đường từ 0 km trở lên.';
      distance.focus();
      return;
    }
    const needs = selectedNeeds();
    const message =
      kind.value === 'petrol'
        ? 'Các mẫu xe xăng này là hồ sơ lịch sử.'
        : advisorConflict(needs) || needsCommercialPurpose(kind.value, needs)
          ? 'Hãy chọn chở hàng hoặc chở khách cho lượt tư vấn này.'
          : '';
    if (message) {
      results.textContent = message;
      return;
    }
    const ranked = recommendForAdvisor({
      kind: kind.value,
      dailyKm: distance.valueAsNumber,
      needs,
      min,
      max,
    });
    if (!ranked.length) {
      results.textContent =
        'Chưa tìm thấy xe phù hợp với các tiêu chí đã chọn.';
      return;
    }
    if (ranked.length > 1) {
      const query = new URLSearchParams({
        models: ranked.map((item) => item.product.id).join(','),
        variants: ranked.map((item) => item.variant.id).join(','),
      });
      compare.href = pageURL('compare', '?' + query);
      compare.hidden = false;
    }
    results.innerHTML = `<p class="muted">Điểm phù hợp là ước tính. Quãng đường công bố có thể khác khi sử dụng thực tế.</p>
      <div class="ev-advisor-cards">${ranked.map((item, index) => resultCard(item, index, kind.value)).join('')}</div>`;
  });
  configure(['family']);

  const openFromHash = () => {
    if (location.hash === '#ev-advisor') {
      root.open = true;
      requestAnimationFrame(() => {
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
}
