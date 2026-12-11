import { loadTranslator, locales } from './i18n.js';
import vietnameseKeys from '../locales/vi.json' with { type: 'json' };

const storageKey = 'vinfast-language';
const attributes = [
  'aria-label',
  'aria-description',
  'aria-valuetext',
  'title',
  'placeholder',
  'alt',
  'data-label',
  'content',
  'value',
];
const skipped =
  'script, style, noscript, [translate="no"], [contenteditable="true"]';
const metadata =
  'meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[name="twitter:title"], meta[name="twitter:description"]';
const labelInput = 'input:is([type="button"], [type="submit"], [type="reset"])';
const selector = [
  ...attributes
    .filter((name) => name !== 'value' && name !== 'content')
    .map((name) => `[${name}]`),
  labelInput,
  metadata,
].join(',');
const amountFormatters = new Map();
const units = {
  en: {
    from: 'From',
    perCharge: 'km per charge',
    image: 'Image',
    view3d: '3D view',
  },
  fr: {
    from: 'À partir de',
    perCharge: 'km par recharge',
    image: 'Image',
    view3d: 'Vue 3D',
  },
  de: {
    from: 'Ab',
    perCharge: 'km pro Ladung',
    image: 'Bild',
    view3d: '3D-Ansicht',
  },
};
const originalText = new WeakMap();
const originalAttributes = new WeakMap();
let language = 'vi';
let lookup;
const textCache = new Map();

export function readLocalizationSource(node, attribute) {
  const current = attribute ? node.getAttribute(attribute) : node.nodeValue;
  const previous = attribute
    ? originalAttributes.get(node)?.get(attribute)
    : originalText.get(node);
  return previous?.output === current ? previous.source : current;
}

const semanticKeys = new Map();
const compactKeys = new Map();
const headingKeys = new Map();
for (const [key, source] of Object.entries(vietnameseKeys)) {
  if (key.startsWith('compact.heading.')) headingKeys.set(source, key);
  else if (key.startsWith('compact.')) compactKeys.set(source, key);
  else semanticKeys.set(source, key);
}

function normalize(value) {
  return value.trim().replace(/\s+/g, ' ').normalize('NFC');
}

const patterns = [
  [
    /^(\d+) kết quả$/,
    (_, count) => `${count} ${count === '1' ? 'result' : 'results'}`,
  ],
  [
    /^Có (\d+) mục cần kiểm tra\.$/,
    (_, count) => `Review ${count} ${count === '1' ? 'field' : 'fields'}.`,
  ],
  [
    /^(\d+) chỗ(?: ngồi)?$/,
    (_, count) => `${count} ${count === '1' ? 'seat' : 'seats'}`,
  ],
  [
    /^(Ảnh|Góc nhìn 3D) · ([\d]+%)$/,
    (_, type, zoom) => `${type === 'Ảnh' ? 'Image' : '3D view'} · ${zoom}`,
  ],
  [
    /^(Giá niêm yết )?([\d,.]+) (triệu|tỷ) đồng$/,
    (_, list, amount, scale) =>
      `${list ? 'List Price: ' : ''}VND ${amount.replace(',', '.')} ${scale === 'triệu' ? 'million' : 'billion'}`,
  ],
  [
    /^(Khoảng |Dưới |Tới )?([\d.,]+) (giây|phút|giờ|năm|lít|túi khí)$/,
    (_, qualifier, number, unit) => {
      const prefixes = {
        'Khoảng ': 'Approx. ',
        'Dưới ': 'Under ',
        'Tới ': 'Up to ',
      };
      const units = {
        giây: 'second',
        phút: 'minute',
        giờ: 'hour',
        năm: 'year',
        lít: 'liter',
        'túi khí': 'airbag',
      };
      const [integer, decimal] = number.split(',');
      const amount =
        integer.replaceAll('.', ',') +
        (decimal === undefined ? '' : '.' + decimal);
      return `${prefixes[qualifier] ?? ''}${amount} ${units[unit]}${amount === '1' ? '' : 's'}`;
    },
  ],
];

export function localizeText(value) {
  return translateCopy(value);
}

