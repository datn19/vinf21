import {setMember} from './member.js';
import { vehicleAsset } from '../data/vehicle-media.js';
import { homeMenuMarkup, homeFooterMarkup } from './home-chrome.js';
import { initTabs } from './components.js';
import { products } from '../data/products.js';
import {
  observeAccount,emailAuth,
  loadAuth,
  signInWithGoogle,
  signOutAccount,
  googleErrorMessage,
} from './firebase-auth.js';

import { favoriteIds } from './favorite-store.js';
import { recentVehicles } from './recent-vehicles.js';
import {
  initTheme,
  getTheme,
  toggleTheme,
  themeIconMarkup,
} from './theme.js';
import { languageMarkup, mountLanguageSelector } from './language-selector.js';
import { localizeText } from './language.js';
import { mountChatbot } from './chatbot.js';

export const prefix = location.pathname.includes('/pages/') ? '../' : './';
export const pageURL = (page, query = '') =>
  `${prefix}pages/${page}.html${query}`;
const sessionKey = 'vinfast-demo-signed-in';

function removeLegacyAccount() {

  for (const storageName of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[storageName];
      storage.removeItem('vinfast-demo-profile');
      storage.removeItem('vinfast-accounts');
      storage.removeItem('vinfast-session');
    } catch {

    }
  }
}

function passwordStrength(value) {
  if (!value) return { level: 0, label: 'Ít nhất 8 ký tự' };
  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score++;
  else if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score = Math.min(4, score + 0.5);
  const level = value.length < 6 ? 1 : Math.min(4, Math.max(1, Math.round(score)));
  const labels = ['', 'Yếu', 'Trung bình', 'Khá mạnh', 'Rất mạnh'];
  return { level, label: value.length < 6 ? 'Cần tối thiểu 6 ký tự' : labels[level] };
}

function passwordField(name, label) {
  const confirm = name === 'confirmation';
  const id = 'account-' + name;
  return `<div class="account-password-field" ${confirm ? 'data-confirm-field hidden' : ''}>
    <label for="${id}">${label}</label>
    <div class="account-password-input">
      <input id="${id}" name="${name}" type="password" minlength="6" required
        ${confirm ? 'disabled autocomplete="new-password" placeholder="Nhập lại mật khẩu"' : 'autocomplete="current-password" placeholder="Mật khẩu"'}>
      <button type="button" class="password-toggle" aria-controls="${id}" aria-pressed="false" aria-label="Hiện ${label.toLowerCase()}">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
          <path class="eye-slash" d="m3 3 18 18"/>
        </svg>
      </button>
    </div>
    ${
      confirm
        ? ''
        : `<div class="password-strength" data-password-strength data-level="0" hidden>
      <div class="password-strength-bars" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <small data-strength-label>Nhập tối thiểu 6 ký tự</small>
    </div>`
    }
  </div>`;
}

function vehicleThumbLink(product) {
  const href = product.detailPath
    ? pageURL(product.detailPath)
    : pageURL('product', '?id=' + encodeURIComponent(product.id));
  return `<a class="favorite-menu-item" href="${href}">${product.image ? `<img src="${vehicleAsset(product.image, prefix)}" alt="" loading="lazy">` : ''}<span>${product.name}</span><span class="favorite-item-arrow" aria-hidden="true">→</span></a>`;
}

