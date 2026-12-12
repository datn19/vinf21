import { createSwipe } from './swipe.js';
import { enter } from './motion.js';

// A variant replaces the buttons inside the same group. Bind the new nodes
// once, even when the page initializer subsequently scans their ancestor.
const boundTabs = new WeakSet();
export function initTabs(root = document, onActivate = (panel) => enter(panel)) {
  const groups = [...root.querySelectorAll('[data-tabs]')];
  if (root.matches?.('[data-tabs]')) groups.unshift(root);
  groups.forEach((group) => {
    const tabs = [...group.querySelectorAll('[role="tab"]')].filter(
      (tab) => tab.closest('[data-tabs]') === group,
    );
    const activate = (tab) => {
      if (tab.getAttribute('aria-selected') === 'true') return;
      tabs.forEach((item) => {
        const active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
        document.getElementById(item.getAttribute('aria-controls')).hidden =
          !active;
      });
      onActivate(document.getElementById(tab.getAttribute('aria-controls')), tab);
    };
    tabs.forEach((tab, i) => {
      if (boundTabs.has(tab)) return;
      boundTabs.add(tab);
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        let next;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
          next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
          next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next !== undefined) {
          e.preventDefault();
          activate(tabs[next]);
          tabs[next].focus({ preventScroll: Boolean(tab.dataset.specTab) });
        }
      });
    });
  });
}

export function initAccordions(root = document) {
  root.querySelectorAll('[data-accordion]').forEach((button) =>
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
      document.getElementById(button.getAttribute('aria-controls')).hidden =
        open;
    }),
  );
}

export function initSlider(root = document) {
  root.querySelectorAll('[data-slider]').forEach((slider) => {
    const slides = [...slider.querySelectorAll('[data-slide]')],
      dots = [...slider.querySelectorAll('[data-slide-to]')];
    const viewport = document.createElement('div');
    slider.prepend(viewport);
    slides.forEach((slide) => viewport.append(slide));
    const carousel = createSwipe(viewport, slides, (index) => {
      dots.forEach((dot, i) =>
        dot.setAttribute('aria-pressed', String(i === index)),
      );
      slider.querySelector('[data-slide-status]').textContent =
        `${index + 1} / ${slides.length}`;
    });
    slider
      .querySelector('[data-prev]')
      .addEventListener('click', carousel.prev);
    slider
      .querySelector('[data-next]')
      .addEventListener('click', carousel.next);
    dots.forEach((dot, i) =>
      dot.addEventListener('click', () => carousel.go(i)),
    );
  });
}

export function tabsMarkup(id, items) {
  const reference = (title) =>
    title
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;');
  return /* HTML */ `<div data-tabs>
    <div role="tablist" aria-label="${id}">
      ${items.map((item, i) => /* HTML */ `<button type="button" role="tab" data-tab-reference="${reference(item.title)}" id="${id}-tab-${i}" aria-controls="${id}-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span data-i18n-compact>${item.title}</span></button>`).join('')}
    </div>
    ${items.map((item, i) => /* HTML */ `<div role="tabpanel" tabindex="0" id="${id}-panel-${i}" aria-labelledby="${id}-tab-${i}" ${i ? 'hidden' : ''}>${item.content}</div>`).join('')}
  </div>`;
}

export function accordionMarkup(id, title, content) {
  return /* HTML */ `<div class="accordion">
    <h3>
      <button
        type="button"
        data-accordion
        aria-expanded="false"
        aria-controls="${id}"
        id="${id}-label"
      >
        <span data-i18n-compact>${title}</span><span aria-hidden="true">＋</span>
      </button>
    </h3>
    <div id="${id}" role="region" aria-labelledby="${id}-label" hidden>
      ${content}
    </div>
  </div>`;
}
