const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { start } = require('../tests/static-server.cjs');

const root = path.resolve(__dirname, '..');
const read = (file) =>
  JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const catalogs = {
  en: read('data/english.json'),
  fr: read('locales/fr.json'),
  de: read('locales/de.json'),
};
const vi = read('locales/vi.json');
const keys = new Set([
  ...Object.keys(catalogs.en),
  ...Object.keys(catalogs.fr),
  ...Object.keys(catalogs.de),
  ...Object.values(vi),
]);
const normalize = (value) => value.trim().replace(/\s+/g, ' ').normalize('NFC');
const vietnamese = /[ăđơưạ-ỹ]|\b(?:[Đđ]ang|không|của|VinFast mô phỏng)\b/i;
const vietnameseCopy =
  /(?:^|\s)(?:chưa (?:có|đủ|xác minh)|đang tải|không (?:có|phải|thể|tải)|thông số kỹ thuật|dữ liệu tham chiếu|ảnh tham chiếu|quãng đường|điều kiện thử nghiệm|phiên bản hiện tại|trạm sạc|đăng ký lái thử)(?=\s|[.,;:]|$)/iu;
const unchangedLabels = new Set([
  'Menu',
  'Menu ☰',
  'Email',
  'Nguyễn Văn An',
  'Design',
  'Eco',
  'Plus',
]);
const publicLocationCopy = ['category', 'note', 'sourceLabel', 'openingHours'];
const candidate = (value) => {
  const text = normalize(value);
  return (
    text.length > 1 &&
    !/^https?:\/\//.test(text) &&
    (vietnamese.test(text) ||
      keys.has(text) ||
      (/\b(?:Pin|Eco|Plus)\b/.test(text) && /[áàảãạâăđêôơưÁÀ]/i.test(text)))
  );
};
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jvY8AAAAASUVORK5CYII=',
  'base64',
);

function readSourceInventory() {
  const babel = require('prettier/plugins/babel').parsers.babel;
  const babelOptions = { filepath: '' };
  const files = [];
  const strings = new Map();
  const add = (raw, file) => {
    const text = normalize(
      raw
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' '),
    );
    if (
      !candidate(text) ||
      text.length > 3000 ||
      /(?:\$\{|<\/?[a-z-]+[ >]|^\.?\.\/|^assets\/)/i.test(text)
    )
      return;
    if (!strings.has(text)) strings.set(text, new Set());
    strings.get(text).add(file);
  };
  const readMarkup = (value, file) => {
    if (!/<[a-z]/i.test(value)) return add(value, file);
    const clean = value.replace(
      /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,
      '',
    );
    for (const m of clean.matchAll(
      /\b(?:aria-label|aria-description|aria-valuetext|title|alt|placeholder|data-label|content)\s*=\s*(["'])(.*?)\1/gs,
    ))
      add(m[2], file);
    for (const segment of clean.split(/<[^>]+>/g)) add(segment, file);
  };
  const walkAST = (node, file) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'StringLiteral') readMarkup(node.value, file);
    if (node.type === 'TemplateElement')
      readMarkup(node.value.cooked ?? node.value.raw, file);
    for (const [name, child] of Object.entries(node)) {
      if (
        [
          'loc',
          'comments',
          'tokens',
          'extra',
          'leadingComments',
          'trailingComments',
        ].includes(name)
      )
        continue;
      if (Array.isArray(child)) child.forEach((entry) => walkAST(entry, file));
      else if (child?.type) walkAST(child, file);
    }
  };
  const sourceFiles = [
    'index.html',
    '404.html',
    ...['pages', 'js', 'data'].flatMap((dir) =>
      fs
        .readdirSync(path.join(root, dir), { recursive: true })
        .filter((file) => /\.(html|js|json)$/.test(file))
        .map((file) => path.posix.join(dir, file.replaceAll('\\', '/'))),
    ),
  ];
  for (const file of sourceFiles) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    files.push(file);
    if (file.endsWith('.html')) readMarkup(source, file);
    else if (file.endsWith('.js'))
      walkAST(babel.parse(source, { ...babelOptions, filepath: file }), file);
    else {
      const data = JSON.parse(source);
      if (file === 'data/locator-public.json') {
        for (const location of data.locations) {
          for (const field of publicLocationCopy) {
            if (typeof location[field] === 'string') add(location[field], file);
          }
        }
      }
    }
  }
  return {
    files,
    candidates: Object.fromEntries(
      [...strings].map(([text, sources]) => [text, [...sources]]),
    ),
  };
}