export function mountNavigation() {
  initTheme();
  document.body.classList.add('shared-chrome');
  document.querySelector('#site-header').innerHTML =  `<div
      class="header-inner"
    >
      <a
        class="brand"
        href="${prefix}index.html"
        aria-label="VinFast mô phỏng - Trang chủ"
        ><img
          src="${prefix}assets/shared/VinFast-logo-header.webp"
          alt="VinFast"
          width="125"
          height="40"
      /></a>
      <nav id="main-nav" aria-label="Điều hướng chính">
        <button type="button" class="mobile-nav-close">Đóng <span aria-hidden="true">×</span></button>
        <span class="nav-indicator" aria-hidden="true"></span>${homeMenuMarkup()}
      </nav>
      <a class="button header-cta" href="${pageURL('test-drive')}">
        <span data-i18n-compact>Đăng ký lái thử</span>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M4 12 12 4M6 4h6v6" />
        </svg>
      </a>
      <div class="header-utilities">
        ${languageMarkup()}
        <button
          type="button"
          class="quick-search-trigger"
          data-quick-search-trigger
          aria-label="Tìm kiếm nhanh (Ctrl+K)"
          title="Tìm kiếm nhanh (Ctrl + K)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.8-3.8" />
          </svg>
        </button>
        <button
          type="button"
          class="theme-toggle"
          data-theme-toggle
          aria-pressed="false"
          aria-label="Chuyển sang chế độ tối"
          title="Chuyển chế độ Sáng / Tối"
        >
          ${themeIconMarkup()}
        </button>
        <div class="account-area">
          <button
            type="button"
            class="account-trigger"
            aria-expanded="false"
            aria-haspopup="true"
            aria-label="Tài khoản"
          >
            <svg
              class="account-trigger-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
            </svg>
            <img data-account-photo alt="" referrerpolicy="no-referrer" hidden />
            <span id="account-user-label" data-account-label data-i18n-compact>Tài khoản</span>
          </button>
          <section
            class="account-menu"
            id="account-menu"
            aria-label="Menu tài khoản"
            hidden
          >
            <div class="account-menu-heading">
              <span class="account-avatar" aria-hidden="true">VF</span>
              <img class="account-avatar" data-account-photo alt="" referrerpolicy="no-referrer" hidden />
              <div>
                <strong data-menu-name>Xin chào bạn</strong>
                <small data-account-identity>Phiên trải nghiệm</small>
              </div>
            </div>
            <button type="button" class="profile-entry" data-profile hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 6 0 0 1 14 0v1"/></svg>
              <span>Hồ sơ của tôi</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
            </button>
            <div class="account-stats" aria-label="Thống kê cá nhân">
              <a class="account-stat-card" href="${pageURL('catalog')}">
                <strong data-favorite-count>0</strong>
                <span>Xe yêu thích</span>
              </a>
              <a class="account-stat-card" href="${pageURL('catalog')}#recent-heading">
                <strong data-recent-count>0</strong>
                <span>Xe đã xem</span>
              </a>
            </div>
            <div class="favorite-menu-section">
              <div class="favorite-menu-title">
                <strong>Mẫu xe yêu thích</strong>
                <a class="account-mini-link" href="${pageURL('catalog')}">Xem tất cả</a>
              </div>
              <div class="favorite-menu-list" data-favorite-list></div>
            </div>
            <div class="recent-menu-section" data-recent-menu hidden>
              <div class="favorite-menu-title">
                <strong>Đã xem gần đây</strong>
                <button type="button" class="account-mini-action" data-menu-clear-recent>
                  Xóa
                </button>
              </div>
              <div class="favorite-menu-list" data-recent-menu-list></div>
            </div>
            <div class="account-shortcuts-section">
              <strong class="account-section-label">Công cụ của tôi</strong>
              <div class="account-shortcuts-grid">
                <a class="account-shortcut-chip" href="${pageURL('compare')}">So sánh xe</a>
                <a class="account-shortcut-chip" href="${pageURL('on-road-cost')}">Tính lăn bánh</a>
                <a class="account-shortcut-chip" href="${pageURL('installment')}">Tính trả góp</a>
                <a class="account-shortcut-chip" href="${pageURL('locations')}">Tìm trạm sạc</a>
                <a class="account-shortcut-chip" href="${pageURL('test-drive')}">Đăng ký lái thử</a>
                <a class="account-shortcut-chip" href="${pageURL('service-booking')}">Đặt lịch dịch vụ</a>
              </div>
            </div>
            <div class="account-theme-row">
              <span>Chế độ tối</span>
              <button
                type="button"
                class="theme-switch"
                data-theme-toggle-menu
                role="switch"
                aria-checked="false"
                aria-label="Bật hoặc tắt chế độ tối"
              >
                <span class="theme-switch-thumb" aria-hidden="true"></span>
              </button>
            </div>
            <p class="account-feedback" role="status" data-signout-error></p>
            <button class="account-signout" type="button" data-signout>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
              <span>Đăng xuất</span>
            </button>
          </section>
        </div>
        <button
          type="button"
          class="menu-toggle"
          aria-expanded="false"
          aria-controls="main-nav"
          aria-label="Menu"
        >
          <span aria-hidden="true">Menu ☰</span>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>
    </div>
    <div class="header-scroll-progress" aria-hidden="true"></div>
    <dialog
      id="account-notice"
      class="account-dialog"
      aria-labelledby="account-title"
    >
      <div class="account-dialog-accent" aria-hidden="true"></div>
      <button
        type="button"
        class="dialog-close"
        data-close-account
        aria-label="Đóng"
      >
        ×
      </button>
      <div class="account-dialog-brand">
        <span class="account-brand-badge" aria-hidden="true">VF</span>
        <div>
          <p class="eyebrow">Website đồ án, không phải trang chính thức của VinFast</p>
          <h2 id="account-title">Chào mừng trở lại</h2>
        </div>
      </div>
      <p class="account-intro" hidden></p>
      <div
        class="account-tabs"
        role="group"
        aria-label="Chọn hình thức tài khoản"
      >
        <button type="button" aria-pressed="true" data-account-mode="login">
          Đăng nhập
        </button>
        <button type="button" aria-pressed="false" data-account-mode="register">
          Tạo tài khoản
        </button>
      </div>
      <form class="account-form" method="dialog">
        <small class="account-demo-warning">Tài khoản đồ án độc lập với VinFast.</small>
        <label data-name-field hidden
          >Họ và tên<input
            name="name" maxlength="80"
            autocomplete="name"
            placeholder="Nguyễn Văn An"
        /></label>
        <label
          >Email<input
            name="email"
            type="email"
            autocomplete="email"
            placeholder="ban@email.com"
            required
        /></label>
        ${passwordField('password', 'Mật khẩu')}
        <div class="account-options-row" data-login-options>
          <label class="account-remember">
            <input type="checkbox" name="remember" checked />
            <span>Ghi nhớ phiên</span>
          </label>
          <button type="button" class="account-text-action" data-forgot>
            Quên mật khẩu?
          </button>
        </div>
        ${passwordField('confirmation', 'Xác nhận mật khẩu')}
        <button class="account-submit" type="submit">Đăng nhập</button>
        <button
          type="button"
          class="account-text-action"
          data-back-login
          hidden
        >
          Quay lại đăng nhập
        </button>
        <p class="account-feedback" role="status"></p>
      </form>
      <div class="account-alt-section" data-alt-section>
        <div class="account-divider"><span>Hoặc tiếp tục nhanh</span></div>
        <button type="button" class="account-quick-demo" data-quick-demo title="Trải nghiệm nhanh (không cần tạo tài khoản)">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z" />
          </svg>
          <span data-i18n-compact>Trải nghiệm nhanh</span>
        </button>
        <div class="account-social-row" aria-label="Đăng nhập liên kết">
          <button type="button" class="account-social-btn" data-social-provider="Google">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4Z" fill="#4285F4"/><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" fill="#34A853"/><path d="M6.4 14a6 6 0 0 1 0-4V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z" fill="#FBBC05"/><path d="M12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1Z" fill="#EA4335"/></svg>
            <span>Google</span>
          </button>

        </div>
      </div>
      <div class="account-benefits" aria-label="Hồ sơ của tôi">
        <p class="account-benefits-title">Tiện ích khi đăng nhập</p>
        <ul>
          <li>Lưu và quản lý danh sách mẫu xe yêu thích</li>
          <li>Xem nhanh lịch sử xe đã xem và lối tắt công cụ tính phí</li>
          <li>Lưu tùy chọn chế độ Sáng / Tối cho các lần truy cập sau</li>
        </ul>
      </div>
      <p class="account-legal">
        <span>Đăng nhập Google sử dụng Firebase Authentication.</span>
        <a href="${pageURL('privacy')}">Chính sách bảo vệ dữ liệu</a>.
      </p>
    </dialog>`;
  document.querySelector('#site-footer').innerHTML = homeFooterMarkup();

  const dialog = document.querySelector('#account-notice');
  const accountMenu = document.querySelector('#account-menu');
  const accountTrigger = document.querySelector('.account-trigger');
  const headerThemeBtn = document.querySelector('[data-theme-toggle]');
  const menuThemeSwitch = accountMenu.querySelector('[data-theme-toggle-menu]');
  let activePanel = null;
  let hoverTimer;
  function dismissPanel(kind) {
    if (kind && activePanel?.kind !== kind) return;
    clearTimeout(hoverTimer);
    if (!activePanel) return;
    const previous = activePanel;
    activePanel = null;
    previous.close();
  }
  function activatePanel(kind, trigger, close) {
    if (activePanel?.trigger === trigger) {
      clearTimeout(hoverTimer);
      return;
    }
    dismissPanel();
    activePanel = { kind, trigger, close };
  }
  const searchTrigger = document.querySelector('[data-quick-search-trigger]');
  let search;
  let searchRequest;
  async function showSearch(toggle = false) {
    if (!search) {
      if (searchRequest) return;
      searchRequest = import('./quick-search.js');
      searchTrigger.setAttribute('aria-busy', 'true');
      try {
        const { mountQuickSearch } = await searchRequest;
        search = mountQuickSearch((searchDialog) => {
          closeMobile();
          activatePanel('search', searchTrigger, () => searchDialog.close());
        }, () => dismissPanel('search'));
      } catch (error) {
        console.error('Quick Search failed to initialize.', error);
        return;
      } finally {
        searchRequest = null;
        searchTrigger.removeAttribute('aria-busy');
      }
    }
    if (toggle) search.toggle();
    else search.open();
  }
  searchTrigger.addEventListener('click', () => showSearch());
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      showSearch(true);
    }
  });
  mountLanguageSelector(document.querySelector('[data-language-selector]'), {
    onOpen(trigger, close) {
      closeMobile();
      activatePanel('language', trigger, close);
    },
    onClose: () => dismissPanel('language'),
  });

  function syncThemeControls() {
    const dark = getTheme() === 'dark';
    headerThemeBtn.setAttribute('aria-pressed', String(dark));
    headerThemeBtn.setAttribute(
      'aria-label',
      dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối',
    );
    headerThemeBtn.title = dark
      ? 'Đang bật chế độ tối — nhấn để chuyển sáng'
      : 'Đang bật chế độ sáng — nhấn để chuyển tối';
    menuThemeSwitch.setAttribute('aria-checked', String(dark));
  }
  headerThemeBtn.addEventListener('click', toggleTheme);
  menuThemeSwitch.addEventListener('click', toggleTheme);
  window.addEventListener('themechange', syncThemeControls);
  syncThemeControls();

  removeLegacyAccount();
  let demoActive = false;
  let firebaseUser = null;
  try {
    demoActive =
      sessionStorage.getItem(sessionKey) === '1' ||
      localStorage.getItem(sessionKey) === '1';
  } catch {}
  function setDemoSession(value, remember = false) {
    demoActive = value;
    try {
      if (value) {
        sessionStorage.setItem(sessionKey, '1');
        if (remember) localStorage.setItem(sessionKey, '1');
        else localStorage.removeItem(sessionKey);
      } else {
        sessionStorage.removeItem(sessionKey);
        localStorage.removeItem(sessionKey);
      }
    } catch {}
  }

  const photos = document.querySelectorAll('[data-account-photo]');
  function setPhoto(url) {
    for (const image of photos) {
      const fallback = image.previousElementSibling;
      image.hidden = true;
      fallback.removeAttribute('hidden');
      image.removeAttribute('src');
      if (!url || !/^https:\/\//i.test(url)) continue;
      image.onload = () => {
        if (image.getAttribute('src') !== url) return;
        fallback.setAttribute('hidden', '');
        image.hidden = false;
      };
      image.src = url;
    }
  }

  function renderAccountMenu() {
    const signedIn = Boolean(firebaseUser || demoActive);
    const label = accountTrigger.querySelector('[data-account-label]');
    const name = accountMenu.querySelector('[data-menu-name]');
    const identity = accountMenu.querySelector('[data-account-identity]');
    const displayName = firebaseUser?.displayName || firebaseUser?.email || 'Google';
    for (const el of [label, name, identity]) {
      if (firebaseUser) el.setAttribute('translate', 'no');
      else el.removeAttribute('translate');
    }
    if (firebaseUser) accountTrigger.setAttribute('aria-labelledby', 'account-user-label');
    else accountTrigger.removeAttribute('aria-labelledby');
    label.textContent = firebaseUser ? displayName : demoActive ? 'Trải nghiệm nhanh' : 'Tài khoản';
    name.textContent = firebaseUser ? displayName : 'Xin chào bạn';
    identity.textContent = firebaseUser?.email || (firebaseUser ? 'Google' : 'Phiên trải nghiệm');
    accountTrigger.classList.toggle('is-signed-in', signedIn);
    accountTrigger.setAttribute(
      'aria-controls',
      signedIn ? accountMenu.id : dialog.id,
    );
    if (signedIn) accountTrigger.removeAttribute('aria-haspopup');
    else accountTrigger.setAttribute('aria-haspopup', 'dialog');
    accountTrigger.setAttribute('aria-expanded', String(!accountMenu.hidden));
    const ids = favoriteIds();
    const saved = [...ids]
      .map((id) => products.find((product) => product.id === id))
      .filter(Boolean);
    accountMenu.querySelector('[data-favorite-count]').textContent = String(
      saved.length,
    );
    accountMenu.querySelector('[data-favorite-list]').innerHTML = saved.length
      ? saved.slice(0, 4).map(vehicleThumbLink).join('')
      : '<p class="favorite-empty">Nhấn vào trái tim trên mẫu xe để lưu vào đây.</p>';

    const recent = recentVehicles
      .read()
      .map((id) => products.find((product) => product.id === id))
      .filter(Boolean);
    accountMenu.querySelector('[data-recent-count]').textContent = String(
      recent.length,
    );
    const recentSection = accountMenu.querySelector('[data-recent-menu]');
    recentSection.hidden = !recent.length;
    accountMenu.querySelector('[data-recent-menu-list]').innerHTML = recent
      .slice(0, 3)
      .map(vehicleThumbLink)
      .join('');
  }

  accountMenu
    .querySelector('[data-menu-clear-recent]')
    .addEventListener('click', () => {
      recentVehicles.clear();
      renderAccountMenu();
    });

  function openAccountMenu() {
    closeMobile();
    activatePanel('member', accountTrigger, () => {
      accountMenu.hidden = true;
      accountTrigger.setAttribute('aria-expanded', 'false');
    });
    accountMenu.hidden = false;
    renderAccountMenu();
  }

  accountTrigger.addEventListener('click', () => {
    if (firebaseUser || demoActive) {
      if (activePanel?.kind === 'member') dismissPanel('member');
      else openAccountMenu();
    } else {
      closeMobile();
      dismissPanel();
      dialog.showModal();
      if (googlePending) setFeedback('Đang đăng nhập Google…', 'info');
      loadAuth().catch(() => {});
    }
  });
  accountTrigger.closest('.account-area').addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') dismissPanel('mega');
  });
  window.addEventListener('favoriteschange', renderAccountMenu);
  const signout = accountMenu.querySelector('[data-signout]');
  const signoutError = accountMenu.querySelector('[data-signout-error]');
  signout.addEventListener('click', async () => {
    signout.disabled = true;
    signoutError.textContent = '';
    try {
      if (firebaseUser) await signOutAccount();
      else setDemoSession(false);
      dismissPanel('member');
      renderAccountMenu();
      accountTrigger.focus();
    } catch {
      signoutError.dataset.tone = 'error';
      signoutError.textContent = 'Không thể đăng xuất. Vui lòng thử lại.';
    } finally {
      signout.disabled = false;
    }
  });

  const accountForm = dialog.querySelector('.account-form');
  dialog
    .querySelector('[data-close-account]')
    .addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  const { password, confirmation, email, remember } = accountForm.elements;
  window.addEventListener('site-language-change', () => {
    if (confirmation.validity.customError)
      confirmation.setCustomValidity(localizeText('Mật khẩu xác nhận chưa khớp.'));
  });
  const buttons = [...dialog.querySelectorAll('[data-account-mode]')];
  const submit = accountForm.querySelector('.account-submit');
  const feedback = accountForm.querySelector('.account-feedback');
  const intro = dialog.querySelector('.account-intro');
  const eyes = accountForm.querySelectorAll('.password-toggle');
  const forgot = accountForm.querySelector('[data-forgot]');
  const back = accountForm.querySelector('[data-back-login]');
  const loginOptions = accountForm.querySelector('[data-login-options]');
  const altSection = dialog.querySelector('[data-alt-section]');
  const strengthMeter = accountForm.querySelector('[data-password-strength]');
  const strengthLabel = accountForm.querySelector('[data-strength-label]');
  let mode = 'login';
  let revision = 0;

  function setFeedback(text, tone = '') {
    feedback.textContent = text;
    if (tone) feedback.dataset.tone = tone;
    else delete feedback.dataset.tone;
  }

  function updateStrength() {
    const show = mode === 'register';
    strengthMeter.hidden = !show;
    if (!show) return;
    const { level, label } = passwordStrength(password.value);
    strengthMeter.dataset.level = String(level);
    strengthLabel.textContent = label;
  }

  function showPassword(button, visible) {
    document.getElementById(button.getAttribute('aria-controls')).type = visible
      ? 'text'
      : 'password';
    button.setAttribute('aria-pressed', String(visible));
  }

  function selectMode(nextMode) {
    revision++;
    mode = nextMode;
    const recover = mode === 'recover';
    const register = mode === 'register';
    accountForm.reset();
    eyes.forEach((button) => showPassword(button, false));
    setFeedback('');
    confirmation.setCustomValidity('');
    submit.disabled = false;
    for (const button of buttons) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.accountMode === mode),
      );
    }
    for (const label of accountForm.querySelectorAll(
      '[data-name-field], [data-confirm-field]',
    )) {
      const visible =
        register;
      label.hidden = !visible;
      label.querySelector('input').disabled = !visible;
      label.querySelector('input').required = visible;
    }
    password.closest('.account-password-field').hidden=recover;password.disabled=recover;password.minLength=register?8:6;password.placeholder=localizeText(register?'Ít nhất 8 ký tự':'Mật khẩu');
    password.autocomplete =
      mode === 'login' ? 'current-password' : 'new-password';
    password.labels[0].textContent = recover ? 'Mật khẩu mới' : 'Mật khẩu';
    dialog.querySelector('.account-tabs').hidden = recover;
    loginOptions.hidden = recover;
    forgot.hidden = mode !== 'login';
    back.hidden = !recover;
    altSection.hidden = recover;
    intro.hidden = !recover;
    intro.textContent = recover
      ? 'Nhập email để nhận liên kết đặt lại mật khẩu.'
      : '';
    dialog.querySelector('h2').textContent = recover
      ? 'Khôi phục mật khẩu'
      : register
        ? 'Tạo tài khoản'
        : 'Chào mừng trở lại';
    submit.textContent = recover
      ? 'Đặt lại mật khẩu'
      : register
        ? 'Đăng ký'
        : 'Đăng nhập';
    updateStrength();
  }

  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      if (button.dataset.accountMode !== mode)
        selectMode(button.dataset.accountMode);
    }),
  );
  eyes.forEach((button) =>
    button.addEventListener('click', () => {
      showPassword(button, button.getAttribute('aria-pressed') !== 'true');
    }),
  );
  function switchWithEmail(nextMode) {
    const address = email.value;
    selectMode(nextMode);
    email.value = address;
    email.focus();
  }
  forgot.addEventListener('click', () => switchWithEmail('recover'));
  back.addEventListener('click', () => switchWithEmail('login'));
  dialog.addEventListener('close', () => selectMode('login'));

  dialog.querySelector('[data-quick-demo]').addEventListener('click', (event) => {
    event.stopPropagation();
    setDemoSession(true, Boolean(remember?.checked));
    dialog.close();
    openAccountMenu();
    accountTrigger.focus();
  });

  const googleButton = dialog.querySelector('[data-social-provider="Google"]');
  const demoControls = dialog.querySelectorAll('.account-form input, .account-form button, .account-tabs, [data-quick-demo], [data-social-provider]:not([data-social-provider=Google])');
  let googlePending = false;
  googleButton.addEventListener('click', async () => {
    if (googlePending || submit.disabled) return;
    googlePending = true;
    revision++;
    googleButton.disabled = true;
    googleButton.setAttribute('aria-busy', 'true');
    for (const control of demoControls) control.inert = true;
    setFeedback('Đang đăng nhập Google…', 'info');
    try {
      await signInWithGoogle(remember.checked, document.documentElement.lang);
    } catch (error) {
      setFeedback(googleErrorMessage(error), 'error');
    } finally {
      googlePending = false;
      googleButton.disabled = false;
      googleButton.removeAttribute('aria-busy');
      for (const control of demoControls) control.inert = false;
      submit.disabled = false;
    }
  });

  accountForm.addEventListener('input', (event) => {
    confirmation.setCustomValidity('');
    setFeedback('');
    revision++;
    submit.disabled = false;
    if (event.target === password) updateStrength();
  });

  accountForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled || googlePending) return;
    if (mode === 'register' && confirmation.value !== password.value) {
      confirmation.setCustomValidity(localizeText('Mật khẩu xác nhận chưa khớp.'));
      confirmation.reportValidity();
      return;
    }
    const current = ++revision;
    submit.disabled = true;
    setFeedback('Đang xử lý…', 'info');
    try {
      const action=mode;
      await emailAuth(action,email.value,password.value,accountForm.elements.namedItem('name').value,remember.checked);
      if(action==='register')window.alert(localizeText('Kiểm tra email để xác minh tài khoản.'));
      if(current!==revision||!dialog.open)return;
      if(action==='recover'){
        switchWithEmail('login');
        setFeedback('Nếu email hợp lệ, hãy kiểm tra hộp thư.','success');
      }else dialog.close();
    } catch(error){
      const text=({
      'auth/weak-password':'Dùng ít nhất 8 ký tự và đáp ứng chính sách mật khẩu Firebase.',
      'auth/password-does-not-meet-requirements':'Dùng ít nhất 8 ký tự và đáp ứng chính sách mật khẩu Firebase.',
      'auth/email-already-in-use':'Email đã được sử dụng. Hãy đăng nhập bằng phương thức ban đầu.',
      'auth/account-exists-with-different-credential':'Email đã được sử dụng. Hãy đăng nhập bằng phương thức ban đầu.',
      'auth/operation-not-allowed':'Đăng nhập email chưa được bật.',
      'auth/too-many-requests':'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
      'auth/network-request-failed':'Không thể tải dữ liệu. Vui lòng thử lại.'
      })[error.code]||'Kiểm tra thông tin và thử lại.';
      if(current===revision)setFeedback(localizeText(text),'error');
      else if(!dialog.open)window.alert(localizeText(text));
    } finally {
      if (current === revision) submit.disabled = false;
    }
  });

  renderAccountMenu();
  const profileButton=accountMenu.querySelector('[data-profile]');
 profileButton.onclick=async()=>{dismissPanel('member');(await import('./profile.js')).showProfile()};
 window.addEventListener('recentchange',renderAccountMenu);
 observeAccount((user) => {
 profileButton.hidden=!user;
 setMember(user);
    const previous = firebaseUser;
    firebaseUser = user;
    if (user) {
      setDemoSession(false);
      if (dialog.open) {
        dialog.close();
        accountTrigger.focus();
      }
    } else if (previous) {
      dismissPanel('member');
    }
    signoutError.textContent = '';
    setPhoto(user?.photoURL);
    renderAccountMenu();
  });
  const header = document.querySelector('#site-header'),
    nav = header.querySelector('nav'),
    toggle = header.querySelector('.menu-toggle'),
    triggers = [...header.querySelectorAll('.nav-trigger')];
  initTabs(nav);
  function closeMobile() {
    toggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
    dismissPanel('mega');
  }
  const closeButton = nav.querySelector('.mobile-nav-close');
  closeButton.addEventListener('click', () => {
    closeMobile();
    toggle.focus();
  });
  const finePointer = matchMedia('(hover: hover) and (min-width: 1051px)');
  triggers.forEach((trigger) => {
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    const item = trigger.closest('.nav-item');
    const open = () => {
      activatePanel('mega', trigger, () => {
        trigger.setAttribute('aria-expanded', 'false');
        panel.hidden = true;
        syncActiveIndicator();
      });
      trigger.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
      moveIndicator(trigger);
    };
    trigger.addEventListener('click', (event) => {
      if (activePanel?.trigger === trigger && !(event.detail > 0 && finePointer.matches))
        dismissPanel('mega');
      else open();
    });
    item.addEventListener('pointerenter', (event) => {
      if (finePointer.matches && event.pointerType !== 'touch') open();
    });
    item.addEventListener('pointerleave', (event) => {
      if (!finePointer.matches || event.pointerType === 'touch' || activePanel?.trigger !== trigger) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        if (activePanel?.trigger === trigger && !panel.contains(document.activeElement))
          dismissPanel('mega');
      }, 140);
    });
  });
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    closeMobile();
    dismissPanel();
    if (!open) {
      toggle.setAttribute('aria-expanded', 'true');
      nav.classList.add('is-open');
      nav.scrollTop = 0;
    }
  });
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) {
      if (activePanel?.kind !== 'search') dismissPanel();
      closeMobile();
    } else if (activePanel?.kind === 'member' && !e.target.closest('.account-area')) {
      dismissPanel('member');
    } else if (activePanel?.kind === 'language' && !e.target.closest('[data-language-selector]')) {
      dismissPanel('language');
    } else if (activePanel?.kind === 'mega' && !activePanel.trigger.closest('.nav-item').contains(e.target)) {
      dismissPanel('mega');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (activePanel?.kind === 'search') return;
      if (activePanel) {
        const { trigger } = activePanel;
        dismissPanel();
        trigger.focus();
      } else if (toggle.getAttribute('aria-expanded') === 'true') {
        closeMobile();
        toggle.focus();
      }
    }
  });
  header.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!header.contains(document.activeElement) && activePanel?.kind !== 'search') {
        dismissPanel();
        closeMobile();
      }
    }, 0),
  );
  matchMedia('(min-width: 1051px)').addEventListener('change', closeMobile);
  nav.querySelectorAll('a').forEach((a) => {
    if (a.href === location.href) a.setAttribute('aria-current', 'page');
  });

  const indicator = nav.querySelector('.nav-indicator');
  const desktopNav = matchMedia('(min-width: 1051px)');
  const navControls = [...nav.querySelectorAll('.nav-trigger, .nav-direct > a')];

  function moveIndicator(target) {
    if (!indicator || !desktopNav.matches || !target) {
      if (indicator) indicator.classList.remove('is-visible');
      return;
    }
    const headerRect = header.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    if (!rect.width) return;
    indicator.style.transform = `translate3d(${rect.left - headerRect.left}px, 0, 0)`;
    indicator.style.width = `${rect.width}px`;
    indicator.classList.add('is-visible');
  }

  function syncActiveIndicator() {
    const expanded = triggers.find(
      (t) => t.getAttribute('aria-expanded') === 'true',
    );
    const current = nav.querySelector('.nav-direct > a[aria-current="page"]');
    moveIndicator(expanded || current || null);
  }

  navControls.forEach((control) => {
    control.addEventListener('mouseenter', () => moveIndicator(control));
    control.addEventListener('focus', () => moveIndicator(control));
  });
  nav.addEventListener('mouseleave', syncActiveIndicator);
  header.addEventListener('mouseleave', syncActiveIndicator);
  window.addEventListener('resize', syncActiveIndicator, { passive: true });
  syncActiveIndicator();

  const progressBar = header.querySelector('.header-scroll-progress');
  let scrollRaf = 0;
  function updateScrollEffects() {
    scrollRaf = 0;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    header.classList.toggle('is-scrolled', y > 14);
    if (progressBar) {
      const scrollable = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const ratio = Math.max(0, Math.min(1, y / scrollable));
      progressBar.style.transform = `scaleX(${ratio})`;
    }
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollEffects);
    },
    { passive: true },
  );
  window.addEventListener('resize', updateScrollEffects, { passive: true });
  updateScrollEffects();
  mountChatbot({ pageURL, prefix });
}
