import { loadLocatorData } from './locator-data.js';
import { locations as historicalLocations } from '../data/destination-content.js';
import { localURL } from './routes.js';
import { escapeHTML as esc } from './destination-shared.js';
import {
  hasCoordinates,
  directions,
  addressText,
  searchText,
} from './locator-quality.js';

const normalize = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
const mounted = new WeakMap();
const libraries = new Map();
const PAGE_SIZE = 30;
const unique = (values) => [...new Set(values.filter(Boolean))];
function addressMarkup(item) {
  const text = addressText(item);
  const separator = text.indexOf(': ');
  if (separator === -1) return esc(text);
  return `${esc(text.slice(0, separator + 1))} <span translate="no">${esc(text.slice(separator + 2))}</span>`;
}

function locationDetails(item) {
  const coordinates = hasCoordinates(item)
    ? '<p class="locator-note">' +
      (item.coordinateStatus === 'AREA_REPRESENTATIVE'
        ? 'Điểm đại diện khuôn viên (tham khảo): '
        : 'Tọa độ nguồn: ') +
      '<span translate="no">' + item.lat.toFixed(6) +
      ', ' +
      item.lng.toFixed(6) +
      '.</span> Chưa xác minh lối vào.</p>'
    : '';
  const source = item.addressSource
    ? '<a href="' +
      esc(item.addressSource) +
      '" target="_blank" rel="noopener">Nguồn địa chỉ · ' +
      esc(item.addressVerifiedDate) +
      '</a>'
    : '';
  const issue = item.verificationIssues?.some(
    (x) => x.field === 'historicalWard',
  )
    ? '<p class="locator-note">Các nguồn ghi phường khác nhau; cần xác nhận lại địa chỉ.</p>'
    : '';
  return (
    '<p data-address-confidence="' +
    esc(item.addressConfidence) +
    '">' +
    addressMarkup(item) +
    '</p><p translate="no">' +
    esc(item.province) +
    '</p>' +
    coordinates +
    issue +
    source +
    '<p class="locator-note">Hoạt động: chưa được xác nhận.</p>'
  );
}
function directionLink(item) {
  const url = directions(item);
  return url
    ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">Chỉ đường</a>'
    : '<span>Chưa đủ thông tin chỉ đường</span>';
}
function distance(from, item) {
  if (!hasCoordinates(item)) return Infinity;
  const rad = (value) => (value * Math.PI) / 180;
  const a =
    Math.sin(rad(item.lat - from.latitude) / 2) ** 2 +
    Math.cos(rad(from.latitude)) *
      Math.cos(rad(item.lat)) *
      Math.sin(rad(item.lng - from.longitude) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function script(path) {
  if (!libraries.has(path)) {
    const promise = new Promise((resolve, reject) => {
      const node = document.createElement('script');
      node.src = localURL(path);
      node.onload = resolve;
      node.onerror = () => {
        node.remove();
        libraries.delete(path);
        reject(new Error(path));
      };
      document.head.append(node);
    });
    libraries.set(path, promise);
  }
  return libraries.get(path);
}
// Biểu tượng cùng nét SVG; không suy loại xe khi nguồn chưa xác định.
function categoryIcon(category) {
  const kind = category.includes('đổi pin')
    ? 'swap'
    : category.includes('xưởng') || category.includes('dịch vụ')
      ? 'service'
      : category.startsWith('Trạm')
        ? 'charging'
        : 'showroom';
  const paths = {
    swap: 'M4 7h14l-3-3M20 17H6l3 3M20 7v4M4 17v-4',
    service: 'M14 4a5 5 0 0 0-6 6L3 15l6 6 5-5a5 5 0 0 0 6-6l-4 4-5-5 3-5Z',
    charging: 'm13 2-8 12h6l-1 8 9-13h-6l1-7Z',
    showroom: 'M3 10h18M5 10v11h14V10M3 10l3-7h12l3 7M9 21v-7h6v7',
  };
  return {
    kind,
    html: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[kind]}"/></svg>`,
  };
}
const licenseLabels = new Map([
  [
    'Factual reference; no open licence claimed',
    'Thông tin tham khảo; chưa xác nhận giấy phép mở.',
  ],
  [
    'Public factual reference; no bulk directory redistribution license asserted',
    'Thông tin tham khảo công khai; chưa xác nhận quyền phân phối lại toàn bộ danh mục.',
  ],
]);

function licenseLabel(license) {
  return licenseLabels.get(license) || license || 'Theo đơn vị công bố';
}

function provenance(item) {
  const tags = item.originalOsmTags || {};
  const sockets = Object.entries(tags).filter(([key]) =>
    /^socket:[^:]+(:output)?$/.test(key),
  );
  return `<details class="locator-provenance"><summary>Nguồn & thông tin địa điểm</summary>${locationDetails(item)}${item.phone ? `<p><span>Điện thoại theo nguồn:</span> <span translate="no">${esc(item.phone)}</span></p>` : ''}${item.openingHours ? `<p><span>Giờ theo nguồn:</span> ${esc(item.openingHours)}</p>` : ''}${sockets.length ? `<p>Đầu sạc theo nguồn OSM (chưa xác nhận hiện trạng): ${sockets.map(([key, value]) => esc(key.replace('socket:', '')) + ': ' + esc(value)).join(' · ')}</p>` : ''}<p>${esc(item.note || '')}</p><a href="${esc(item.source)}" target="_blank" rel="noopener">${esc(item.sourceLabel || 'Nguồn địa điểm')} · ${esc(item.verifiedDate || '')}</a><p class="locator-note"><span>Giấy phép/nguồn gốc:</span> ${esc(licenseLabel(item.license))}</p></details>`;
}
export async function mountLocator(main) {
  mounted.get(main)?.();
  let disposed = false;
  const controller = new AbortController();
  let observer;
  let map;
  let searchTimer;
  const dispose = () => {
    disposed = true;
    controller.abort();
    clearTimeout(searchTimer);
    observer?.disconnect();
    map?.remove();
    window.removeEventListener('pagehide', dispose);
  };
  mounted.set(main, dispose);
  window.addEventListener('pagehide', dispose, { once: true });
  main.innerHTML =
    '<section class="container locator-heading" role="status"><h1>Tìm Showroom & Trạm sạc</h1><p>Đang tải dữ liệu địa điểm…</p></section>';
  let locations;
  let fallback;
  try {
    ({ locations, fallback } = await loadLocatorData(controller.signal));
  } catch {
    if (!disposed)
      main.innerHTML =
        '<section class="container locator-heading" role="alert"><h1>Chưa tải được dữ liệu địa điểm</h1><p>Vui lòng kiểm tra kết nối và <a href="">tải lại trang</a>.</p></section>';
    return dispose;
  }
  if (disposed) return dispose;
  if (!locations.length) {
    main.innerHTML = '<section class="container locator-heading"><h1>Tìm Showroom & Trạm sạc</h1><p role="status">Danh mục hiện chưa có địa điểm.</p></section>';
    return dispose;
  }
  const indexed = new Map(
    locations.map((x) => [x.id, normalize(searchText(x))]),
  );
  for (const file of [
    'assets/vendor/leaflet/leaflet.css',
    'assets/vendor/leaflet/cluster.css',
    'assets/vendor/leaflet/cluster-default.css',
    'css/location-locator.css',
  ]) {
    if (
      [...document.querySelectorAll('link[rel=stylesheet]')].some(
        (link) => link.href === localURL(file),
      )
    )
      continue;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = localURL(file);
    document.head.append(link);
  }
  const categories = unique(locations.map((item) => item.category));
  main.innerHTML = `<section class="container locator-heading"><h1>Tìm Showroom & Trạm sạc</h1><p>${locations.length} địa điểm tham khảo có nguồn, gồm ${locations.filter(hasCoordinates).length} điểm bản đồ. Độ phủ còn thiếu; chưa có trạng thái sạc trực tiếp. Xem nhãn địa chỉ và nguồn trước khi đi. <a href="https://vinfastauto.com/vn_vi/tim-kiem-showroom-tram-sac" target="_blank" rel="noopener">Tra cứu chính thức VinFast</a>.</p>${fallback ? '<p role="status" data-locator-fallback>Không tải được danh mục JSON. Đang dùng dữ liệu dự phòng của website.</p>' : ''}</section>
  <section class="container locator"><div class="locator-switch"><button type="button" data-view="list" aria-pressed="true">Danh sách</button><button type="button" data-view="map" aria-pressed="false">Bản đồ</button></div><aside class="locator-sidebar"><form class="locator-filters" role="search"><label>Tên hoặc địa chỉ<input name="query" type="search" placeholder="Tìm địa điểm" maxlength="150"></label><label>Tỉnh/thành phố<select name="province"><option value="">Tất cả khu vực có dữ liệu</option>${unique(
    locations.map((x) => x.province),
  )
    .map((x) => `<option translate="no">${esc(x)}</option>`)
    .join(
      '',
    )}</select></label><label>Phường/xã (theo nguồn, tham khảo)<select name="ward" disabled><option value="">Chưa có dữ liệu phường/xã</option></select></label><fieldset><legend>Loại địa điểm</legend><div class="locator-category-options">${categories.map((category, index) => `<label><input type="checkbox" name="category" value="${index}">${esc(category)}</label>`).join('')}</div></fieldset><div class="locator-actions"><button type="reset">Xóa bộ lọc</button><button type="button" data-near>Gần tôi</button></div></form><p data-count role="status"></p><p data-geo role="status"></p><div class="locator-results" aria-label="Kết quả địa điểm"></div><nav class="locator-pagination" aria-label="Trang kết quả"><button type="button" data-page="prev" aria-label="Trang trước">←</button><span data-page-status role="status"></span><button type="button" data-page="next" aria-label="Trang sau">→</button></nav></aside><div class="locator-map-panel"><button type="button" data-map-reset>Đặt lại bản đồ</button><p data-map-status role="status">Đang tải bản đồ…</p><div id="locator-map" aria-label="Bản đồ địa điểm"></div></div></section>
  <section class="container locator-sources"><details><summary>Nguồn dữ liệu & giới hạn phạm vi</summary><p>Dữ liệu ODbL © <a href="https://blokvolt.com/charging-stations/download/">BlokVolt</a>, cộng tác viên <a href="https://www.openstreetmap.org/copyright">OpenStreetMap — ODbL</a>. Tọa độ lấy từ điểm nguồn hoặc điểm đại diện bên trong khuôn viên, chưa xác minh lối vào. Một địa điểm sử dụng dữ liệu © <a href="https://openchargemap.org/site/poi/details/267276">Open Charge Map</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), đối chiếu địa chỉ VinFast. Đường gần ghim và địa giới được đối chiếu ngoại tuyến từ <a href="https://download.geofabrik.de/asia/vietnam.html">OSM / Geofabrik (ODbL)</a>; chỉ dùng tham khảo, không phải địa chỉ hoặc lối vào được hãng xác nhận. Các địa chỉ từ hãng/đại lý có nguồn riêng, không có giấy phép dữ liệu mở. Hãy xác nhận với đơn vị vận hành trước khi đi.</p><details><summary>Địa chỉ trong các bài công bố cũ của VinFast (2022–2023)</summary>${historicalLocations.map((x) => `<p><strong translate="no">${esc(x.title)}</strong> — <span translate="no">${esc(x.address)}</span>. <a href="${esc(x.url)}" target="_blank" rel="noopener">Nguồn ${esc(x.date)}</a>. Chưa đủ tọa độ để đưa lên bản đồ.</p>`).join('')}</details></details></section>`;
  const root = main.querySelector('.locator'),
    form = root.querySelector('form'),
    results = root.querySelector('.locator-results');
  const status = root.querySelector('[data-map-status]'),
    geo = root.querySelector('[data-geo]');
  let cluster,
    origin,
    filtered = locations,
    selected,
    request = 0,
    page = 0;
  const markers = new Map();
  function fit() {
    if (!map) return;
    const mapped = filtered.filter(hasCoordinates);
    if (mapped.length)
      map.fitBounds(
        mapped.map((x) => [x.lat, x.lng]),
        { padding: [35, 35], maxZoom: 15, animate: false },
      );
    else map.setView([16.1, 106.3], 5);
  }
  function view(value) {
    root.dataset.view = value;
    root
      .querySelectorAll('[data-view]')
      .forEach((button) =>
        button.setAttribute(
          'aria-pressed',
          String(button.dataset.view === value),
        ),
      );
    if (map) {
      map.invalidateSize();
      fit();
    }
  }
  function focus(id) {
    selected = id;
    const index = filtered.findIndex((x) => x.id === id);
    if (index >= 0 && Math.floor(index / PAGE_SIZE) !== page) {
      page = Math.floor(index / PAGE_SIZE);
      renderCards();
    }
    results
      .querySelectorAll('article')
      .forEach((card) =>
        card.classList.toggle('is-selected', card.dataset.id === id),
      );
    if (!map) return;
    view('map');
    map.invalidateSize();
    const marker = markers.get(id);
    if (marker) cluster.zoomToShowLayer(marker, () => marker.openPopup());
  }
  function renderCards() {
    const slice = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    results.innerHTML = slice.length
      ? slice
          .map(
            (x) =>
              `<article data-id="${esc(x.id)}" ${hasCoordinates(x) ? 'tabindex="0" aria-labelledby="locator-name-' + esc(x.id) + ' locator-view-' + esc(x.id) + '"' : ''} class="${x.id === selected ? 'is-selected' : ''}"><h2 id="locator-name-${esc(x.id)}" translate="no">${esc(x.name)}</h2><p class="locator-category">${categoryIcon(x.category).html}${esc(x.category)}</p><p data-address-confidence="${esc(x.addressConfidence)}">${addressMarkup(x)}</p>${origin && hasCoordinates(x) ? `<p>Khoảng ${distance(origin, x).toFixed(1)} km đường chim bay</p>` : ''}<div class="locator-actions">${hasCoordinates(x) ? `<button type="button" id="locator-view-${esc(x.id)}" data-focus="${esc(x.id)}">Xem trên bản đồ</button>` : '<span>Chưa có tọa độ xác minh</span>'}${directionLink(x)}</div>${provenance(x)}</article>`,
          )
          .join('')
      : '<p class="locator-empty">Không tìm thấy địa điểm phù hợp. Hãy xóa hoặc đổi bộ lọc.</p>';
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    root.querySelector('[data-page-status]').textContent =
      `${page + 1} / ${pages}`;
    root.querySelector('[data-page=prev]').disabled = page === 0;
    root.querySelector('[data-page=next]').disabled = page + 1 >= pages;
    results.scrollTop = 0;
  }
  function render() {
    if (disposed) return;
    const query = normalize(form.elements.query.value.trim()),
      province = form.elements.province.value,
      ward = form.elements.ward.value;
    const types = [...form.querySelectorAll('[name=category]:checked')].map(
      (x) => categories[Number(x.value)],
    );
    filtered = locations.filter(
      (x) =>
        (!query || indexed.get(x.id).includes(query)) &&
        (!province || x.province === province) &&
        (!ward || x.ward === ward) &&
        (!types.length || types.includes(x.category)),
    );
    if (origin)
      filtered.sort((a, b) => distance(origin, a) - distance(origin, b));
    root.querySelector('[data-count]').textContent =
      `${filtered.length} địa điểm · ${filtered.filter(hasCoordinates).length} có tọa độ${origin ? ' · sắp xếp theo khoảng cách đường chim bay' : ''}`;
    page = 0;
    renderCards();
    if (!map) return;
    map.closePopup();
    cluster.clearLayers();

    filtered.filter(hasCoordinates).forEach((item) => {
      let marker = markers.get(item.id);
      if (!marker) {
        const icon = categoryIcon(item.category);
        marker = L.marker([item.lat, item.lng], {
          title: item.name,
          icon: L.divIcon({
            className: 'locator-pin ' + icon.kind,
            html: icon.html,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          }),
        });
        marker.bindPopup(
          `<strong translate="no">${esc(item.name)}</strong>${locationDetails(item)}${directionLink(item)}${provenance(item)}`,
        );
        marker.on('add', () =>
          marker.getElement()?.setAttribute('translate', 'no'),
        );
        marker.on('click', () => {
          selected = item.id;
          page = Math.max(
            0,
            Math.floor(
              filtered.findIndex((x) => x.id === selected) / PAGE_SIZE,
            ),
          );
          renderCards();
          results
            .querySelectorAll('article')
            .forEach((card) =>
              card.classList.toggle(
                'is-selected',
                card.dataset.id === selected,
              ),
            );
          results
            .querySelector(`[data-id="${item.id}"]`)
            ?.scrollIntoView({ block: 'nearest' });
        });
        markers.set(item.id, marker);
      }
      cluster.addLayer(marker);
    });
    fit();
  }
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', (event) => {
    clearTimeout(searchTimer);
    if (event.target.name === 'query') searchTimer = setTimeout(render, 150);
    else if (event.target.name !== 'province') render();
  });
  form.elements.province.addEventListener('change', () => {
    const wards = unique(
      locations
        .filter((x) => x.province === form.elements.province.value)
        .map((x) => x.ward),
    );
    form.elements.ward.innerHTML =
      `<option value="">${wards.length ? 'Tất cả phường/xã có dữ liệu' : 'Chưa có dữ liệu đã xác minh'}</option>` +
      wards.map((x) => `<option translate="no">${esc(x)}</option>`).join('');
    form.elements.ward.disabled = !wards.length;
    render();
  });
  form.addEventListener('reset', () => {
    request++;
    clearTimeout(searchTimer);
    origin = null;
    geo.textContent = '';
    setTimeout(() => {
      form.elements.province.dispatchEvent(new Event('change'));
      render();
    }, 0);
  });
  root.querySelector('[data-near]').addEventListener('click', () => {
    if (!navigator.geolocation) {
      geo.textContent = 'Trình duyệt không hỗ trợ vị trí.';
      return;
    }
    const ticket = ++request;
    geo.textContent = 'Đang xác định vị trí…';
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (disposed || ticket !== request) return;
        origin = position.coords;
        geo.textContent =
          'Khoảng cách ước tính theo đường chim bay; vị trí chỉ dùng trong phiên này.';
        render();
      },
      (error) => {
        if (!disposed && ticket === request)
          geo.textContent =
            error.code === 1
              ? 'Bạn chưa cho phép truy cập vị trí. Vẫn có thể tìm bằng bộ lọc.'
              : 'Không lấy được vị trí. Vui lòng thử lại.';
      },
      { timeout: 10000, maximumAge: 60000, enableHighAccuracy: false },
    );
  });
  results.addEventListener('click', (event) => {
    const button = event.target.closest('[data-focus]');
    if (button) focus(button.dataset.focus);
    else if (!event.target.closest('a, button, details')) {
      const card = event.target.closest('article[tabindex]');
      if (card) focus(card.dataset.id);
    }
  });
  results.addEventListener('keydown', (event) => {
    if (
      event.target.matches('article[tabindex]') &&
      ['Enter', ' '].includes(event.key)
    ) {
      event.preventDefault();
      focus(event.target.dataset.id);
    }
  });
  root.querySelectorAll('[data-page]').forEach((button) =>
    button.addEventListener('click', () => {
      page += button.dataset.page === 'next' ? 1 : -1;
      renderCards();
      results.querySelector('article')?.focus({ preventScroll: true });
    }),
  );
  root
    .querySelectorAll('[data-view]')
    .forEach((button) =>
      button.addEventListener('click', () => view(button.dataset.view)),
    );
  root.querySelector('[data-map-reset]').addEventListener('click', fit);
  view('list');
  render();
  try {
    await script('assets/vendor/leaflet/leaflet.js');
    await script('assets/vendor/leaflet/cluster.js');
    if (disposed) return dispose;
    map = L.map('locator-map', { zoomAnimation: false }).setView(
      [21.04, 105.83],
      11,
    );
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
      .on('tileerror', () => {
        status.textContent =
          'Không tải được nền bản đồ. Danh sách và chỉ đường vẫn dùng được.';
      })
      .addTo(map);
    cluster = L.markerClusterGroup({
      showCoverageOnHover: false,
      animate: false,
    });
    map.addLayer(cluster);
    status.textContent = '';
    render();
    observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(root.querySelector('.locator-map-panel'));
  } catch {
    if (disposed) return dispose;
    status.textContent =
      'Không tải được thư viện bản đồ. Bạn vẫn có thể dùng danh sách và Chỉ đường.';
  }
  return dispose;
}
