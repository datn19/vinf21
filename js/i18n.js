export const locales = {
  vi: {
    name: 'Tiếng Việt',
    tag: 'vi-VN',
    label: 'Ngôn ngữ',
    error: 'Không tải được bản dịch. Vui lòng thử lại.',
  },
  en: {
    name: 'English',
    tag: 'en',
    label: 'Language',
    error: 'The translation could not load. Please try again.',
    resource: '../data/english.json',
  },
  fr: {
    name: 'Français',
    tag: 'fr-FR',
    label: 'Langue',
    error: 'Impossible de charger la traduction. Veuillez réessayer.',
    resource: '../locales/fr.json',
  },
  de: {
    name: 'Deutsch',
    tag: 'de-DE',
    label: 'Sprache',
    error:
      'Die Übersetzung konnte nicht geladen werden. Bitte erneut versuchen.',
    resource: '../locales/de.json',
  },
};

let engine;
const pending = new Map();
const translators = new Map();
const numberToken =
  /\d{1,3}(?:[\u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)*/g;
const numberSlot = '\u0001';

function numericTemplates(catalog) {
  const templates = new Map();
  for (const [source, translation] of Object.entries(catalog)) {
    if (
      typeof translation !== 'string' ||
      source.replace(/[^\p{L}]/gu, '').length < 9
    )
      continue;
    const sourceNumbers = source.match(numberToken);
    const targetNumbers = translation.match(numberToken);
    if (
      !sourceNumbers ||
      sourceNumbers.length !== targetNumbers?.length ||
      sourceNumbers.some(
        (value, index) =>
          value.replace(/\D/g, '') !== targetNumbers[index].replace(/\D/g, ''),
      )
    )
      continue;
    const key = source.replace(numberToken, numberSlot);
    const pattern = translation.replace(numberToken, numberSlot);
    if (!templates.has(key)) templates.set(key, pattern);
    else if (templates.get(key) !== pattern) templates.set(key, null);
  }
  return templates;
}

function getEngine() {
  engine ??= Promise.all([
    import('../assets/vendor/i18n/i18next.js'),
    import('../assets/vendor/i18n/http-backend.js'),
  ])
    .then(async ([{ default: i18next }, { default: HttpBackend }]) => {
      const instance = i18next.createInstance();
      await instance.use(HttpBackend).init({
        lng: 'vi',
        supportedLngs: Object.keys(locales),
        fallbackLng: false,
        resources: { vi: { site: {} } },
        partialBundledLanguages: true,
        ns: ['site'],
        defaultNS: 'site',
        keySeparator: false,
        nsSeparator: false,
        maxRetries: 0,
        interpolation: { escapeValue: false },
        backend: {
          loadPath: ([code]) =>
            new URL(locales[code].resource, import.meta.url).href,
        },
      });
      return instance;
    })
    .catch((error) => {
      engine = null;
      throw error;
    });
  return engine;
}

export async function loadTranslator(code) {
  if (code === 'vi') return null;
  if (translators.has(code)) return translators.get(code);
  const instance = await getEngine();
  if (!instance.hasResourceBundle(code, 'site')) {
    if (!pending.has(code)) {
      const request = new Promise((resolve, reject) => {
        instance.reloadResources([code], ['site'], (error) => {
          if (error) reject(error);
          else if (!instance.hasResourceBundle(code, 'site'))
            reject(new Error(`Missing locale: ${code}`));
          else resolve();
        });
      }).finally(() => pending.delete(code));
      pending.set(code, request);
    }
    await pending.get(code);
  }
  const translate = instance.getFixedT(code, 'site');
  const templates = numericTemplates(instance.getResourceBundle(code, 'site'));
  const lookup = (key) =>
    translate(key, { defaultValue: '', skipInterpolation: true });
  lookup.numberTemplate = (source) => {
    const numbers = source.match(numberToken);
    if (!numbers) return '';
    const template = templates.get(source.replace(numberToken, numberSlot));
    if (!template) return '';
    let index = 0;
    return template.replaceAll(numberSlot, () => numbers[index++]);
  };
  translators.set(code, lookup);
  return lookup;
}
