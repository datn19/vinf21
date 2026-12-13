import { savedLink } from './saved-tools.js';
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
  'saved-comparisons': 'So sánh đã lưu',
  'saved-estimates': 'Dự toán đã lưu',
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
  panel.onclose = () => panel.remove();
  document.body.append(panel);
  panel.showModal();
  let current = first,
    version = 0;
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
  async function select(path, page = 1) {
    current = path;
    const generation = ++version;
    for (const tab of tabs.children)
      tab.setAttribute('aria-pressed', String(tab.dataset.key === path));
    const list = path === 'favorites' || path === 'history';
    if (page === 1) body.replaceChildren(node('p', t('Đang tải…'), 'mp-empty'));
    try {
      const rows = await privateApi(path + '?page=' + page);
      const saved = path.startsWith('saved-');
      if (focusId && page === 1 && path === first) {
        const i = rows.findIndex((row) => row._id === focusId);
        const item =
          i < 0 ? await privateApi(path + '/' + focusId) : rows.splice(i, 1)[0];
        rows.unshift(item);
        focusId = null;
      }
      if (generation !== version || !panel.open) return;
      if (page === 1) {
        body.replaceChildren();
        body.scrollTop = 0;
      }
      if (!rows.length && page === 1)
        body.append(node('p', t('Chưa có dữ liệu.'), 'mp-empty'));
      for (const row of rows) {
        const card = node('div', '', 'mp-card');
        if (saved) {
          const a = node('a', row.name);
          a.href = savedLink(path, row);
          a.translate = false;
          card.append(
            a,
            action('Xóa bản lưu', async () => {
              if (!window.confirm(t('Xóa bản lưu?'))) return;
              await privateApi(path + '/' + row._id, { method: 'DELETE' });
              await select(path);
            }),
          );
        } else if (list) {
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
      if (!list && !saved && rows.length === 50)
        body.append(
          action('Xem thêm', async (b) => {
            await select(path, page + 1);
            b.remove();
          }),
        );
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
