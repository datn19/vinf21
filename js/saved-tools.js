import { privateApi } from './member.js';
import { loadAuth } from './firebase-auth.js';
import { localizeText as t, currentLocale } from './language.js';
import { localURL } from './routes.js';

export async function signedRequest(path, options) {
  const { auth } = await loadAuth();
  if (!auth.currentUser) {
    const login = document.querySelector('#account-notice');
    if (login && !login.open) login.showModal();
    throw Object.assign(Error('login'), { status: 401 });
  }
  return privateApi(path, options, auth.currentUser.uid);
}
export const editingId = new URLSearchParams(location.search).get('saved');
export function saveControls(
  host,
  path,
  getData,
  { restore, tool, refreshPrice } = {},
) {
  const form = document.createElement('form');
  form.className = 'saved-tool';
  form.innerHTML =
    '<label>Tên bản lưu<input name="title" required maxlength="80"></label><button type="submit" class="button secondary">Lưu vào hồ sơ</button><p role="status"></p>';
  host.after(form);
  const status = form.querySelector('[role=status]'),
    name = form.elements.title,
    button = form.querySelector('button');
  const id = /^[a-f0-9]{24}$/.test(editingId || '') ? editingId : null;
  let target = null;
  let snapshot, priceButton;
  async function load() {
    if (!id) return;
    button.disabled = true;
    try {
      const row = await signedRequest(path + '/' + id);
      if (tool && row.tool !== tool) throw Error();
      restore?.(row);
      target = id;
      name.value = row.name;
      if (row.totals) {
        snapshot = document.createElement('p');
        snapshot.className = 'saved-snapshot';
        snapshot.textContent =
          t('Kết quả đã lưu') +
          ' · ' +
          new Date(row.calculatedAt).toLocaleString(currentLocale()) +
          ' · ' +
          Object.values(row.totals)
            .map((n) =>
              new Intl.NumberFormat(currentLocale(), {
                style: 'currency',
                currency: row.currency,
              }).format(n),
            )
            .join(' / ');
        form.before(snapshot);
        if (refreshPrice) {
          const fresh = document.createElement('button');
          fresh.type = 'button';
          fresh.className = 'button secondary';
          fresh.textContent = t('Dùng giá danh mục hiện tại');
          fresh.onclick = refreshPrice;
          form.append(fresh);
        }
      }
    } catch {
      target = null;
      status.textContent = t('Không thể mở bản lưu.');
    } finally {
      button.disabled = false;
    }
  }
  void load();
  window.addEventListener('memberchange', () => {
    if (!target) return;
    target = null;
    name.value = '';
    snapshot?.remove();
    priceButton?.remove();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    const data = getData();
    if (!data) {
      status.textContent = t(
        'Hãy tính hoặc chọn cấu hình hợp lệ trước khi lưu.',
      );
      return;
    }
    button.disabled = true;
    status.textContent = t('Đang xử lý…');
    try {
      const result = await signedRequest(path + (target ? '/' + target : ''), {
        method: target ? 'PUT' : 'POST',
        body: { name: name.value.trim(), ...data },
      });
      target = result._id;
      status.textContent = t('Đã lưu');
    } catch (error) {
      status.textContent = t(
        error.status === 401
          ? 'Vui lòng đăng nhập.'
          : 'Không thể lưu. Vui lòng thử lại.',
      );
    } finally {
      button.disabled = false;
    }
  });
}
export function estimateData(form, tool, totals) {
  return {
    tool,
    inputs: Object.fromEntries(new FormData(form)),
    totals,
    calculatedAt: new Date().toISOString(),
  };
}
export function restoreInputs(form, inputs) {
  for (const [key, value] of Object.entries(inputs)) {
    const field = form.elements.namedItem(key);
    if (field instanceof HTMLInputElement && field.type === 'checkbox')
      field.checked = value === 'on';
    else if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLSelectElement
    )
      field.value = value;
  }
}
export function savedLink(path, row) {
  if (path === 'saved-comparisons') {
    const params = new URLSearchParams({ saved: row._id });
    return localURL('pages/compare.html?' + params);
  }
  return localURL(
    'pages/' + row.tool + '.html?saved=' + encodeURIComponent(row._id),
  );
}
