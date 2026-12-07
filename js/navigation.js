import { homeMenuMarkup, homeFooterMarkup } from './home-chrome.js';
import { products } from '../data/products.js';
import { checkDemoAccount } from './demo-account.js';
import { favoriteIds } from './favorite-store.js';

export const prefix = location.pathname.includes('/pages/') ? '../' : './';
export const pageURL = (page, query = '') =>
  `${prefix}pages/${page}.html${query}`;
const sessionKey = 'vinfast-demo-signed-in';
function removeLegacyAccount() {
  // Xóa đúng các khóa của bản demo cũ, không đọc lại giá trị.
  for (const storageName of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[storageName];
      storage.removeItem('vinfast-demo-profile');
      storage.removeItem('vinfast-accounts');
      storage.removeItem('vinfast-session');
    } catch {
      // Tính năng demo vẫn dùng được trong trang khi trình duyệt khóa bộ nhớ.
    }
  }
}
const link = (label, url) => /* HTML */ `<a href="${url}">${label}</a>`;

function passwordField(name, label) {
  const confirm = name === 'confirmation';
  const id = 'account-' + name;
  return `<div class="account-password-field" ${confirm ? 'data-confirm-field hidden' : ''}>
    <label for="${id}">${label}</label>
    <div class="account-password-input">
      <input id="${id}" name="${name}" type="password" minlength="6" required
        ${confirm ? 'disabled autocomplete="new-password"' : 'autocomplete="current-password" placeholder="Tối thiểu 6 ký tự"'}>
      <button type="button" class="password-toggle" aria-controls="${id}" aria-pressed="false" aria-label="Hiện ${label.toLowerCase()}">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
          <path class="eye-slash" d="m3 3 18 18"/>
        </svg>
      </button>
    </div>
  </div>`;
}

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
      <p class="eyebrow">VINFAST · TÀI KHOẢN CỦA BẠN</p>
      <h2 id="account-title">Chào mừng trở lại</h2>
      <p class="account-intro">Tài khoản mô phỏng trên trình duyệt này. Vui lòng dùng email và mật khẩu thử nghiệm.</p>
      <div class="account-tabs" role="group" aria-label="Chọn hình thức tài khoản">
        <button type="button" aria-pressed="true" data-account-mode="login">Đăng nhập</button>
        <button type="button" aria-pressed="false" data-account-mode="register">Tạo tài khoản</button>
      </div>
      <form class="account-form" method="dialog">
        <label data-name-field hidden>Họ và tên<input name="name" autocomplete="name" placeholder="Nguyễn Văn An" /></label>
        <label>Email<input name="email" type="email" autocomplete="email" placeholder="ban@email.com" required /></label>
        ${passwordField('password', 'Mật khẩu')}
        <button type="button" class="account-text-action" data-forgot>Quên mật khẩu?</button>
        ${passwordField('confirmation', 'Xác nhận mật khẩu')}
        <button class="account-submit" type="submit">Đăng nhập</button>
        <button type="button" class="account-text-action" data-back-login hidden>Quay lại đăng nhập</button>
        <p class="account-feedback" role="status"></p>
      </form>
    </dialog>`;
  document.querySelector('#site-footer').innerHTML = homeFooterMarkup();
  const dialog = document.querySelector('#account-notice');
  const accountMenu = document.querySelector('#account-menu');
  const accountTrigger = document.querySelector('.account-trigger');
  removeLegacyAccount();
  let signedIn = false;
  try { signedIn = sessionStorage.getItem(sessionKey) === '1'; } catch {}
  function setSignedIn(value) {
    signedIn = value;
    try {
      if (value) sessionStorage.setItem(sessionKey, '1');
      else sessionStorage.removeItem(sessionKey);
    } catch {}
  }
  function renderAccountMenu() {
    accountTrigger.querySelector('[data-account-label]').textContent = 'Tài khoản';
    accountTrigger.setAttribute('aria-controls', signedIn ? accountMenu.id : dialog.id);
    if (signedIn) accountTrigger.removeAttribute('aria-haspopup');
    else accountTrigger.setAttribute('aria-haspopup', 'dialog');
    accountTrigger.setAttribute('aria-expanded', String(!accountMenu.hidden));
    accountMenu.querySelector('[data-menu-name]').textContent = signedIn ? 'Xin chào bạn' : 'Xin chào';
    const ids = favoriteIds();
    const saved = [...ids].map((id) => products.find((product) => product.id === id)).filter(Boolean);
    accountMenu.querySelector('[data-favorite-count]').textContent = String(saved.length);
    accountMenu.querySelector('[data-favorite-list]').innerHTML = saved.length ? saved.slice(0, 4).map((product) => `<a class="favorite-menu-item" href="${product.detailPath ? pageURL(product.detailPath) : pageURL('product', '?id=' + encodeURIComponent(product.id))}">${product.image ? `<img src="${prefix}assets/${product.image}" alt="" loading="lazy">` : ''}<span>${product.name}</span><span class="favorite-item-arrow" aria-hidden="true">→</span></a>`).join('') : '<p class="favorite-empty">Nhấn vào trái tim trên mẫu xe để lưu vào đây.</p>';
  }
  accountTrigger.addEventListener('click', () => {
    if (signedIn) {
      accountMenu.hidden = !accountMenu.hidden;
      renderAccountMenu();
    } else dialog.showModal();
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.account-area')) { accountMenu.hidden = true; accountTrigger.setAttribute('aria-expanded', 'false'); }
  });
  window.addEventListener('favoriteschange', renderAccountMenu);
  accountMenu.querySelector('[data-signout]').addEventListener('click', () => {
    setSignedIn(false);
    accountMenu.hidden = true;
    renderAccountMenu();
    accountTrigger.focus();
  });
  const accountForm = dialog.querySelector('.account-form');
  dialog.querySelector('[data-close-account]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  const { password, confirmation, email } = accountForm.elements;
  const buttons = [...dialog.querySelectorAll('[data-account-mode]')];
  const submit = accountForm.querySelector('.account-submit');
  const feedback = accountForm.querySelector('.account-feedback');
  const intro = dialog.querySelector('.account-intro');
  const defaultIntro = intro.textContent;
  const eyes = accountForm.querySelectorAll('.password-toggle');
  const forgot = accountForm.querySelector('[data-forgot]');
  const back = accountForm.querySelector('[data-back-login]');
  let mode = 'login';
  let revision = 0;
  function showPassword(button, visible) {
    document.getElementById(button.getAttribute('aria-controls')).type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
  }
  function selectMode(nextMode) {
    revision++;
    mode = nextMode;
    const recover = mode === 'recover';
    const register = mode === 'register';
    accountForm.reset();
    eyes.forEach(button => showPassword(button, false));
    feedback.textContent = '';
    confirmation.setCustomValidity('');
    submit.disabled = false;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.accountMode === mode));
    }
    for (const label of accountForm.querySelectorAll('[data-name-field], [data-confirm-field]')) {
      const visible = register || (recover && label.hasAttribute('data-confirm-field'));
      label.hidden = !visible;
      label.querySelector('input').disabled = !visible;
      label.querySelector('input').required = visible;
    }
    password.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    password.labels[0].textContent = recover ? 'Mật khẩu mới' : 'Mật khẩu';
    dialog.querySelector('.account-tabs').hidden = recover;
    forgot.hidden = mode !== 'login';
    back.hidden = !recover;
    intro.textContent = recover ? 'Nhập email của tài khoản thử nghiệm và chọn mật khẩu mới. Thao tác chỉ áp dụng trên trình duyệt này, không gửi email.' : defaultIntro;
    dialog.querySelector('h2').textContent = recover ? 'Khôi phục mật khẩu' : register ? 'Tạo tài khoản' : 'Chào mừng trở lại';
    submit.textContent = recover ? 'Đặt lại mật khẩu' : register ? 'Đăng ký' : 'Đăng nhập';
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    if (button.dataset.accountMode !== mode) selectMode(button.dataset.accountMode);
  }));
  eyes.forEach(button => button.addEventListener('click', () => {
    showPassword(button, button.getAttribute('aria-pressed') !== 'true');
  }));
  function switchWithEmail(nextMode) {
    const address = email.value;
    selectMode(nextMode);
    email.value = address;
    email.focus();
  }
  forgot.addEventListener('click', () => switchWithEmail('recover'));
  back.addEventListener('click', () => switchWithEmail('login'));
  dialog.addEventListener('close', () => selectMode('login'));
  accountForm.addEventListener('input', () => {
    confirmation.setCustomValidity('');
    feedback.textContent = '';
    revision++;
    submit.disabled = false;
  });
  accountForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    if (mode !== 'login' && confirmation.value !== password.value) {
      confirmation.setCustomValidity('Mật khẩu xác nhận chưa khớp.');
      confirmation.reportValidity();
      return;
    }
    const current = ++revision;
    submit.disabled = true;
    feedback.textContent = 'Đang xử lý…';
    try {
      const message = await checkDemoAccount(email.value, password.value, mode);
      if (current !== revision || !dialog.open) return;
      if (message) {
        feedback.textContent = message;
        return;
      }
      if (mode === 'recover') {
        switchWithEmail('login');
        feedback.textContent = 'Đã đổi mật khẩu mô phỏng. Bạn có thể đăng nhập bằng mật khẩu mới.';
        password.focus();
        return;
      }
      setSignedIn(true);
      dialog.close();
      accountMenu.hidden = false;
      renderAccountMenu();
      accountTrigger.focus();
    } catch {
      if (current === revision) feedback.textContent = 'Không thể mở tài khoản mô phỏng. Hãy dùng HTTPS hoặc localhost và cho phép lưu dữ liệu trình duyệt.';
    } finally {
      if (current === revision) submit.disabled = false;
    }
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