function translateCopy(value, contextKey) {
  if (!lookup) return value;
  const key = normalize(value);
  let translation = contextKey && lookup(contextKey);
  if (!translation) translation = textCache.get(key);
  if (translation === undefined) {
    translation = translateKey(key);
    if (textCache.size >= 4096) textCache.clear();
    textCache.set(key, translation);
  }
  if (translation === key) return value;
  return value.replace(
    /^(\s*)[\s\S]*?(\s*)$/,
    (_, before, after) => before + translation + after,
  );
}

export function currentLocale() {
  return locales[language].tag;
}

function translateKey(key) {
  const semantic = semanticKeys.get(key);
  const translation = (semantic && lookup(semantic)) || lookup(key);
  if (translation) return translation;
  const initial = key.charAt(0);
  if (/\p{Ll}/u.test(initial)) {
    const capitalized = lookup(initial.toUpperCase() + key.slice(1));
    if (capitalized)
      return (
        capitalized.charAt(0).toLocaleLowerCase(currentLocale()) +
        capitalized.slice(1)
      );
  }
  const paintLabel = /^Chọn màu (.+)$/u.exec(key);
  if (paintLabel) return `${localizeText('Chọn màu')} ${paintLabel[1]}`;
  const slideLabel = /^(.+), (\d+) \/ (\d+)$/u.exec(key);
  if (slideLabel)
    return `${localizeText(slideLabel[1])}, ${slideLabel[2]} / ${slideLabel[3]}`;
  if (language === 'en') {
    for (const [pattern, format] of patterns)
      if (pattern.test(key)) return key.replace(pattern, format);
  }
  const display = units[language];
  const amount = /^(Từ )?(\d{1,3}(?:\.\d{3})+|\d+)\s*(?:₫|VNĐ|VND|đồng)$/.exec(
    key,
  );
  if (amount) {
    if (!amountFormatters.has(language)) {
      amountFormatters.set(
        language,
        new Intl.NumberFormat(currentLocale(), {
          style: 'currency',
          currency: 'VND',
          currencyDisplay: 'code',
        }),
      );
    }
    return (
      (amount[1] ? display.from + ' ' : '') +
      amountFormatters
        .get(language)
        .format(Number(amount[2].replaceAll('.', '')))
    );
  }
  const range = /^(~?\d+(?:[.,]\d+)?)\s*km\/lần sạc$/.exec(key);
  if (range) return `${range[1]} ${display.perCharge}`;
  const zoom = /^(Ảnh|Góc nhìn 3D) · ([\d]+%)$/.exec(key);
  if (zoom)
    return `${zoom[1] === 'Ảnh' ? display.image : display.view3d} · ${zoom[2]}`;
  const results = /^(\d+) kết quả$/.exec(key);
  if (results) {
    const n = Number(results[1]);
    const result = {
      en: ['result', 'results'],
      fr: ['résultat', 'résultats'],
      de: ['Ergebnis', 'Ergebnisse'],
    };
    return `${n} ${result[language][n === 1 ? 0 : 1]}`;
  }
  const template = lookup.numberTemplate?.(key);
  if (template) return template;
  if (key.endsWith(':')) {
    const title = key.slice(0, -1).trimEnd();
    const converted = localizeText(title);
    if (converted !== title)
      return converted + (language === 'fr' ? ' :' : ':');
  }
  for (const separator of [' · ', ' — ', ' ↗', ' / ']) {
    if (key.includes(separator))
      return key.split(separator).map(localizeText).join(separator);
  }
  const divider = key.indexOf(': ');
  if (divider > 0) {
    const prefix = normalize(key.slice(0, divider));
    const label = localizeText(prefix);
    if (label !== prefix)
      return label + ': ' + localizeText(key.slice(divider + 2));
  }
  const sentences = key.split(/(?<=[.!?]) (?=\p{L})/u);
  if (sentences.length > 1) return sentences.map(localizeText).join(' ');
  if (key.includes('; ')) return key.split('; ').map(localizeText).join('; ');
  return key;
}

