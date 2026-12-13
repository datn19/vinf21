const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const activeEntrances = new WeakMap();
const easing = 'cubic-bezier(.22, 1, .36, 1)';

export function enter(element, distance = 24, delay = 0) {
  if (!element?.animate || reducedMotion.matches) return;
  activeEntrances.get(element)?.cancel();
  const animation = element.animate(
    [
      { opacity: 0, transform: `translateY(${distance}px)` },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    {
      duration: 560,
      delay,
      easing,
      fill: delay ? 'backwards' : 'none',
    },
  );
  activeEntrances.set(element, animation);
}

export function initScrollMotion(root) {
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        enter(entry.target, 32);
        observer.unobserve(entry.target);
      }),
    { threshold: 0.12 },
  );
  root
    .querySelectorAll(
      '.section-intro, .after-sales-grid article, .green-campaign, .ecosystem-content, .ecosystem-image, .buy-tools-grid, .accessory-list, .estore',
    )
    .forEach((element) => observer.observe(element));
}

const SUBPAGE_TARGETS = [
  '.page-heading > .container',
  '.detail-intro',
  '.destination-product-hero',
  '.verified-car-hero > div',
  '.vf5-source-hero > div',
  '.detail-summary',
  '.detail-features article',
  '.detail-feature-images > *',
  '.detail-warranty > *',
  '.destination-card',
  '.destination-tools > *',
  '.accessories-grid article',
  '.accessory-detail > *',
  '.about-values article',
  '.company-sectors article',
  '.support-pair',
  '.support-layout article > section',
  '.article-layout article > section',
  '[data-vehicle-technical]',
  '.vehicle-feature-card',
  '.product-grid > .product-card',
  '.info-panel',
  '.info-film',
  '.service-cover',
  '.service-paths > a',
  '.accordion',
  '.info',
  '.ev-advisor',
  '.ds-row',
].join(', ');

const bound = new WeakSet();

export function initSubpageMotion(root) {
  if (!root || reducedMotion.matches || !('IntersectionObserver' in window)) {
    return;
  }
  const elements = [...root.querySelectorAll(SUBPAGE_TARGETS)].filter(
    (el) => !bound.has(el) && !el.closest('[hidden]'),
  );
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      let batchIndex = 0;
      entries.forEach((entry) => {
        const el = entry.target;
        if (!root.contains(el)) {
          observer.unobserve(el);
          return;
        }
        if (!entry.isIntersecting) return;
        observer.unobserve(el);
        if (el.closest('[hidden]') || el.matches(':focus-within')) return;
        const isSmallCard = el.matches(
          '.product-card, .destination-card, .accessories-grid article, .detail-features article, .vehicle-feature-card, .company-sectors article, .about-values article, .ds-row, .accordion',
        );
        const delay = isSmallCard ? Math.min(batchIndex++ * 45, 225) : 0;
        const distance = isSmallCard ? 20 : 26;
        enter(el, distance, delay);
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
  );

  elements.forEach((el) => {
    bound.add(el);
    observer.observe(el);
  });
}