async function inspectRoutes(languages) {
  const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
  const { vehicleViewers } = await import(
    pathToFileURL(path.join(root, 'data/vehicle-viewers.js'))
  );
  const viewerRoutes = new Set(vehicleViewers.map(({ route }) => route));
  const server = await start('/vinf');
  const browser = await chromium.launch();
  const inventory = [
    ...new Set([
      'index.html',
      '404.html',
      ...fs
        .readdirSync(path.join(root, 'pages'))
        .filter((name) => name.endsWith('.html'))
        .map((name) => 'pages/' + name),
      ...vehicleViewers.map((vehicle) => vehicle.route),
    ]),
  ];
  const routeFilter = process.env.I18N_PAGES;
  const routes = routeFilter
    ? inventory.filter((route) => routeFilter.split(',').includes(route))
    : inventory;
  const jobs = languages.flatMap((language) =>
    routes.map((route) => ({ language, route })),
  );
  const results = [];
  const base = server.base + '/vinf/';
  try {
    await Promise.all(
      Array.from(
        {
          length: Math.min(Number(process.env.I18N_WORKERS) || 5, jobs.length),
        },
        async () => {
          const context = await browser.newContext({
            viewport: { width: 1440, height: 900 },
            reducedMotion: 'reduce',
          });
          await context.route('**/*', (request) => {
            const req = request.request();
            if (
              !req.url().startsWith(server.base) ||
              ['media', 'font'].includes(req.resourceType())
            )
              return request.abort();
            if (req.resourceType() === 'image')
              return request.fulfill({ body: pixel, contentType: 'image/png' });
            return request.continue();
          });
          const page = await context.newPage();
          let errors = [];
          page.on('pageerror', (error) => errors.push(error.message));
          await page.goto(base + 'index.html', {
            waitUntil: 'domcontentloaded',
          });
          for (let job; (job = jobs.shift());) {
            const { language, route } = job;
            const strings = new Map();
            errors = [];
            const capture = async (state) => {
              const rows = await page.evaluate(async (moduleUrl) => {
                const { readLocalizationSource } = await import(moduleUrl);
                const skip =
                  'script,style,noscript,[translate="no"],[contenteditable="true"]';
                const rows = [];
                const walker = document.createTreeWalker(
                  document.documentElement,
                  NodeFilter.SHOW_TEXT,
                );
                while (walker.nextNode()) {
                  const node = walker.currentNode;
                  if (!node.parentElement?.closest(skip + ',textarea'))
                    rows.push([
                      readLocalizationSource(node),
                      node.nodeValue,
                      null,
                    ]);
                }
                for (const el of document.querySelectorAll(
                  '[aria-label],[aria-description],[aria-valuetext],[alt],[placeholder],[title],[data-label],meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"],input[type=button],input[type=submit],input[type=reset]',
                )) {
                  if (el.closest(skip)) continue;
                  for (const attr of [
                    'aria-label',
                    'aria-description',
                    'aria-valuetext',
                    'alt',
                    'placeholder',
                    'title',
                    'data-label',
                    'content',
                    'value',
                  ]) {
                    if (
                      !el.hasAttribute(attr) ||
                      (attr === 'value' &&
                        !el.matches(
                          'input:is([type=button],[type=submit],[type=reset])',
                        ))
                    )
                      continue;
                    rows.push([
                      readLocalizationSource(el, attr),
                      el.getAttribute(attr),
                      attr,
                    ]);
                  }
                }
                return rows;
              }, base + 'js/language.js');
              for (const [source, output, attribute] of rows) {
                if (!source || !output || !candidate(source)) continue;
                const key = normalize(source);
                strings.set(key, {
                  source: key,
                  output: normalize(output),
                  attribute,
                  state,
                });
              }
            };
            try {
              await page.evaluate(
                (value) => localStorage.setItem('vinfast-language', value),
                language,
              );
              await page.goto(base + route, {
                waitUntil: 'domcontentloaded',
                timeout: 15000,
              });
              await page.waitForFunction(
                (locale) =>
                  document.documentElement.lang === locale &&
                  !!document.querySelector('.language-trigger') &&
                  !!document.querySelector('main')?.childElementCount,
                language,
                { timeout: 9000 },
              );
              if (viewerRoutes.has(route)) {
                await page.locator('[data-vehicle-viewer]').first().waitFor({
                  state: 'attached',
                  timeout: 9000,
                });
              }
              await capture('initial');
              const step = async (selector, states, limit = Infinity) => {
                const controls = page.locator(selector);
                const count = Math.min(await controls.count(), limit);
                for (let index = 0; index < count; index++) {
                  const clicked = await controls.evaluateAll(
                    (nodes, position) => {
                      const button = nodes[position];
                      if (!button) return false;
                      button.click();
                      return true;
                    },
                    index,
                  );
                  if (!clicked) break;
                  await page.waitForTimeout(40);
                  await capture(states);
                }
              };
              await step('.vehicle-feature-tabs button', 'vehicle features');
              await step('.vehicle-variant-choices button', 'vehicle variants');
              await step('main .swatches button', 'vehicle paint', 14);
              await step('main [data-viewer-zoom-in]', 'vehicle zoom');
              await step('main [data-viewer-reset]', 'vehicle zoom reset');
              await step('main [data-viewer-mode-button="360"]', '360° viewer');
              await step('main [data-viewer-mode-button="3d"]', '3D viewer');
              await step('main [data-viewer-mode-button="2d"]', '2D viewer');
              if (route === 'index.html') {
                await step('.model-picker button', 'homepage model switch');
                await step(
                  '.account-trigger, [data-account-mode="register"], [data-forgot]',
                  'account',
                );
                await page.keyboard.press('Escape');
                await step('.quick-search-trigger', 'search');
                await page.locator('.qs-input').fill('VF 9');
                await page.waitForTimeout(240);
                await capture('search results');
              }
              if (/installment|test-drive|service-booking/.test(route))
                await step(
                  'main form button[type=submit]',
                  'form submission',
                  1,
                );
              if (/compare/.test(route)) {
                await step('[data-add-vehicle]:enabled', 'add third vehicle', 1);
                await step('[data-add-vehicle]:enabled', 'add fourth vehicle', 1);
                await step(
                  '[data-swap]:not([hidden]), [data-group-toggle]',
                  'compare swaps and categories',
                );
                await step('[data-remove]:not([hidden])', 'remove comparison vehicle', 1);
              }
              if (route === 'pages/locations.html') {
                const nextPage = page.locator('[data-page="next"]:enabled');
                while (await nextPage.count()) {
                  await nextPage.click();
                  await capture('location results pagination');
                }
                await page.locator('input[name=query]').fill('VinFast');
                await page.waitForTimeout(120);
                await capture('location search');
              }
            } catch (error) {
              errors.push(error.message.split('\n')[0]);
            }
            const entries = [...strings.values()];
            const missing =
              language === 'vi'
                ? []
                : entries
                    .filter(
                      (entry) =>
                        !unchangedLabels.has(entry.source) &&
                        (entry.source === entry.output ||
                          vietnameseCopy.test(entry.output)),
                    )
                    .map((entry) => ({
                      ...entry,
                      reason:
                        entry.source === entry.output
                          ? 'untranslated'
                          : 'Vietnamese fragment',
                    }));
            results.push({
              ...job,
              total: entries.length,
              covered: entries.length - missing.length,
              percent: entries.length
                ? Math.round(
                    ((entries.length - missing.length) * 10000) /
                      entries.length,
                  ) / 100
                : null,
              missing,
              ...(process.env.I18N_INVENTORY ? { entries } : {}),
              errors,
            });
            if (results.length % 50 === 0)
              console.log(
                `Audited ${results.length}/${routes.length * languages.length} page-language combinations`,
              );
          }
          await context.close();
        },
      ),
    );
  } finally {
    await browser.close();
    await server.close();
  }
  return results.sort(
    (a, b) =>
      a.language.localeCompare(b.language) || a.route.localeCompare(b.route),
  );
}