function translateText(node) {
  const parent = node.parentElement;
  if (
    !parent ||
    parent.closest(`${skipped}, textarea`) ||
    !node.nodeValue?.trim()
  )
    return;
  const previous = originalText.get(node);
  const source =
    previous?.output === node.nodeValue ? previous.source : node.nodeValue;
  const compact =
    parent.hasAttribute('data-i18n-compact') ||
    parent.matches(
      'button, .button, .inline-links > a, .account-shortcut-chip',
    );
  const contextKey = parent.matches('main h1')
    ? headingKeys.get(normalize(source))
    : compact && compactKeys.get(normalize(source));
  const output = translateCopy(source, contextKey || undefined);
  originalText.set(node, { source, output });
  if (output === node.nodeValue) return;
  // Giá trị gửi của option mặc định lấy từ nhãn. Ghim giá trị gốc trước khi đổi nhãn.
  const option = parent.closest('option');
  if (option && !option.hasAttribute('value')) option.value = option.value;
  node.nodeValue = output;
}

function translateAttributes(element) {
  if (element.closest(skipped)) return;
  let originals = originalAttributes.get(element);
  if (!originals) originalAttributes.set(element, (originals = new Map()));
  for (const name of attributes) {
    if (name === 'content' && !element.matches(metadata)) continue;
    if (name === 'value' && !element.matches(labelInput)) continue;
    const current = element.getAttribute(name);
    if (current === null) {
      originals.delete(name);
      continue;
    }
    const previous = originals.get(name);
    const source = previous?.output === current ? previous.source : current;
    const output = localizeText(source);
    originals.set(name, { source, output });
    if (output !== current) element.setAttribute(name, output);
  }
}

function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateText(root);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest(skipped)) return;
  if (root.matches(selector)) translateAttributes(root);
  root.querySelectorAll(selector).forEach(translateAttributes);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) translateText(walker.currentNode);
}

function readingAnchor() {
  if (window.scrollY === 0) return null;
  const headerBottom =
    document.querySelector('#site-header')?.getBoundingClientRect().bottom || 0;
  const y = Math.max(0, headerBottom) + 16;
  const target = document
    .elementFromPoint(window.innerWidth / 2, y)
    ?.closest('main :is(h1, h2, h3, p, li, tr, figure, article, section)');
  return target && { target, top: target.getBoundingClientRect().top };
}

export function mountLanguage({ busy, selected, error }) {
  let switchVersion = 0;
  let requestedLanguage = language;
  const options = {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: attributes,
  };
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') translateText(record.target);
      else if (record.type === 'attributes') {
        if (
          record.attributeName !== 'value' ||
          record.target.matches(labelInput)
        )
          translateAttributes(record.target);
      } else
        record.addedNodes.forEach((node) => {
          translateTree(node);
          if (
            record.target === document.body &&
            node.matches?.('dialog, [data-i18n-root]')
          )
            observer.observe(node, options);
        });
    }
    observer.takeRecords();
  });
  async function change(next) {
    if (!Object.hasOwn(locales, next) || next === requestedLanguage) return;
    const version = ++switchVersion;
    requestedLanguage = next;
    busy(true);
    error('');
    try {
      const translator = await loadTranslator(next);
      if (version !== switchVersion) return;
      const anchor = readingAnchor();
      observer.disconnect();
      language = next;
      lookup = translator;
      textCache.clear();
      document.documentElement.lang = next;
      try {
        localStorage.setItem(storageKey, next);
      } catch {}
      translateTree(document.documentElement);
      if (anchor?.target.isConnected) {
        const delta = anchor.target.getBoundingClientRect().top - anchor.top;
        if (Math.abs(delta) > 1)
          window.scrollBy({ top: delta, behavior: 'instant' });
      }
      if (lookup) {
        document
          .querySelectorAll(
            'head, #site-header, main, #site-footer, body > dialog, [data-i18n-root]',
          )
          .forEach((root) => observer.observe(root, options));
        observer.observe(document.body, { childList: true });
      }
      selected(next);
      window.dispatchEvent(new Event('site-language-change'));
    } catch {
      if (version === switchVersion) {
        requestedLanguage = language;
        error(locales[language].error);
      }
    } finally {
      if (version === switchVersion) busy(false);
    }
  }
  try {
    change(localStorage.getItem(storageKey));
  } catch {}
  return change;
}
