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
  return (key) => translate(key, { defaultValue: '', skipInterpolation: true });
}
