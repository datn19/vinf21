import { renderBooking, unverified, unverifiedPickup } from './booking-card.js';
import { showLoadError } from './load-error.js';
import { allPublic, readLocations } from './api.js';
import { privateApi } from './member.js';
import { loadAuth } from './firebase-auth.js';
import { typePicker } from './tool-vehicle-picker.js';
import { localizeText as t } from './language.js';
import { products } from '../data/products.js';
export const renderTestDrive = (main) => workflow(main);
export async function workflow(main, shop) {
  const order = Boolean(shop);
  const service = order ? 'orders' : 'test-drives';
  main.innerHTML =
    '<section class="container narrow workflow"><p class="eyebrow">Mô phỏng đồ án · Không tạo giao dịch hoặc lịch hẹn thật.</p><h1>' +
    (order ? 'Đặt xe mô phỏng' : 'Đăng ký lái thử mô phỏng') +
    '</h1><form><fieldset>' +
    typePicker +
    '<label>Mẫu xe<select required name="vehicleId"></select></label><label>Phiên bản<select required name="variantId"></select></label>' +
    (shop?.markup || '') +
    '</fieldset><fieldset><label>Tỉnh/thành<select name="province" required></select></label><label>Showroom<select required name="showroomId"></select></label>' +
    (order
      ? shop.options
      : '<label>Ngày dự kiến<input name="date" required type="date"></label><label>Số điện thoại<input type="tel" name="phone" required pattern="(0|[+]84)[35789][0-9]{8}"></label>') +
    '</fieldset><output></output><p role="status">…</p><button type="button" class="button secondary" data-back hidden>Quay lại</button> <button class="button" disabled>Tiếp tục</button></form></section>';
  const receipt = document.createElement('div');
  const warning = document.createElement('p');
  warning.className = 'booking-note';
  warning.hidden = true;
  const form = main.querySelector('form'),
    f = form.elements,
    [one, two] = form.querySelectorAll('fieldset'),
    out = form.querySelector('output'),
    status = form.querySelector('[role=status]'),
    back = form.querySelector('[data-back]'),
    go = form.querySelector('button:not([data-back])');
  form.after(receipt);
  f.showroomId.closest('label').after(warning);
  let savedRow, locationError, locationRequest;
  let stage = order ? 1 : 2,
    rows,
    places = [],
    active,
    ready = false,
    serial = 0,
    uid,
    requestId,
    busy = false;
  function show() {
    form.hidden = stage === 4;
    main.querySelector('h1').hidden = form.hidden;
    const place = places.find((p) => p.id === f.showroomId.value);
    warning.textContent = [
      place?.address,
      place &&
        place.serviceVerified === false &&
        t(order ? unverifiedPickup : unverified),
    ]
      .filter(Boolean)
      .join(' · ');
    warning.hidden = !warning.textContent;
    one.hidden = (stage > 1 && order) || stage > 2;
    two.hidden = stage !== 2;
    one.disabled = one.hidden;
    two.disabled = two.hidden;
    back.hidden = stage === (order ? 1 : 2) || stage === 4;
    go.hidden = stage === 4;
    go.textContent = t(stage === 3 ? 'Xác nhận' : 'Tiếp tục');
    go.disabled = busy || !active || (!ready && stage === 2);
    if (stage < 3) out.textContent = shop?.preview(f, active, stage) || '';
    if (order)
      main.querySelector('h1').textContent =
        stage + '/4 · ' + t('Đặt xe mô phỏng');
  }
  const options = (select, items) =>
    select.replaceChildren(...items.map((x) => new Option(x.name, x.id)));
  function province() {
    options(
      f.showroomId,
      places.filter((p) => p.province === f.province.value),
    );
    ready = !!f.showroomId.value;
  }
  async function model() {
    locationRequest?.abort();
    locationRequest = new AbortController();
    const n = ++serial;
    locationError = null;
    active = rows.find((x) => x.id === f.vehicleId.value);
    options(f.variantId, active?.variants || []);
    shop?.colors(f, active);
    places = [];
    options(f.province, []);
    province();
    status.textContent = t('Đang tải…');
    show();
    if (!active) {
      status.textContent = t('Chưa có dữ liệu.');
      return;
    }
    try {
      const data = await readLocations(
        'locations/' + (order ? 'pickup' : 'test-drive') + '/' + active.id,
        locationRequest.signal,
      );
      if (n !== serial) return;
      places = data;
      options(
        f.province,
        [...new Set(data.map((x) => x.province))]
          .sort()
          .map((id) => ({ id, name: id })),
      );
      province();
      status.textContent = ready
        ? ''
        : t('Chưa có showroom được xác minh cho dịch vụ này.');
    } catch (error) {
      if (n === serial) {
        locationError = error;
        showLoadError(status, error, model);
      }
    }
    show();
  }
  function types(initial) {
    options(
      f.vehicleId,
      rows.filter((x) => x.type === f.vehicleType.value),
    );
    if (initial) f.vehicleId.value = initial.id;
    return model();
  }
  try {
    rows = (
      await allPublic('vehicles', 45).catch(async () => {
        const { vehicleSpecifications } =
          await import('../data/vehicle-specifications.js');
        return vehicleSpecifications.map((v) => {
          const p = products.find((p) => (p.detailPath || p.id) === v.id);
          return {
            ...v,
            productId: p?.id,
            type:
              v.id === 'drgnfly' || v.id === 'ebus'
                ? 'other'
                : p?.group === 'scooter'
                  ? 'scooter'
                  : 'car',
          };
        });
      })
    ).filter((x) =>
      products.some((p) => p.id === x.productId && p.group !== 'historical'),
    );
    if (order) rows = shop.available(rows);
    const param = new URLSearchParams(location.search).get('model');
    const initial = rows.find(
      (x) =>
        ['car', 'scooter'].includes(x.type) &&
        (x.productId === param || x.id === param),
    );
    f.vehicleType.value = initial?.type || shop?.type || 'car';
    if (!order)
      f.date.min = new Date(Date.now() + 7 * 3600000)
        .toISOString()
        .slice(0, 10);
    types(initial);
  } catch {
    status.textContent = t('Không thể tải dữ liệu. Vui lòng thử lại.');
    return;
  }
  form.onchange = (e) => {
    requestId = null;
    if (e.target === f.vehicleType) return types();
    if (e.target === f.vehicleId) return model();
    if (e.target === f.variantId) shop?.colors(f, active);
    if (e.target === f.province) province();
    show();
  };
  back.onclick = () => {
    stage--;
    status.textContent =
      stage === 2 && !ready
        ? t('Chưa có showroom được xác minh cho dịch vụ này.')
        : '';
    if (stage === 2 && locationError)
      showLoadError(status, locationError, model);
    show();
  };
  window.addEventListener('memberchange', () => {
    if (stage >= 3) {
      receipt.replaceChildren();
      savedRow = null;
      uid = undefined;
      requestId = null;
      stage = 2;
      status.textContent = '';
      show();
    }
  });
  window.addEventListener('site-language-change', () => {
    if (stage === 4 && savedRow)
      renderBooking(receipt, savedRow, service, true);
    else if (stage < 3) show();
  });
  window.addEventListener('booking-cancelled', (event) => {
    if (
      savedRow &&
      savedRow._id === event.detail.id &&
      savedRow.status !== 'cancelled'
    ) {
      savedRow.status = 'cancelled';
      savedRow.mailStatus = event.detail.mailStatus ?? null;
      savedRow.deleted = event.detail.deleted === true;
      renderBooking(receipt, savedRow, service, true);
    }
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy || stage === 4) return;
    if (stage === 1) {
      if (!ready && locationError) showLoadError(status, locationError, model);
      stage++;
      show();
      return;
    }
    if (!ready) return;
    busy = true;
    back.disabled = go.disabled = true;
    status.textContent = '…';
    try {
      const { auth } = await loadAuth();
      const u = auth.currentUser;
      if (!u) {
        document.querySelector('#account-notice').showModal();
        status.textContent = t('Vui lòng đăng nhập.');
        return;
      }
      if (!u.emailVerified) {
        await u.reload();
        await u.getIdToken(true);
        if (!u.emailVerified) {
          status.textContent = t('Vui lòng xác minh email.');
          return;
        }
      }
      const b = {
        vehicleId: active.id,
        variantId: f.variantId.value,
        showroomId: f.showroomId.value,
        province: f.province.value,
        ...(order
          ? shop.fields(f)
          : { date: f.date.value, phone: f.phone.value }),
      };
      if (stage === 2) {
        uid = u.uid;
        requestId ??= crypto.randomUUID();
        const p = await privateApi('auth/sync', { method: 'POST' }, uid);
        if (auth.currentUser !== u) return;
        out.textContent = [
          p.displayName,
          p.email,
          active.name,
          f.variantId.selectedOptions[0].text !== active.name &&
            f.variantId.selectedOptions[0].text,
          f.province.value,
          f.showroomId.selectedOptions[0].text,
          order ? shop.preview(f, active, stage) : b.date,
          b.phone,
          warning.textContent,
        ]
          .filter(Boolean)
          .join(' · ');
        stage = 3;
        status.textContent = '';
        return;
      }
      if (uid !== u.uid) {
        back.onclick();
        return;
      }
      const saved = await privateApi(
        service,
        { method: 'POST', body: { ...b, requestId } },
        uid,
      );
      savedRow = saved;
      renderBooking(receipt, savedRow, service, true);
      stage = 4;
      out.textContent = status.textContent = '';
      requestAnimationFrame(() =>
        receipt.querySelector('.booking-result')?.focus(),
      );
    } catch (error) {
      status.textContent = t(
        error.status === 409
          ? 'Yêu cầu đã tồn tại. Hãy kiểm tra hồ sơ.'
          : 'Kiểm tra thông tin và thử lại.',
      );
    } finally {
      busy = false;
      back.disabled = false;
      show();
    }
  };
}
