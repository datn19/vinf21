import { locales } from './i18n.js';
import { mountLanguage } from './language.js';

export function languageMarkup() {
  return `<div class="header-language" data-language-selector translate="no">
    <button type="button" class="language-trigger" data-language-toggle aria-label="Ngôn ngữ (VI)"
      aria-haspopup="menu" aria-expanded="false" aria-controls="language-options">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
      </svg>
      <span data-language-code>VI</span>
      <svg class="language-chevron" aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>
    </button>
    <div id="language-options" class="language-options" role="menu" aria-label="Ngôn ngữ" inert>
      ${Object.entries(locales)
        .map(
          ([code, locale]) => `<button type="button" lang="${code}"
        role="menuitemradio" tabindex="-1" data-language="${code}" aria-checked="${code === 'vi'}">
        <span class="language-code" aria-hidden="true">${code.toUpperCase()}</span><span>${locale.name}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg>
      </button>`,
        )
        .join('')}
    </div>
    <span class="language-status" role="status"></span>
  </div>`;
}

export function mountLanguageSelector(control, { onOpen, onClose }) {
  const trigger = control.querySelector('[data-language-toggle]');
  const codeLabel = trigger.querySelector('[data-language-code]');
  const panel = control.querySelector('[role="menu"]');
  const status = control.querySelector('[role="status"]');
  const options = [...panel.querySelectorAll('[data-language]')];
  const setOpen = (open) => {
    trigger.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
  };
  const selected = () =>
    options.find((option) => option.getAttribute('aria-checked') === 'true');
  const open = (option = selected()) => {
    onOpen(trigger, () => setOpen(false));
    setOpen(true);
    option.focus({ preventScroll: true });
  };
  const change = mountLanguage({
    busy(loading) {
      if (loading) trigger.setAttribute('aria-busy', 'true');
      else trigger.removeAttribute('aria-busy');
    },
    error: (message) => {
      status.textContent = message;
    },
    selected(code) {
      const { label } = locales[code];
      codeLabel.textContent = code.toUpperCase();
      trigger.setAttribute('aria-label', `${label} (${codeLabel.textContent})`);
      panel.setAttribute('aria-label', label);
      options.forEach((option) =>
        option.setAttribute(
          'aria-checked',
          String(option.dataset.language === code),
        ),
      );
    },
  });
  window.addEventListener('profile-language',event=>change(event.detail));
  trigger.addEventListener('click', () => {
    if (panel.inert) open();
    else onClose();
  });
  control.addEventListener('keydown', (event) => {
    const { key, target } = event;
    if (target === trigger && (key === 'ArrowDown' || key === 'ArrowUp')) {
      event.preventDefault();
      open(key === 'ArrowDown' ? options[0] : options.at(-1));
      return;
    }
    const index = options.indexOf(target);
    if (index === -1) return;
    const steps = {
      ArrowDown: (index + 1) % options.length,
      ArrowUp: (index + options.length - 1) % options.length,
      Home: 0,
      End: options.length - 1,
    };
    if (!Object.hasOwn(steps, key)) return;
    event.preventDefault();
    options[steps[key]].focus();
  });
  control.addEventListener('focusout', (event) => {
    if (control.contains(event.relatedTarget)) return;
    setTimeout(() => {
      if (!control.contains(document.activeElement) && !panel.inert) onClose();
    }, 0);
  });
  options.forEach((option) =>
    option.addEventListener('click', () => {
      onClose();
      trigger.focus({ preventScroll: true });
      change(option.dataset.language);
    }),
  );
}
