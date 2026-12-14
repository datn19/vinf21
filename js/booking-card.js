import { privateApi } from './member.js';
import { products, money } from '../data/products.js';
import { vehicleAsset } from '../data/vehicle-media.js';
import { localURL } from './routes.js';
import { localizeText as t, currentLocale } from './language.js';
import { exteriorColors } from '../data/exterior-colors.js';

export const unverifiedPickup =
  'Điểm nhận xe mô phỏng. Dịch vụ giao xe chưa được xác minh.';
export const unverified =
  'Dịch vụ lái thử tại địa điểm này chưa được xác minh.';
export const serviceLabels = {
  maintenance: 'Bảo dưỡng',
  repair: 'Sửa chữa',
  'battery-check': 'Kiểm tra pin',
};
const bookingLabels = {
  orders: ['Đã lưu đơn hàng mô phỏng', 'Xem đơn hàng', 'Hủy đơn hàng'],
  'test-drives': [
    'Đã lưu đăng ký lái thử',
    'Xem đăng ký',
    'Hủy đăng ký lái thử',
  ],
  'service-bookings': [
    'Đã lưu lịch bảo dưỡng',
    'Xem lịch bảo dưỡng',
    'Hủy lịch bảo dưỡng',
  ],
  'accessory-orders': [
    'Đã lưu đơn phụ kiện',
    'Xem đơn phụ kiện',
    'Hủy đơn phụ kiện',
  ],
};
const states = {
  pending: 'Chờ xác nhận',
  cancelled: 'Đã hủy',
  confirmed: 'Đã xác nhận',
  completed: 'Hoàn tất',
  fulfilled: 'Hoàn tất',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
};
function el(tag, cls = '', text = '') {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
}
function ask(row, service) {
  const d = el('dialog', 'booking-confirm');
  d.setAttribute('aria-labelledby', 'cancel-title');
  const title = el('h3', '', t('Xác nhận hủy?'));
  title.id = 'cancel-title';
  const keep = el('button', 'button secondary', t('Quay lại'));
  const yes = el('button', 'button', t(bookingLabels[service][2]));
  keep.type = yes.type = 'button';
  keep.onclick = () => d.close();
  yes.onclick = () => d.close('yes');
  const actions = el('div', 'booking-tools');
  actions.append(keep, yes);
  d.append(
    title,
    el(
      'p',
      '',
      (row.vehicleSnapshot.name || t('Đơn phụ kiện')) + ' · ' + row.code,
    ),
    actions,
  );
  if (['orders', 'test-drives'].includes(service))
    actions.before(el('p', '', t('Giao dịch sẽ bị xóa vĩnh viễn khỏi hồ sơ.')));
  document.body.append(d);
  const reset = () => d.close();
  window.addEventListener('memberchange', reset, { once: true });
  return new Promise((resolve) => {
    d.onclose = () => {
      window.removeEventListener('memberchange', reset);
      d.remove();
      resolve(d.returnValue === 'yes');
    };
    d.showModal();
    keep.focus();
  });
}
function carImage(row) {
  const p = products.find(
    (x) => x.id === row.vehicleId || x.detailPath === row.vehicleId,
  );
  const palette = exteriorColors[row.vehicleId]?.colors;
  const paint = palette?.find((c) => c.name === row.vehicleSnapshot.color);
  const fallback = vehicleAsset(p?.image);
  const img = el('img', 'booking-photo');
  img.alt = row.vehicleSnapshot.name;
  img.onerror = () => {
    if (fallback && img.src !== localURL(fallback))
      img.src = localURL(fallback);
    else img.remove();
  };
  const src = paint?.image || fallback;
  if (src) img.src = localURL(src);
  return img;
}
function dateLabel(value) {
  return new Date(value).toLocaleDateString(currentLocale(), {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
export function renderBooking(root, row, service, receipt = false) {
  const labels = bookingLabels[service],
    s = row.vehicleSnapshot,
    cancelled = row.status === 'cancelled';
  const card = el(
    'article',
    'booking-card' + (receipt ? ' booking-receipt' : ''),
  );
  const top = el('div', 'booking-top');
  const ref = el('strong', 'booking-ref', row.code);
  ref.translate = false;
  top.append(
    ref,
    el(
      'span',
      'mp-status ' + (row.status === 'pending' ? 'is-pending' : ''),
      t(states[row.status] || row.status),
    ),
  );
  const main = el('div', 'booking-model'),
    info = el('div');
  info.append(
    el('h3', '', s.name || t('Đơn phụ kiện')),
    el(
      'p',
      '',
      [s.variant, s.color].filter((x) => x && x !== s.name).join(' · '),
    ),
  );
  if (row.priceSnapshot)
    info.append(el('strong', 'booking-total', money(row.priceSnapshot.amount)));
  if (s.date)
    info.append(
      el('strong', 'booking-total', dateLabel(s.date + 'T00:00:00+07:00')),
    );
  if (!s.items) main.append(carImage(row));
  main.append(info);
  if (s.items) {
    const items = el('ul', 'booking-items');
    for (const item of s.items)
      items.append(
        el(
          'li',
          '',
          item.name + ' × ' + item.quantity + ' · ' + money(item.unitPrice),
        ),
      );
    info.append(items);
  }
  if (receipt) {
    const result = el('div', 'booking-result');
    result.tabIndex = -1;
    result.setAttribute('role', 'status');
    result.append(
      el('span', 'booking-check', '✓'),
      el('h2', '', t(cancelled ? 'Đã hủy' : labels[0])),
    );
    card.append(result);
  }
  card.append(top, main);
  const details = el('dl', 'booking-data');
  const pair = (name, value) => {
    if (value) details.append(el('dt', '', t(name)), el('dd', '', value));
  };
  pair('Showroom', s.showroom);
  pair('Địa chỉ', s.address);
  if (s.service) pair('Dịch vụ', t(serviceLabels[s.service]));
  pair('Tỉnh/thành', s.province);
  if (s.accessory) pair('Phụ kiện', t(s.accessory));
  if (row.createdAt) pair('Ngày tạo', dateLabel(row.createdAt));
  if (receipt) card.append(details);
  if (service === 'test-drives' && s.serviceVerified !== true)
    card.append(el('p', 'booking-note', t(unverified)));
  if (service === 'orders' && s.serviceVerified === false)
    card.append(el('p', 'booking-note', t(unverifiedPickup)));
  const more = el('div', 'booking-more');
  more.hidden = true;
  if (!receipt) more.append(details);

  const tools = el('div', 'booking-tools'),
    message = el('p', 'booking-message');
  message.setAttribute('role', 'status');
  if (row.mailStatus && row.mailStatus !== 'duplicate') {
    message.textContent = t(
      row.mailStatus === 'accepted'
        ? 'Gmail đã tiếp nhận thư xác nhận.'
        : row.mailStatus === 'unknown'
          ? 'Chưa xác định được trạng thái gửi email.'
          : 'Đã lưu thay đổi nhưng chưa gửi được email xác nhận.',
    );
  }
  const view = el(
    'button',
    receipt ? 'button' : 'booking-link',
    t(receipt ? labels[1] : 'Chi tiết'),
  );
  view.type = 'button';
  if (!receipt) view.setAttribute('aria-expanded', 'false');
  view.onclick = async () => {
    if (receipt) {
      const { showProfile } = await import('./profile.js');
      return showProfile(service, row._id);
    }
    more.hidden = !more.hidden;
    view.setAttribute('aria-expanded', String(!more.hidden));
    view.textContent = t(more.hidden ? 'Chi tiết' : 'Thu gọn');
  };
  if (!row.deleted) tools.append(view);
  const canCancel =
    row.status === 'pending' &&
    (!row.scheduledAt || Date.parse(row.scheduledAt) >= Date.now());
  if (canCancel) {
    const cancel = el('button', 'booking-cancel', t(labels[2]));
    cancel.type = 'button';
    cancel.onclick = async () => {
      cancel.disabled = true;
      try {
        if (!(await ask(row, service)) || !root.isConnected) return;
        message.textContent = t('Đang xử lý…');
        const updated = await privateApi(service + '/' + row._id + '/cancel', {
          method: 'POST',
        });
        if (updated.deleted && !receipt) root.remove();
        else renderBooking(root, { ...row, ...updated }, service, receipt);
        window.dispatchEvent(
          new CustomEvent('booking-cancelled', {
            detail: { ...updated, id: row._id, service },
          }),
        );
      } catch (error) {
        if (error.status === 404 && ['orders', 'test-drives'].includes(service)) {
          if (!receipt) root.remove();
          else renderBooking(root, { ...row, status: 'cancelled', deleted: true, mailStatus: null }, service, true);
          window.dispatchEvent(new CustomEvent('booking-cancelled', {
            detail: { id: row._id, service, deleted: true, alreadyMissing: true },
          }));
          return;
        }
        if (error.status === 409) {
          try {
            const fresh = await privateApi(service + '/' + row._id);
            renderBooking(root, fresh, service, receipt);
            return;
          } catch {}
        }
        message.textContent = t(
          'Không thể kết nối tài khoản. Vui lòng thử lại.',
        );
      } finally {
        cancel.disabled = false;
      }
    };
    tools.append(cancel);
  }
  if (receipt) {
    const home = el('a', 'booking-link', t('Về trang chủ'));
    home.href = localURL('index.html');
    tools.append(home);
  }
  card.append(more, tools, message);
  root.replaceChildren(card);
}
