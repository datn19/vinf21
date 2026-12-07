import { homeMenuMarkup, homeFooterMarkup } from './home-chrome.js';
import { products } from '../data/products.js';
import { favoriteIds } from './favorite-store.js';

export const prefix = location.pathname.includes('/pages/') ? '../' : './';
export const pageURL = (page, query = '') =>
  `${prefix}pages/${page}.html${query}`;
const demoKey = 'vinfast-demo-profile';
const demoAliases = ['Khách VinFast', 'Người khám phá xe'];
function demoProfile(value) {
  return demoAliases.includes(value) ? value : '';
}
function removeLegacyAccount() {
  // Xóa đúng các khóa của bản demo cũ, không đọc lại giá trị.
  for (const storageName of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[storageName];
      storage.removeItem('vinfast-accounts');
      storage.removeItem('vinfast-session');
    } catch {
      // Tính năng demo vẫn dùng được trong trang khi trình duyệt khóa bộ nhớ.
    }
  }
}
const link = (label, url) => /* HTML */ `<a href="${url}">${label}</a>`;

export function mountNavigation() {
  document.body.classList.add('shared-chrome');
  document.querySelector('#site-header').innerHTML = /* HTML */ `<div
      class="header-inner"
    >
      <a
        class="brand"
        href="${prefix}index.html"
        aria-label="VinFast mô phỏng - Trang chủ"
        ><img
          src="${prefix}assets/shared/VinFast-logo.webp"
          alt="VinFast"
          width="125"
          height="40" /></a
      ><button
        type="button"
        class="menu-toggle"
        aria-expanded="false"
        aria-controls="main-nav"
      >
        Menu ☰
      </button>
      <nav id="main-nav" aria-label="Điều hướng chính">${homeMenuMarkup()}</nav>
      <a class="button header-cta" href="${pageURL('test-drive')}"
        >Đăng ký lái thử</a
      >
      <div class="account-area">
        <button type="button" class="account-trigger" aria-expanded="false" aria-haspopup="true"><svg class="account-trigger-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></svg><span data-account-label>Tài khoản</span></button>
        <section class="account-menu" id="account-menu" aria-label="Menu tài khoản" hidden>
          <div class="account-menu-heading"><span class="account-avatar" aria-hidden="true">V</span><div><strong data-menu-name>Xin chào</strong></div></div>
          <a class="account-menu-link" href="${pageURL('catalog')}"><span>Khám phá xe</span><span aria-hidden="true">→</span></a>
          <div class="favorite-menu-section"><div class="favorite-menu-title"><strong>Mẫu xe yêu thích</strong><span class="favorite-count" data-favorite-count>0</span></div><div class="favorite-menu-list" data-favorite-list></div><a class="account-menu-link favorite-browse" href="${pageURL('catalog')}">Tìm thêm mẫu xe <span aria-hidden="true">→</span></a></div>
          <a class="account-menu-link" href="${pageURL('test-drive')}"><span>Đăng ký lái thử</span><span aria-hidden="true">→</span></a>
          <button class="account-signout" type="button" data-signout>Đăng xuất</button>
        </section>
      </div>
    </div>
    <dialog id="account-notice" class="account-dialog" aria-labelledby="account-title">
      <button type="button" class="dialog-close" data-close-account aria-label="Đóng">×</button>
      <p class="eyebrow">VINFAST · HỒ SƠ MÔ PHỎNG</p>
      <h2 id="account-title">Chào mừng trở lại</h2>
      <p class="account-intro">Chọn biệt danh có sẵn để mở hồ sơ demo và xem xe yêu thích.</p>
      <form class="account-form">
        <label>Biệt danh<select name="alias" required>
          ${demoAliases.map(alias => `<option>${alias}</option>`).join('')}
        </select></label>
        <button class="account-submit" type="submit">Tiếp tục với hồ sơ demo</button>
      </form>
    </dialog>`;
  document.querySelector('#site-footer').innerHTML = homeFooterMarkup();
  const dialog = document.querySelector('#account-notice');
  const accountMenu = document.querySelector('#account-menu');
  const accountTrigger = document.querySelector('.account-trigger');
  removeLegacyAccount();
  let alias = '';
  try { alias = demoProfile(localStorage.getItem(demoKey)); } catch {}
  function saveDemoProfile(value) {
    alias = demoProfile(value);
    try {
      if (alias) localStorage.setItem(demoKey, alias);
      else localStorage.removeItem(demoKey);
    } catch {}
  }
  function renderAccountMenu() {
    accountTrigger.querySelector('[data-account-label]').textContent = alias || 'Tài khoản';
    accountTrigger.setAttribute('aria-controls', alias ? accountMenu.id : dialog.id);
    if (alias) accountTrigger.removeAttribute('aria-haspopup');
    else accountTrigger.setAttribute('aria-haspopup', 'dialog');
    accountTrigger.setAttribute('aria-expanded', String(!accountMenu.hidden));
    accountMenu.querySelector('[data-menu-name]').textContent = alias ? `Xin chào, ${alias}` : 'Xin chào';
    const ids = favoriteIds();
    const saved = [...ids].map((id) => products.find((product) => product.id === id)).filter(Boolean);
    accountMenu.querySelector('[data-favorite-count]').textContent = String(saved.length);
    accountMenu.querySelector('[data-favorite-list]').innerHTML = saved.length ? saved.slice(0, 4).map((product) => `<a class="favorite-menu-item" href="${product.detailPath ? pageURL(product.detailPath) : pageURL('product', '?id=' + encodeURIComponent(product.id))}">${product.image ? `<img src="${prefix}assets/${product.image}" alt="" loading="lazy">` : ''}<span>${product.name}</span><span class="favorite-item-arrow" aria-hidden="true">→</span></a>`).join('') : '<p class="favorite-empty">Nhấn vào trái tim trên mẫu xe để lưu vào đây.</p>';
  }
  accountTrigger.addEventListener('click', () => {
    if (alias) {
      accountMenu.hidden = !accountMenu.hidden;
      renderAccountMenu();
    } else dialog.showModal();
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.account-area')) { accountMenu.hidden = true; accountTrigger.setAttribute('aria-expanded', 'false'); }
  });
  window.addEventListener('favoriteschange', renderAccountMenu);
  accountMenu.querySelector('[data-signout]').addEventListener('click', () => {
    saveDemoProfile('');
    accountMenu.hidden = true;
    renderAccountMenu();
    accountTrigger.focus();
  });
  const accountForm = dialog.querySelector('.account-form');
  dialog.querySelector('[data-close-account]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  accountForm.addEventListener('submit', (event) => {
    event.preventDefault();
    saveDemoProfile(accountForm.elements.alias.value);
    dialog.close();
    accountMenu.hidden = false;
    renderAccountMenu();
    accountTrigger.focus();
  });
  renderAccountMenu();
  const isHome = true;
  const header = document.querySelector('#site-header'),
    nav = header.querySelector('nav'),
    toggle = header.querySelector('.menu-toggle'),
    triggers = [...header.querySelectorAll('.nav-trigger')];
  function closeMenus() {
    triggers.forEach((t) => {
      t.setAttribute('aria-expanded', 'false');
      document.getElementById(t.getAttribute('aria-controls')).hidden = true;
    });
  }
  function closeMobile() {
    toggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
    closeMenus();
  }
  triggers.forEach((t) =>
    t.addEventListener('click', (e) => {
      const open = t.getAttribute('aria-expanded') === 'true';
      const pointerOpened =
        isHome &&
        e.detail > 0 &&
        matchMedia('(hover: hover) and (min-width: 1051px)').matches;
      closeMenus();
      t.setAttribute('aria-expanded', String(pointerOpened || !open));
      document.getElementById(t.getAttribute('aria-controls')).hidden =
        pointerOpened ? false : open;
    }),
  );
  if (isHome) {
    const finePointer = matchMedia('(hover: hover) and (min-width: 1051px)');
    triggers.forEach((t) =>
      t.closest('.nav-item').addEventListener('mouseenter', () => {
        if (!finePointer.matches) return;
        closeMenus();
        t.setAttribute('aria-expanded', 'true');
        document.getElementById(t.getAttribute('aria-controls')).hidden = false;
      }),
    );
    header.addEventListener('mouseleave', () => {
      if (finePointer.matches) closeMenus();
    });
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    closeMobile();
    if (!open) {
      toggle.setAttribute('aria-expanded', 'true');
      nav.classList.add('is-open');
    }
  });
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) closeMobile();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!accountMenu.hidden) {
        accountMenu.hidden = true;
        accountTrigger.setAttribute('aria-expanded', 'false');
        accountTrigger.focus();
        return;
      }
      const active = triggers.find(
        (t) => t.getAttribute('aria-expanded') === 'true',
      );
      if (active) {
        closeMenus();
        active.focus();
      } else if (toggle.getAttribute('aria-expanded') === 'true') {
        closeMobile();
        toggle.focus();
      }
    }
  });
  header.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!header.contains(document.activeElement)) closeMobile();
    }, 0),
  );
  matchMedia('(min-width: 1051px)').addEventListener('change', closeMobile);
  nav.querySelectorAll('a').forEach((a) => {
    if (a.href === location.href) a.setAttribute('aria-current', 'page');
  });
}
