const storageKey = 'vinfast-language';
const dictionaryURL = new URL('../data/english.json', import.meta.url);
const attributes = ['aria-label', 'aria-description', 'title', 'placeholder', 'alt', 'data-label', 'content'];
const selector = attributes.map((name) => `[${name}]`).join(',');
const skipped = 'script, style, noscript, svg, textarea, [translate="no"], [contenteditable="true"]';
const originalText = new WeakMap();
const originalAttributes = new WeakMap();
let language = 'vi';
let dictionary;
let request;
let switchVersion = 0;
let requestedLanguage = 'vi';

function normalize(value) {
  return value.trim().replace(/\s+/g, ' ').normalize('NFC');
}

const patterns = [
  [/^(\d+) kết quả$/, (_, count) => `${count} ${count === '1' ? 'result' : 'results'}`],
  [/^Có (\d+) mục cần kiểm tra\.$/, (_, count) => `Review ${count} ${count === '1' ? 'field' : 'fields'}.`],
  [/^(\d+) chỗ(?: ngồi)?$/, (_, count) => `${count} ${count === '1' ? 'seat' : 'seats'}`],
  [/^(Ảnh|Góc nhìn 3D) · ([\d]+%)$/, (_, type, zoom) => `${type === 'Ảnh' ? 'Image' : '3D view'} · ${zoom}`],
  [/^(Giá niêm yết )?([\d,.]+) (triệu|tỷ) đồng$/, (_, list, amount, scale) =>
    `${list ? 'List Price: ' : ''}VND ${amount.replace(',', '.')} ${scale === 'triệu' ? 'million' : 'billion'}`],
  [/^(Khoảng |Dưới |Tới )?([\d.,]+) (giây|phút|giờ|năm|lít|túi khí)$/, (_, qualifier, number, unit) => {
    const prefixes = { 'Khoảng ': 'Approx. ', 'Dưới ': 'Under ', 'Tới ': 'Up to ' };
    const units = { giây: 'second', phút: 'minute', giờ: 'hour', năm: 'year', lít: 'liter', 'túi khí': 'airbag' };
    const [integer, decimal] = number.split(',');
    const amount = integer.replaceAll('.', ',') + (decimal === undefined ? '' : '.' + decimal);
    return `${prefixes[qualifier] ?? ''}${amount} ${units[unit]}${amount === '1' ? '' : 's'}`;
  }],
];

export function localizeText(value) {
  if (language !== 'en') return value;
  const key = normalize(value);
  const english = Object.hasOwn(dictionary, key) ? dictionary[key] : null;
  if (english) return value.replace(/^(\s*)[\s\S]*?(\s*)$/, (_, before, after) => before + english + after);
  for (const [pattern, format] of patterns)
    if (pattern.test(key)) return key.replace(pattern, format);
  if (value.includes(' · ')) return value.split(' · ').map(localizeText).join(' · ');
  const divider = value.indexOf(': ');
  if (divider > 0) {
    const prefix = normalize(value.slice(0, divider));
    if (Object.hasOwn(dictionary, prefix))
      return dictionary[prefix] + ': ' + localizeText(value.slice(divider + 2));
  }
  return value;
}

function translateText(node) {
  const parent = node.parentElement;
  if (!parent || parent.closest(skipped) || !node.nodeValue?.trim()) return;
  const previous = originalText.get(node);
  const source = previous?.output === node.nodeValue ? previous.source : node.nodeValue;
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
    if (name === 'content' && !element.matches('meta[name="description"]')) continue;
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

function loadEnglish() {
  request ??= fetch(dictionaryURL)
    .then((response) => {
      if (!response.ok) throw new Error('English dictionary could not be loaded.');
      return response.json();
    })
    .catch((error) => {
      request = null;
      throw error;
    });
  return request;
}

export function mountLanguage(control) {
  const status = document.querySelector('#language-status');
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') translateText(record.target);
      else if (record.type === 'attributes') translateAttributes(record.target);
      else record.addedNodes.forEach(translateTree);
    }
    observer.takeRecords();
  });
  async function change(next) {
    const version = ++switchVersion;
    requestedLanguage = next;
    control.setAttribute('aria-busy', 'true');
    try {
      if (next === 'en') dictionary ??= await loadEnglish();
      if (version !== switchVersion) return;
      language = next;
      document.documentElement.lang = next;
      control.dataset.activeLanguage = next;
      control.setAttribute('aria-label', next === 'en' ? 'Language' : 'Ngôn ngữ');
      control.querySelectorAll('[data-language]').forEach((segment) => {
        segment.setAttribute('aria-pressed', String(segment.dataset.language === next));
      });
      try { localStorage.setItem(storageKey, next); } catch {}
      if (next === 'en') {
        translateTree(document.documentElement);
        observer.observe(document.documentElement, {
          subtree: true, childList: true, characterData: true,
          attributes: true, attributeFilter: attributes,
        });
      } else {
        observer.disconnect();
        translateTree(document.documentElement);
      }
      status.textContent = '';
    } catch {
      if (version === switchVersion) {
        requestedLanguage = language;
        status.textContent = 'Không tải được bản tiếng Anh. Vui lòng thử lại.';
      }
    } finally {
      if (version === switchVersion) control.removeAttribute('aria-busy');
    }
  }
  control.addEventListener('click', (event) => {
    const next = event.target.closest('[data-language]')?.dataset.language;
    if (next && next !== requestedLanguage) change(next);
  });
  try { if (localStorage.getItem(storageKey) === 'en') change('en'); } catch {}
}
