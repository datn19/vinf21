import { accessories } from '../data/accessories.js';
import { localURL } from './routes.js';
import { localizeText as t } from './language.js';
import { signedRequest } from './saved-tools.js';
import { renderBooking } from './booking-card.js';
import { money } from '../data/products.js';

const storage = 'vinf21-accessory-cart';
const available = new Map(
  accessories
    .filter((x) => Number.isSafeInteger(x.price) && x.price > 0)
    .map((x) => [x.id, x]),
);
export function mountCart(main) {
  const cart = new Map();
  try {
    for (const [id, quantity] of JSON.parse(
      localStorage.getItem(storage) || '[]',
    ))
      if (
        available.has(id) &&
        Number.isInteger(quantity) &&
        quantity > 0 &&
        quantity <= 10
      )
        cart.set(id, quantity);
  } catch {}
  const aside = document.createElement('section');
  aside.className = 'container cart-panel';
  aside.innerHTML =
    '<h2>Giỏ phụ kiện</h2><div data-lines></div><p data-total></p><p role="status"></p><button type="button" class="button">Đặt phụ kiện mô phỏng</button><div data-receipt></div>';
  main.querySelector('h1').closest('section').after(aside);
  const lines = aside.querySelector('[data-lines]'),
    total = aside.querySelector('[data-total]'),
    status = aside.querySelector('[role=status]'),
    button = aside.querySelector('button'),
    receipt = aside.querySelector('[data-receipt]');
  let requestId,
    busy = false;
  function update() {
    lines.replaceChildren();
    let sum = 0;
    for (const [id, quantity] of cart) {
      const item = available.get(id);
      sum += item.price * quantity;
      const row = document.createElement('div'),
        img = new Image(),
        name = document.createElement('strong'),
        qty = document.createElement('input'),
        remove = document.createElement('button');
      row.className = 'mp-card';
      img.src = localURL('assets/accessories/' + item.image);
      img.alt = '';
      img.className = 'mp-thumb';
      name.textContent = item.name + ' · ' + money(item.price);
      qty.type = 'number';
      qty.min = 1;
      qty.max = 10;
      qty.step = 1;
      qty.value = quantity;
      qty.disabled = busy;
      qty.setAttribute('aria-label', t('Số lượng'));
      qty.onchange = () => {
        if (qty.checkValidity() && qty.value) cart.set(id, Number(qty.value));
        changed();
      };
      remove.type = 'button';
      remove.disabled = busy;
      remove.textContent = t('Xóa khỏi giỏ');
      remove.onclick = () => {
        cart.delete(id);
        changed();
      };
      row.append(img, name, qty, remove);
      lines.append(row);
    }
    if (!cart.size) lines.textContent = t('Giỏ hàng trống.');
    total.textContent = cart.size ? t('Tổng dự kiến') + ' · ' + money(sum) : '';
    button.disabled = busy || !cart.size;
  }
  function persist() {
    try {
      localStorage.setItem(storage, JSON.stringify([...cart]));
    } catch {}
  }
  function changed() {
    requestId = undefined;
    persist();
    update();
  }
  main.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-add-accessory]');
    const id = trigger?.dataset.addAccessory;
    if (!available.has(id) || busy) return;
    cart.set(id, Math.min((cart.get(id) || 0) + 1, 10));
    changed();
    status.textContent = t('Đã thêm vào giỏ');
  });
  button.onclick = async () => {
    if (busy || !cart.size || !confirm(t('Xác nhận đặt phụ kiện mô phỏng?')))
      return;
    requestId ??= crypto.randomUUID();
    busy = true;
    update();
    status.textContent = t('Đang xử lý…');
    try {
      const row = await signedRequest('accessory-orders', {
        method: 'POST',
        body: {
          requestId,
          items: [...cart].map(([id, quantity]) => ({ id, quantity })),
        },
      });
      cart.clear();
      persist();
      requestId = undefined;
      renderBooking(receipt, row, 'accessory-orders', true);
      status.textContent = '';
      receipt.querySelector('.booking-result')?.focus();
    } catch {
      status.textContent = t('Không thể lưu. Vui lòng thử lại.');
    } finally {
      busy = false;
      update();
    }
  };
  window.addEventListener('memberchange', () => receipt.replaceChildren());
  window.addEventListener('site-language-change', update);
  update();
}