(async () => {
  const source = readSourceInventory();
  const results = process.argv.includes('--source-only')
    ? []
    : await inspectRoutes(
        (process.env.I18N_LANGUAGES || 'vi,en,fr,de').split(','),
      );
  const missingCatalogKeys = Object.fromEntries(
    Object.entries(catalogs).map(([language, catalog]) => [
      language,
      Object.keys(source.candidates).filter(
        (key) =>
          !Object.hasOwn(catalog, key) &&
          !Object.entries(vi).some(
            ([id, text]) => text === key && Object.hasOwn(catalog, id),
          ),
      ),
    ]),
  );
  const report = { ...source, missingCatalogKeys, results };
  const output =
    process.env.I18N_REPORT || path.join(os.tmpdir(), 'vinf-i18n-audit.json');
  fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  for (const language of new Set(results.map((row) => row.language))) {
    const rows = results.filter((row) => row.language === language);
    const total = rows.reduce((n, page) => n + page.total, 0);
    const covered = rows.reduce((n, page) => n + page.covered, 0);
    console.log(
      `${language}: ${covered}/${total} (${((100 * covered) / total).toFixed(2)}%), ${rows.length} routes, ${rows.filter((row) => row.errors.length).length} routes with errors`,
    );
  }
  console.log(
    `Source audit: ${source.files.length} files, ${Object.keys(source.candidates).length} candidates. Report: ${output}`,
  );
  if (
    process.argv.includes('--strict') &&
    results.some((row) => row.missing.length || row.errors.length)
  )
    process.exitCode = 1;
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
