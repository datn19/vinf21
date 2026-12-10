import { loadTranslator, locales } from './i18n.js';
import vietnameseKeys from '../locales/vi.json' with { type: 'json' };

const storageKey = 'vinfast-language';
const attributes = [
  'aria-label',
  'aria-description',
  'title',
  'placeholder',
  'alt',
  'data-label',
  'content',
];
const selector = attributes.map((name) => `[${name}]`).join(',');
const skipped =
  'script, style, noscript, svg, textarea, [translate="no"], [contenteditable="true"]';
const originalText = new WeakMap();
const originalAttributes = new WeakMap();
let language = 'vi';
let lookup;

const semanticKeys = new Map(
  Object.entries(vietnameseKeys).map(([key, source]) => [source, key]),
);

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
  if (!lookup) return value;
  const key = normalize(value);
  const semantic = semanticKeys.get(key);
  const translation = (semantic && lookup(semantic)) || lookup(key);
  if (translation)
    return value.replace(
      /^(\s*)[\s\S]*?(\s*)$/,
      (_, before, after) => before + translation + after,
    );
  if (language === 'en') {
    for (const [pattern, format] of patterns)
      if (pattern.test(key)) return key.replace(pattern, format);
  }
  const amount = /^(\d{1,3}(?:\.\d{3})+|\d+) (?:₫|VNĐ|VND|đồng)$/.exec(key);
  if (amount) {
    return new Intl.NumberFormat(locales[language].tag, {
      style: 'currency',
      currency: 'VND',
      currencyDisplay: 'code',
    }).format(Number(amount[1].replaceAll('.', '')));
  }
  if (value.includes(' · '))
    return value.split(' · ').map(localizeText).join(' · ');
  const divider = value.indexOf(': ');
  if (divider > 0) {
    const prefix = normalize(value.slice(0, divider));
    const label = localizeText(prefix);
    if (label !== prefix)
      return label + ': ' + localizeText(value.slice(divider + 2));
  }
  return value;
}

function translateText(node) {
  const parent = node.parentElement;
  if (!parent || parent.closest(skipped) || !node.nodeValue?.trim()) return;
  const previous = originalText.get(node);
  const source =
    previous?.output === node.nodeValue ? previous.source : node.nodeValue;
  const output = localizeText(source);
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
    if (name === 'content' && !element.matches('meta[name="description"]'))
      continue;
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
      else if (record.type === 'attributes') translateAttributes(record.target);
      else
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
      observer.disconnect();
      language = next;
      lookup = translator;
      document.documentElement.lang = next;
      try {
        localStorage.setItem(storageKey, next);
      } catch {}
      translateTree(document.documentElement);
      if (lookup) {
        document
          .querySelectorAll(
            'head, #site-header, main, #site-footer, body > dialog, [data-i18n-root]',
          )
          .forEach((root) => observer.observe(root, options));
        observer.observe(document.body, { childList: true });
      }
      selected(next);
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
