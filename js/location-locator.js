import {
  readData,
  loadLocatorData,
  stationDetail,
  distance,
  fold,
} from './locator-data.js';
import { directions } from './locator-quality.js';
import { escapeHTML as esc } from './destination-shared.js';
import { createMap } from './locator-map.js';
import { localizeText as t, currentLocale } from './language.js';

const labels = {
  car_showroom: 'Showroom',
  car_service_center: 'Xưởng dịch vụ',
  car_dealer: 'Đại lý',
  charge: 'Trạm sạc xe máy điện',
  swap: 'Trạm đổi pin',
  AC: 'Sạc AC',
  DC: 'Sạc DC',
};
const paths = {
  search: 'M17 17L22 22M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11',
  locate:
    'M12 2V5M12 19V22M2 12H5M19 12H22M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12M14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12',
  plus: 'M5 12H19M12 5V19',
  minus: 'M5 12H19',
  reset: 'M4 5V11H10M4 11A8 8 0 1 1 5 17',
  full: 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
  route: 'M12 2L22 12L12 22L2 12ZM9 15V11H15M13 9L15 11L13 13',
  pin: 'M12 22Q4 14 4 10A8 8 0 0 1 20 10Q20 14 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
};
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
const options = (select, placeholder, items) => {
  const previous = select.value;
  select.replaceChildren(new Option(t(placeholder), ''));
  for (const [id, label] of items) select.add(new Option(label, id));
  if ([...select.options].some((x) => x.value === previous))
    select.value = previous;
};
function hours(data) {
  return ['sales', 'service']
    .map((key) => {
      const time = data?.[key];
      if (!time?.open || !time.close) return '';
      const pause = time.break;
      const ranges = pause
        ? time.open + '–' + pause.open + ' · ' + pause.close + '–' + time.close
        : time.open + '–' + time.close;
      return `<div>${t(key === 'sales' ? 'Bán hàng' : 'Dịch vụ')} · ${esc(ranges)}</div>`;
    })
    .join('');
}
function card(item, selected) {
  const address = [item.address, item.ward, item.province]
    .filter(
      (x, i, a) =>
        x && !a.slice(0, i).some((y) => y && fold(y).includes(fold(x))),
    )
    .join(', ');
  const url =
    directions(item) ||
    'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent(item.name + ', ' + address);
  const phone = item.phone ? String(item.phone) : '';
  const types = item.types.map((id) => t(labels[id])).join(' · ');
  const distanceLabel = Number.isFinite(item.km)
    ? item.km.toLocaleString(currentLocale(), { maximumFractionDigits: 1 }) +
      ' km'
    : '';
  return `<article data-key="${esc(item.id)}" data-kind="${item.kind}" aria-current="${item === selected}">
    <div class="geo-meta"><span>${types}</span><b>${distanceLabel}</b></div>
    <h2>${esc(item.name)}</h2>
    <p>${item.approximate ? t('Địa chỉ gần đúng') + ' · ' : ''}${esc(address)}</p>
    ${item.station_code ? `<strong>${item.power_levels_kw.join(' / ')} kW · ${t('Số cổng')} ${item.total_charging_ports}</strong>` : ''}
    ${phone ? `<div>${item.station_code ? t('Tổng đài') + ' · ' : ''}<a href="tel:${phone.replace(/[^+0-9]/g, '')}">${esc(phone)}</a></div>` : ''}
    ${hours(item.opening_hours)}
    ${item.openingHours ? '<div>' + esc(item.openingHours) + '</div>' : ''}
    <div class="geo-actions">${item.gps ? `<button data-view>${icon('pin')}${t('Xem vị trí')}</button>` : `<span>${t('Thiếu tọa độ')}</span>`}
    <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('route')}${t('Chỉ đường')}</a></div>
    <details><summary>${t('Chi tiết và nguồn')}</summary><div class="geo-extra"></div></details>
  </article>`;
}
async function details(target, item) {
  let info = item;
  if (item.station_code) {
    try {
      info = (await stationDetail(item)) || item;
    } catch {
      info = item;
    }
  }
  const lines = [
    info.old_address,
    info.station_codes?.join(' · '),
    ...(info.port_groups || []).map(
      (x) => x.type + ' ' + x.kw + ' kW × ' + x.ports,
    ),
    info.verified_at || info.verifiedDate,
    info.license,
    info.note,
    ...(info.quality_flags || []),
  ];
  target.innerHTML =
    lines
      .filter(Boolean)
      .map((x) => '<div>' + esc(x) + '</div>')
      .join('') +
    info.sources
      .filter((s) => /^https:\/\//.test(s))
      .map(
        (s) =>
          `<a target="_blank" rel="noopener noreferrer" data-official href="${esc(s)}">${esc(new URL(s).hostname)}</a>`,
      )
      .join(' · ');
}

export function mountLocator(main, page) {
  document.title = page.title;
  main.innerHTML = `<div class="geo">
    <aside class="geo-panel">
      <button type="button" class="geo-handle" aria-controls="geo-sheet-content" aria-label="Mở rộng danh sách" aria-expanded="true"></button>
      <h1 class="visually-hidden">${esc(page.title)}</h1>
      <div id="geo-sheet-content" class="geo-sheet-content">
      <div class="geo-tabs" role="group" aria-label="Loại địa điểm">
        <button data-tab="showrooms">Showroom & dịch vụ</button><button data-tab="stations">Trạm sạc</button>
      </div>
      <div class="geo-search"><label>${icon('search')}<input type="search" aria-label="Tên hoặc địa chỉ" placeholder="Tên hoặc địa chỉ"></label>
      <button data-command="locate">${icon('locate')}<span>Gần tôi</span></button></div>
      <div class="geo-filters" translate="no">
      ${['province', 'ward', 'vehicle', 'type', 'power'].map((key) => '<select data-filter="' + key + '"></select>').join('')}
      </div>
      <div class="geo-count" translate="no"><span role="status"></span><button data-clear></button></div>
      <div class="geo-results" translate="no"></div>
      <small class="geo-credit" translate="no"></small>
      </div>
    </aside>
    <section class="geo-map" aria-label="Bản đồ">
      <div class="geo-canvas" translate="no"></div>
      <button class="geo-area" hidden>Tìm trong khu vực này</button>
      <div class="geo-tools">${Object.entries({
        plus: 'Phóng to',
        minus: 'Thu nhỏ',
        locate: 'Gần tôi',
        full: 'Toàn màn hình',
        reset: 'Đặt lại bản đồ',
      })
        .map(
          ([key, name]) =>
            `<button data-command="${key}" aria-label="${name}" title="${name}">${icon(key)}</button>`,
        )
        .join('')}</div>
      <p class="geo-message" role="status" hidden></p>
    </section>
  </div>`;
  const $ = (s) => main.querySelector(s);
  const root = $('.geo'),
    results = $('.geo-results'),
    search = $('input'),
    area = $('.geo-area'),
    status = $('.geo-count span'),
    message = $('.geo-message');
  const filters = [...root.querySelectorAll('select')];
  const [province, ward, vehicle, type, power] = filters;
  const db = new Map();
  let tab = '',
    items = [],
    matches = [],
    selected,
    shown = 0,
    position,
    bounds,
    view,
    wards = {},
    timer,
    locating = false,
    loading = true,
    failed = false;
  let first = 0,
    noticeTimer;
  function notify(text) {
    clearTimeout(noticeTimer);
    message.textContent = t(text);
    message.hidden = !text;
    noticeTimer = setTimeout(() => (message.hidden = true), 6000);
  }
  function resize() {
    root.style.setProperty(
      '--nav-size',
      document.querySelector('#site-header').offsetHeight + 'px',
    );
  }
  resize();
  new ResizeObserver(resize).observe(document.querySelector('#site-header'));
  const handle = $('.geo-handle');
  const sheet = $('.geo-sheet-content');
  const mobile = matchMedia('(max-width: 840px)');
  let level = 1;
  let drag;
  let ignoreClick = false;
  function snap(next) {
    level = Math.max(0, Math.min(2, next));
    root.dataset.sheet = ['collapsed', 'middle', 'expanded'][level];
    root.classList.remove('is-dragging-sheet');
    root.style.removeProperty('--drag-sheet-height');
    sheet.inert = mobile.matches && level === 0;
    handle.setAttribute('aria-expanded', String(level > 0));
    handle.setAttribute('aria-label', t(level === 2 ? 'Thu gọn danh sách' : 'Mở rộng danh sách'));
  }
  snap(1);
  mobile.addEventListener('change', () => snap(level));
  window.addEventListener('site-language-change', () => snap(level));
  handle.addEventListener('click', () => {
    if (!ignoreClick) snap((level + 1) % 3);
  });
  handle.addEventListener('keydown', (event) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    snap({ ArrowUp: level + 1, ArrowDown: level - 1, Home: 0, End: 2 }[event.key]);
  });
  handle.addEventListener('pointerdown', (event) => {
    if (!mobile.matches || !event.isPrimary || event.button !== 0) return;
    ignoreClick = false;
    drag = { id: event.pointerId, y: event.clientY, height: handle.parentElement.offsetHeight };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const delta = drag.y - event.clientY;
    if (Math.abs(delta) > 8) ignoreClick = true;
    if (ignoreClick) {
      root.classList.add('is-dragging-sheet');
      const height = Math.max(44, Math.min(root.clientHeight - 112, drag.height + delta));
      root.style.setProperty('--drag-sheet-height', height + 'px');
    }
  });
  function finishDrag(event, cancelled) {
    if (drag?.id !== event.pointerId) return;
    const delta = drag.y - event.clientY;
    drag = undefined;
    snap(!cancelled && Math.abs(delta) >= 26 ? level + Math.sign(delta) : level);
    if (ignoreClick) setTimeout(() => { ignoreClick = false; }, 0);
  }
  handle.addEventListener('pointerup', (event) => finishDrag(event, false));
  handle.addEventListener('pointercancel', (event) => finishDrag(event, true));
  handle.addEventListener('lostpointercapture', (event) => finishDrag(event, true));
  function populate() {
    const stations = tab === 'stations';
    const list = Object.keys(wards).sort((a, b) => a.localeCompare(b, 'vi'));
    options(
      province,
      'Tỉnh / Thành phố',
      list.map((x) => [x, x]),
    );
    options(
      ward,
      'Phường / Xã / Đặc khu',
      (wards[province.value] || []).map((x) => [x, x]),
    );
    ward.disabled = !province.value;
    options(
      vehicle,
      'Loại phương tiện',
      [
        ['car', t('Ô tô điện')],
        ['bike', t('Xe máy điện')],
      ].filter(([k]) => items.some((x) => x.vehicle === k)),
    );
    const available = items.filter(
      (x) => !vehicle.value || x.vehicle === vehicle.value,
    );
    const kinds = new Set(available.flatMap((x) => x.types));
    options(
      type,
      stations ? 'Tất cả loại trạm' : 'Tất cả loại hình',
      (stations
        ? ['AC', 'DC', 'charge', 'swap']
        : ['car_showroom', 'car_dealer', 'car_service_center']
      )
        .filter((x) => kinds.has(x))
        .map((x) => [x, t(labels[x])]),
    );

    const levels = [
      ...new Set(available.flatMap((x) => x.power_levels_kw || [])),
    ]
      .filter(
        (kw) =>
          !type.value ||
          ([3.5, 7, 7.4, 11].includes(kw) ? 'AC' : 'DC') === type.value,
      )
      .sort((a, b) => a - b);
    power.hidden =
      !stations || !levels.length || ['charge', 'swap'].includes(type.value);
    if (power.hidden) power.value = '';
    options(
      power,
      'Công suất sạc',
      levels.map((x) => [String(x), x + ' kW']),
    );
    filters.forEach((el) => el.setAttribute('aria-label', el.options[0].text));
    $('[data-clear]').textContent = t('Đặt lại');
    $('.geo-credit').innerHTML =
      (stations
        ? '<a href="https://timtramsac.org/" target="_blank" rel="noopener">Tìm Trạm Sạc</a> · ' +
          t('Số cổng theo nguồn, chưa xác minh quyền vào')
        : 'VinFast · ' + t('Thông tin tham khảo')) +
      ' · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OSM</a>' +
      (stations
        ? ' · <a href="https://openchargemap.org/site/about/terms" target="_blank" rel="noopener">Open Charge Map (CC BY 4.0)</a>'
        : '');
  }
  function previous() {
    results.querySelector('[data-previous]')?.remove();
    const end = first;
    first = Math.max(0, Math.floor((end - 1) / 20) * 20);
    results.insertAdjacentHTML(
      'afterbegin',
      matches
        .slice(first, end)
        .map((x) => card(x, selected))
        .join(''),
    );
    if (first)
      results.insertAdjacentHTML(
        'afterbegin',
        '<button data-previous>' + t('Xem các điểm trước') + '</button>',
      );
  }
  function append() {
    const batch = matches.slice(shown, shown + 20);
    results.insertAdjacentHTML(
      'beforeend',
      batch.map((item) => card(item, selected)).join(''),
    );
    shown += batch.length;
  }
  results.onscroll = () => {
    if (
      shown < matches.length &&
      results.scrollTop + results.clientHeight >= results.scrollHeight - 240
    )
      append();
  };
  function filter(fit = false) {
    clearTimeout(timer);
    const words = fold(search.value).split(' ');
    matches = items.filter(
      (x) =>
        (!province.value || x.province === province.value) &&
        (!ward.value || x.wardKey === ward.value) &&
        (!vehicle.value || vehicle.value === x.vehicle) &&
        (!type.value || x.types.includes(type.value)) &&
        (!power.value || x.power_levels_kw?.includes(Number(power.value))) &&
        (!bounds || (x.gps && bounds.contains([x.lng, x.lat]))) &&
        words.every((word) => x.search.includes(word)),
    );
    if (position) {
      for (const x of matches) x.km = x.gps ? distance(position, x) : Infinity;
      matches.sort((a, b) => a.km - b.km);
    }
    status.textContent = loading
      ? t('Đang tải…')
      : failed
        ? t('Không tải được dữ liệu')
        : matches.length.toLocaleString(currentLocale()) +
          ' ' +
          t('địa điểm') +
          (position ? ' · ' + t('Đường chim bay') : '');
    results.replaceChildren();
    first = shown = 0;
    selected = null;
    append();
    if (!loading && !matches.length)
      results.innerHTML = failed
        ? '<button data-tab="' + tab + '">' + t('Tải lại') + '</button>'
        : t('Không tìm thấy địa điểm phù hợp');
    results.scrollTop = 0;
    view?.show(matches);
    if (fit) view?.fit(matches);
  }
  function clear() {
    bounds = null;
    area.hidden = true;
    search.value = '';
    filters.forEach((el) => (el.value = ''));
    populate();
    filter();
  }
  async function switchTab(next) {
    if (next === tab && !failed) return;
    tab = next;
    items = [];
    loading = true;
    failed = false;
    root
      .querySelectorAll('[data-tab]')
      .forEach((el) =>
        el.setAttribute('aria-pressed', String(el.dataset.tab === tab)),
      );
    clear();
    try {
      wards = (await readData('locator-wards')).wards;
      if (!db.has(next)) db.set(next, loadLocatorData(next, wards));
      const data = await db.get(next);
      if (tab !== next) return;
      items = data;
    } catch {
      db.delete(next);
      if (tab !== next) return;
      failed = true;
    }
    loading = false;
    populate();
    filter();
    if (position) view?.locate(position);
    else view?.reset();
  }
  function select(id, fromMap = false) {
    const index = matches.findIndex((x) => x.id === id);
    if (index < 0) return;
    selected = matches[index];
    if (fromMap) {
      if (index >= shown || index < first) {
        results.replaceChildren();
        first = shown = Math.min(
          matches.length,
          (Math.floor(index / 20) + 1) * 20,
        );
        previous();
      }
      const node = results.querySelector('[data-key="' + CSS.escape(id) + '"]');
      results.scrollTop +=
        node.getBoundingClientRect().top - results.getBoundingClientRect().top;
    } else if (selected.gps) {
      view?.center(selected);
      toggleSheet(false);
    }
    results
      .querySelectorAll('article')
      .forEach((x) =>
        x.setAttribute('aria-current', String(x.dataset.key === id)),
      );
  }
  function locate() {
    if (position) {
      bounds = null;
      area.hidden = true;
      filter();
      view?.locate(position);
      return;
    }
    if (locating) return;
    if (!navigator.geolocation)
      return notify('Không lấy được vị trí. Bạn vẫn có thể tìm theo địa chỉ.');
    locating = true;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        locating = false;
        message.hidden = true;
        position = {
          lat: coords.latitude,
          lng: coords.longitude,
          accuracy: coords.accuracy,
        };
        filter();
        view?.locate(position);
      },
      () => {
        locating = false;
        notify('Không lấy được vị trí. Bạn vẫn có thể tìm theo địa chỉ.');
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }
  function command(name) {
    if (name === 'locate') return locate();
    if (!view) return;
    if (name === 'plus') view.map.zoomIn();
    if (name === 'minus') view.map.zoomOut();
    if (name === 'reset') {
      clear();
      view.reset();
    }
    if (name === 'full') {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (root.requestFullscreen) root.requestFullscreen();
      else root.classList.toggle('geo-full');
    }
  }
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button?.hasAttribute('data-previous')) previous();
    if (button?.dataset.tab) switchTab(button.dataset.tab);
    if (button?.dataset.command) command(button.dataset.command);
    if (button?.hasAttribute('data-clear')) {
      clear();
      view?.reset();
    }
    const article = event.target.closest('article');
    if (article && !event.target.closest('a,details'))
      select(article.dataset.key);
  });
  results.addEventListener(
    'toggle',
    (event) => {
      const item = matches.find(
        (x) => x.id === event.target.closest('article')?.dataset.key,
      );
      if (item && event.target.open)
        details(event.target.querySelector('.geo-extra'), item);
    },
    true,
  );
  area.onclick = () => {
    bounds = view.map.getBounds();
    area.hidden = true;
    filter();
  };
  root.addEventListener('change', (event) => {
    if (!filters.includes(event.target)) return;
    if (event.target === province) ward.value = '';
    bounds = null;
    area.hidden = true;
    populate();
    clearTimeout(timer);
    timer = setTimeout(() => filter(true), 120);
  });
  search.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => filter(true), 230);
  };
  window.addEventListener('site-language-change', () => {
    populate();
    filter();
  });
  const mapError = () =>
    notify('Không tải được bản đồ. Danh sách vẫn khả dụng.');
  createMap(
    $('.geo-canvas'),
    (selectId) => select(selectId, true),
    () => (area.hidden = false),
    mapError,
  )
    .then((controller) => {
      view = controller;
      view.show(matches);
      if (position) view.locate(position);
    })
    .catch(mapError);
  switchTab('showrooms');
  locate();
}
