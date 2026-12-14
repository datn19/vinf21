import { renderBooking } from './booking-card.js';
import { verifyMail } from './firebase-auth.js';
import { privateApi, change, failure } from './member.js';
import { products } from '../data/products.js';
import { vehicleAsset } from '../data/vehicle-media.js';
import { localURL } from './routes.js';
import { localizeText as t } from './language.js';

const categories = {
  orders: 'Đơn hàng',
  'service-bookings': 'Bảo dưỡng',
  'accessory-orders': 'Đơn phụ kiện',
  'test-drives': 'Lái thử',
  favorites: 'Yêu thích',
  history: 'Đã xem',
};

function node(tag, text = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
}
function action(text, fn, cls = '') {
  const b = node('button', t(text), cls);
  b.type = 'button';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn(b);
    } catch {
      failure();
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
function photo(path, cls) {
  const img = node('img', '', cls);
  img.alt = '';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => img.remove();
  img.src = path;
  return img;
}
function vehicle(id) {
  const v = products.find((x) => x.id === id || x.detailPath === id);
  const a = node('a', '', 'mp-car');
  if (v) {
    a.href = localURL(
      'pages/' +
        (v.detailPath ? v.detailPath + '.html' : 'product.html?id=' + v.id),
    );
    if (v.image) a.append(photo(localURL(vehicleAsset(v.image)), 'mp-thumb'));
  }
  return a;
}
export async function showProfile(first = 'orders', focusId) {
  if (document.getElementById('member-panel')) return;
  const panel = node('dialog', '', 'member-panel'),
    head = node('div', '', 'mp-head'),
    tabs = node('div', '', 'mp-tabs'),
    body = node('div', '', 'mp-body');
  panel.id = 'member-panel';
  panel.setAttribute('aria-label', t('Hồ sơ của tôi'));
  const close = action('×', () => panel.close(), 'mp-close');
  close.setAttribute('aria-label', t('Đóng'));
  const title = node('strong', t('Hồ sơ của tôi')),
    bar = node('div', '', 'mp-bar');
  bar.append(title, close);
  const notice = node('span', '', 'mp-notice');
  notice.setAttribute('role', 'status');
  const footer = node('div', '', 'mp-foot');
  footer.append(
    action('Đồng bộ ngôn ngữ và giao diện', async () => {
      await privateApi('users/preferences', {
        method: 'PUT',
        body: {
          language: document.documentElement.lang.slice(0, 2),
          theme: document.documentElement.dataset.theme,
        },
      });
      notice.textContent = '✓ ' + t('Đã lưu');
    }),
    notice,
  );
  panel.append(bar, head, tabs, body, footer);
  const lifecycle = new AbortController();
  panel.onclose = () => {
    lifecycle.abort();
    clearInterval(refreshTimer);
    panel.remove();
  };
  document.body.append(panel);
  panel.showModal();
  let current = first,
    version = 0,
    loadedPages = 1;
  const deletedBookings = new Set();
  const isRemovable = (path) => ['orders', 'test-drives'].includes(path);
  const refreshTimer = setInterval(refreshBookings, 30000);
  let checkingBookings = false;
  async function refreshBookings() {
    const path = current;
    if (!panel.open || document.hidden || !isRemovable(path) || checkingBookings) return;
    const generation = version;
    checkingBookings = true;
    try {
      const pages = loadedPages;
      const batches = await Promise.all(
        Array.from({ length: pages }, (_, i) => privateApi(path + '?page=' + (i + 1))),
      );
      if (generation !== version || !panel.open) return;
      const rows = batches.flat();
      const ids = [...body.querySelectorAll('[data-booking-id]')]
        .map((card) => card.dataset.bookingId).sort();
      if (ids.join(',') !== rows.map((row) => row._id).sort().join(','))
        await select(path, 1, batches);
    } catch {
      // Preserve the visible list during a temporary connection failure.
    } finally {
      checkingBookings = false;
    }
  }
  document.addEventListener('visibilitychange', refreshBookings, { signal: lifecycle.signal });
  window.addEventListener('online', refreshBookings, { signal: lifecycle.signal });
  window.addEventListener('booking-cancelled', ({ detail }) => {
    if (!detail.deleted) return;
    deletedBookings.add(detail.id);
    if (current === detail.service) {
      for (const card of body.querySelectorAll('[data-booking-id]'))
        if (card.dataset.bookingId === detail.id) card.remove();
      if (!body.children.length)
        body.append(node('p', t('Chưa có dữ liệu.'), 'mp-empty'));
    }
    const key = detail.alreadyMissing
      ? 'Giao dịch không còn trong hồ sơ.'
      : detail.mailStatus === 'accepted'
        ? 'Đã hủy. Gmail đã tiếp nhận thư xác nhận.'
        : detail.mailStatus === 'unknown'
          ? 'Đã hủy. Chưa xác định được trạng thái gửi email.'
          : 'Đã hủy nhưng chưa gửi được email xác nhận.';
    notice.textContent = t(key);
  }, { signal: lifecycle.signal });
  function retry(container, fn) {
    container.replaceChildren(
      node('p', t('Không thể kết nối tài khoản. Vui lòng thử lại.')),
      action('Thử lại', fn),
    );
  }
  async function identity() {
    try {
      const p = await privateApi('users/me').catch((error) => {
        if (error.status !== 404) throw error;
        return privateApi('auth/sync', { method: 'POST' });
      });
      const avatar = node(
        'span',
        (p.displayName || p.email || 'V')[0].toUpperCase(),
        'mp-avatar',
      );
      if (/^https:\/\//i.test(p.photoURL)) avatar.append(photo(p.photoURL, ''));
      const text = node('div');
      text.translate = false;
      text.append(
        node('strong', p.displayName || p.email),
        node('small', p.email),
      );
      head.replaceChildren(avatar, text);
      if (p.emailVerified)
        head.append(node('span', '✓ ' + t('Đã xác minh'), 'mp-verified'));
      else
        head.append(
          action('Xác minh email', async () => {
            if (await verifyMail()) await identity();
            else
              notice.textContent = t('Kiểm tra email để xác minh tài khoản.');
          }),
        );
    } catch {
      retry(head, identity);
    }
  }
  async function select(path, page = 1, freshPages) {
    current = path;
    const generation = ++version;
    for (const tab of tabs.children)
      tab.setAttribute('aria-pressed', String(tab.dataset.key === path));
    const list = path === 'favorites' || path === 'history';
    if (page === 1 && !freshPages)
      body.replaceChildren(node('p', t('Đang tải…'), 'mp-empty'));
    try {
      const rows = freshPages?.flat() ?? await privateApi(path + '?page=' + page);
      const hasMore = (freshPages?.at(-1) ?? rows).length === 50;
      if (focusId && page === 1 && path === first) {
        const i = rows.findIndex((row) => row._id === focusId);
        const item =
          i < 0 ? await privateApi(path + '/' + focusId).catch((error) => {
            if (error.status !== 404) throw error;
          }) : rows.splice(i, 1)[0];
        if (item) rows.unshift(item);
        focusId = null;
      }
      if (generation !== version || !panel.open) return;
      loadedPages = freshPages?.length ?? page;
      const scroll = body.scrollTop;
      if (page === 1) {
        body.replaceChildren();
        body.scrollTop = 0;
      }
      if (!rows.some((row) => !deletedBookings.has(row._id)) && page === 1)
        body.append(node('p', t('Chưa có dữ liệu.'), 'mp-empty'));
      for (const row of rows) {
        if (deletedBookings.has(row._id)) continue;
        const card = node('div', '', 'mp-card');
        if (list) {
          const v = products.find((x) => x.id === row);
          if (!v) continue;
          const link = vehicle(row),
            info = node('div');
          info.append(node('strong', v.name), node('small', v.segment || ''));
          link.append(info);
          card.append(link);
          if (path === 'favorites')
            card.append(
              action('Bỏ yêu thích', async () => {
                await change(path, null, row, true);
                await select(path);
              }),
            );
        } else {
          card.className = 'mp-booking';
          if (isRemovable(path)) card.dataset.bookingId = row._id;
          renderBooking(card, row, path);
        }
        body.append(card);
      }
      if (path === 'history' && rows.length)
        body.append(
          action('Xóa lịch sử', async () => {
            if (confirm(t('Xóa lịch sử?'))) {
              await change(path, null, null);
              await select(path);
            }
          }),
        );
      if (!list && hasMore)
        body.append(
          action('Xem thêm', async (b) => {
            await select(path, loadedPages + 1);
            b.remove();
          }),
        );
      if (freshPages) body.scrollTop = scroll;
    } catch {
      if (generation === version) retry(body, () => select(path));
    }
  }
  for (const [key, label] of Object.entries(categories)) {
    const button = action(label, () => select(key));
    button.dataset.key = key;
    tabs.append(button);
  }
  await Promise.all([identity(), select(current)]);
}
