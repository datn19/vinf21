import { showLoadError } from './load-error.js';
import { allPublic, readLocations } from './api.js';
import { signedRequest } from './saved-tools.js';
import { typePicker } from './tool-vehicle-picker.js';
import { renderBooking, serviceLabels } from './booking-card.js';
import { localizeText as t } from './language.js';

export async function renderServiceBooking(main) {
  main.innerHTML =
    '<section class="container narrow workflow"><h1>Đặt lịch bảo dưỡng mô phỏng</h1><p>Mô phỏng đồ án · Không tạo giao dịch hoặc lịch hẹn thật.</p><form><fieldset>' +
    typePicker +
    '<label>Mẫu xe<select name="vehicleId" required></select></label><label>Tỉnh/thành<select name="province" required></select></label><label>Trung tâm dịch vụ<select name="showroomId" required></select></label><label>Dịch vụ<select name="service" required></select></label><label>Ngày dự kiến<input name="date" type="date" required></label></fieldset><p role="status">Đang tải…</p><button class="button" disabled>Xác nhận</button></form><div data-receipt></div></section>';
  const form = main.querySelector('form'),
    f = form.elements,
    fields = form.querySelector('fieldset'),
    button = form.querySelector('button'),
    status = form.querySelector('[role=status]'),
    receipt = main.querySelector('[data-receipt]');
  const options = (select, rows) =>
    select.replaceChildren(...rows.map((x) => new Option(x.name, x.id)));
  let rows,
    places = [],
    revision = 0,
    locationRequest,
    requestId;
  f.date.min = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  function service() {
    options(
      f.service,
      (places.find((p) => p.id === f.showroomId.value)?.services || []).map(
        (id) => ({ id, name: t(serviceLabels[id]) }),
      ),
    );
    button.disabled = !f.service.value;
  }
  function province() {
    options(
      f.showroomId,
      places.filter((p) => p.province === f.province.value),
    );
    service();
  }
  async function loadPlaces() {
    locationRequest?.abort();
    locationRequest = new AbortController();
    const current = ++revision;
    places = [];
    options(f.province, []);
    province();
    status.textContent = t('Đang tải…');
    try {
      const data = f.vehicleId.value
        ? await readLocations(
            'service-locations/' + encodeURIComponent(f.vehicleId.value),
            locationRequest.signal,
          )
        : [];
      if (current !== revision) return;
      places = data;
      options(
        f.province,
        [...new Set(data.map((p) => p.province))]
          .sort()
          .map((id) => ({ id, name: id })),
      );
      province();
      status.textContent = data.length
        ? ''
        : t('Chưa có trung tâm phù hợp trong dữ liệu.');
    } catch (error) {
      if (current === revision) showLoadError(status, error, loadPlaces);
    }
  }
  function models() {
    options(
      f.vehicleId,
      rows.filter((v) => v.type === f.vehicleType.value),
    );
    return loadPlaces();
  }
  form.onchange = ({ target }) => {
    requestId = undefined;
    if (target === f.vehicleType) void models();
    if (target === f.vehicleId) void loadPlaces();
    if (target === f.province) province();
    if (target === f.showroomId) service();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    const values = Object.fromEntries(new FormData(form));
    const { vehicleId, showroomId, date, service } = values;
    if (!window.confirm(t('Xác nhận lịch mô phỏng?'))) return;
    requestId ??= crypto.randomUUID();
    button.disabled = fields.disabled = true;
    status.textContent = t('Đang xử lý…');
    try {
      const row = await signedRequest('service-bookings', {
        method: 'POST',
        body: {
          requestId,
          vehicleId,
          showroomId,
          province: values.province,
          date,
          service,
        },
      });
      renderBooking(receipt, row, 'service-bookings', true);
      form.hidden = true;
      receipt.querySelector('.booking-result')?.focus();
    } catch {
      status.textContent = t('Không thể lưu. Vui lòng thử lại.');
    } finally {
      fields.disabled = button.disabled = false;
    }
  };
  window.addEventListener('memberchange', () => {
    if (!form.hidden) return;
    receipt.replaceChildren();
    form.hidden = false;
    requestId = undefined;
    status.textContent = '';
  });
  window.addEventListener('site-language-change', () => {
    const value = f.service.value;
    service();
    f.service.value = value;
  });
  async function loadModels() {
    fields.disabled = true;
    status.textContent = t('Đang tải…');
    try {
      rows = await allPublic('vehicles', 45);
      fields.disabled = false;
      await models();
    } catch (error) {
      showLoadError(status, error, loadModels);
    }
  }
  await loadModels();
}
