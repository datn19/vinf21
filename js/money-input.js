const digits = {
  vi: 'không một hai ba bốn năm sáu bảy tám chín',
  en: 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
  fr: 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize',
  de: 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn',
};
const scales = {
  vi: ['', 'nghìn', 'triệu', 'tỷ'],
  en: ['', 'thousand', 'million', 'billion'],
  fr: ['', 'mille', 'million', 'milliard'],
  de: ['', 'tausend', 'Million', 'Milliarde'],
};
const join = (...parts) => parts.filter(Boolean).join(' ');
function group(n, lang, higher, scale) {
  const d = digits[lang].split(' ');
  const h = Math.floor(n / 100), r = n % 100, t = Math.floor(r / 10), u = r % 10;
  if (lang === 'vi') return join(
    h || higher ? d[h] + ' trăm' : '',
    t > 1 ? d[t] + ' mươi' : t ? 'mười' : h || higher ? 'lẻ' : '',
    !u ? '' : u === 5 && t ? 'lăm' : u === 1 && t > 1 ? 'mốt' : u === 4 && t > 1 ? 'tư' : d[u],
  );
  if (lang === 'en') return join(h && d[h] + ' hundred', r && (d[r] ||
    'x x twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')[t] + (u ? '-' + d[u] : '')));
  if (lang === 'de') {
    const stem = x => x === 1 ? 'ein' : d[x];
    return (h ? stem(h) + 'hundert' : '') + (!r ? '' : r === 1 && scale === 1 ? 'ein' :
      d[r] || (u ? stem(u) + 'und' : '') + 'x x zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig'.split(' ')[t]);
  }
  function french(x) {
    if (d[x]) return d[x];
    if (x < 20) return 'dix-' + d[x - 10];
    if (x >= 80) return 'quatre-vingt' + (x === 80 ? (scale === 1 ? '' : 's') : '-' + french(x - 80));
    const tens = Math.min(Math.floor(x / 10), 6), rest = x - tens * 10;
    return 'x x vingt trente quarante cinquante soixante'.split(' ')[tens] +
      (!rest ? '' : (rest === 1 || rest === 11 ? ' et ' : '-') + french(rest));
  }
  return join(h && join(h > 1 && d[h], h > 1 && !r && scale !== 1 ? 'cents' : 'cent'), r && french(r));
}

export function amountWords(value, locale = 'vi') {
  if (value === '' || value == null || !/^\d{1,13}$/.test(String(value))) return '';
  const lang = locale.split('-')[0];
  const parts = [];
  for (let i = 3; i >= 0; i--) {
    const n = Math.floor(Number(value) / 1000 ** i) % (i === 3 ? 10000 : 1000);
    if (!n) continue;
    let name = scales[lang][i];
    let count = n >= 1000
      ? amountWords(n, lang).replace(/ (đồng|Vietnamese dong|dôngs|Dong)$/, '').toLowerCase()
      : group(n, lang, parts.length > 0, i);
    if (lang === 'fr' && i === 1 && n === 1) count = '';
    if (lang === 'de' && i > 1 && n === 1) count = 'eine';
    if (i > 1 && n > 1) name += lang === 'fr' ? 's' : lang === 'de' ? (i === 3 ? 'n' : 'en') : '';
    if (lang === 'de' && i === 1) parts.push(count + name);
    else if (lang === 'de' && !i && parts.at(-1)?.endsWith('tausend')) parts[parts.length - 1] += count;
    else parts.push(join(count, name));
  }
  const currency = { vi: 'đồng', en: 'Vietnamese dong', fr: Number(value) > 1 ? 'dôngs' : 'dông', de: 'Dong' };
  const words = join(parts.join(' ') || digits[lang].split(' ')[0], lang === 'fr' && +value && !(value % 1e6) && 'de', currency[lang]);
  return words[0].toUpperCase() + words.slice(1);
}

// Keep native number controls for constraint validation, calculator code and FormData.
export function moneyInputs(form, names) {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  for (const name of names) {
    const raw = form.elements.namedItem(name);
    if (!raw) continue;
    raw.max = '999999999999';
    const box = document.createElement('span');
    box.className = 'money-field';
    box.translate = false;
    box.innerHTML = '<input type="text" inputmode="numeric" autocomplete="off"><span></span>';
    const input = box.firstElementChild, words = box.lastElementChild;
    raw.before(box);
    box.append(raw);
    raw.tabIndex = -1;
    raw.setAttribute('aria-hidden', 'true');
    raw.addEventListener('focus', () => input.focus());
    function sync() {
      const lang = document.documentElement.lang || 'vi';
      input.value = raw.value === '' ? '' : new Intl.NumberFormat(lang).format(+raw.value);
      input.style.width = Math.max(3, input.value.length + 1) + 'ch';
      const text = amountWords(raw.value, lang);
      words.textContent = text ? '(' + text + ')' : '';
    }
    Object.defineProperty(raw, 'value', {
      configurable: true, get: descriptor.get,
      set(value) { descriptor.set.call(this, value); sync(); },
    });
    input.addEventListener('beforeinput', event => {
      if (event.inputType !== 'deleteContentBackward' || input.selectionStart !== input.selectionEnd) return;
      const pos = input.selectionStart;
      if (pos > 1 && /\D/.test(input.value[pos - 1])) input.setSelectionRange(pos - 2, pos);
    });
    input.addEventListener('input', event => {
      event.stopPropagation();
      const before = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
      const next = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
      if (next.length > 12 || /[-+]|\d[eE]\d/.test(input.value)) return sync();
      raw.value = next;
      let pos = 0, left = before;
      while (left && pos < input.value.length) if (/\d/.test(input.value[pos++])) left--;
      input.setSelectionRange(pos, pos);
      raw.dispatchEvent(new Event('input', { bubbles: true }));
    });
    input.addEventListener('change', event => {
      event.stopPropagation();
      raw.dispatchEvent(new Event('change', { bubbles: true }));
    });
    form.addEventListener('reset', () => queueMicrotask(sync));
    window.addEventListener('site-language-change', sync);
    sync();
  }
}
