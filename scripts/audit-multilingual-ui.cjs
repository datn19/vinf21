const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('../tests/static-server.cjs');

const root = path.resolve(__dirname, '..');
const locales = ['vi', 'en', 'fr', 'de'];
const widths = (process.env.UI_WIDTHS || '1440,1051,768,390')
  .split(',')
  .map(Number);
const themes = (process.env.UI_THEMES || 'light,dark').split(',');
const output =
  process.env.UI_REPORT ||
  path.join(require('node:os').tmpdir(), 'vinf-ui-audit.json');
const screenshots = process.env.UI_SCREENSHOTS;
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jvY8AAAAASUVORK5CYII=',
  'base64',
);
const screenshotRoutes = new Set([
  'index.html',
  'pages/vf9.html',
  'pages/test-drive.html',
  'pages/compare.html',
]);

async function measure(page) {
  return page.evaluate(() => {
    const selectors = {
      header: '.header-inner',
      navigation: '#main-nav',
      locale: '.language-trigger',
      action: '.header-cta',
      member: '.account-trigger',
      theme: '.theme-toggle',
      navLabel: '#main-nav :is(.nav-trigger,.nav-direct > a)',
      megaTab: '.mega-body [role=tab]',
      megaCard: '.mega-product-card',
      title: 'main h1',
      selector:
        'main :is([role=tablist],.choice-row,.viewer-modes,[data-segmented])',
      segment: 'main :is([role=tab],.viewer-modes button,.choice-row button)',
      controls: 'main :is(button,select,input:not([type=hidden]),.button)',
      panels:
        'main :is(section,fieldset,form,table,.product-card,.vehicle-feature-card,.vehicle-spec-group)',
      heading: 'main :is(h2,h3)',
      text: 'main :is(p,dd,dt,th,td,figcaption)',
      footer:
        '#site-footer :is(.footer-grid,.footer-grid > div,.footer-contact-row)',
      dialog: 'dialog[open]',
      overlayControl: 'dialog[open] :is(button, input, .qs-chip, .qs-item)',
    };
    const rows = {};
    const round = (n) => Math.round(n * 10) / 10;
    for (const [type, query] of Object.entries(selectors)) {
      [...document.querySelectorAll(query)].forEach((e, i) => {
        if (!e.getClientRects().length || e.closest('[hidden]')) return;
        const r = e.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1) return;
        const style = getComputedStyle(e);
        const range = document.createRange();
        range.selectNodeContents(e);
        const lineHeight =
          parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
        const txt =
          e.querySelector(':scope > [data-i18n-compact]') ||
          (type === 'navLabel' || type === 'action'
            ? e.querySelector('span:not([aria-hidden])') || e
            : e);
        const lineTops = new Set();
        for (const node of txt.childNodes) {
          if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim())
            continue;
          range.selectNodeContents(node);
          for (const box of range.getClientRects())
            lineTops.add(Math.round(box.top / 4) * 4);
        }
        const scrolling = ['scroll', 'auto'].includes(style.overflowX);
        const clipping = ['clip', 'hidden'].includes(style.overflowX);
        rows[type + ':' + i] = [
          round(r.x),
          round(r.y + scrollY),
          round(r.width),
          round(r.height),
          e.scrollWidth - e.clientWidth,
          e.scrollHeight - e.clientHeight,
          round(lineHeight),
          lineTops.size,
          scrolling,
          clipping,
          [
            'navLabel',
            'action',
            'megaTab',
            'segment',
            'heading',
            'title',
          ].includes(type)
            ? e.textContent.trim().replace(/\s+/g, ' ').slice(0, 94)
            : '',
        ];
      });
    }
    const controls = [];
    const controlSelector = [
      'button',
      '[role=tab]',
      '.button',
      '.nav-direct > a',
      '.support-layout > nav > a',
      '.inline-links > a',
      '.mega-tools > a',
      '.mega-text-card strong',
      '.account-shortcut-chip',
      '.qs-badge',
      '.ev-advisor-pill',
      '.ev-match-badge',
      '.compare-tray-chip',
      '.compare-best-tag',
      '.ds-group',
      '.ds-badge',
      '.home-price',
    ].join(', ');
    for (const control of document.querySelectorAll(controlSelector)) {
      if (
        !control.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        }) ||
        control.closest('[hidden], [inert]')
      )
        continue;
      const label = control.textContent.trim().replace(/\s+/g, ' ');
      if (!label || label.length > 55) continue;
      const frame = control.getBoundingClientRect();
      if (frame.width <= 1 || frame.height <= 1) continue;
      const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const lines = [];
      let spills = false;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (
          !node.textContent.trim() ||
          node.parentElement.closest(
            'svg, [aria-hidden=true], .visually-hidden, .sr-only',
          )
        )
          continue;
        range.selectNodeContents(node);
        for (const box of range.getClientRects()) {
          if (!box.width || !box.height) continue;
          const center = (box.top + box.bottom) / 2;
          if (!lines.some((line) => Math.abs(line - center) < 8))
            lines.push(center);
          spills ||= box.left < frame.left - 2 || box.right > frame.right + 2;
        }
      }
      if (lines.length > 1 || spills) {
        const name = control.id || control.className || control.tagName;
        controls.push({ name, label, lines: lines.length, spills });
      }
    }
    return {
      rows,
      controls,
      scrollY,
      height: document.documentElement.scrollHeight,
      overflow: document.documentElement.scrollWidth - innerWidth,
      shift: window.uiShifts || 0,
      theme: document.documentElement.dataset.theme,
    };
  });
}

function compare(route, width, theme, language, state, vi, other) {
  const findings = [];
  const add = (type, id, before, after) =>
    findings.push({
      route,
      width,
      theme,
      language,
      state,
      type,
      id,
      vi: before,
      localized: after,
    });
  if (other.overflow > Math.max(2, vi.overflow + 2))
    add('page-overflow', 'document', vi.overflow, other.overflow);
  const action = other.rows['action:0'];
  if (width >= 1051 && action) {
    const labels = Object.entries(other.rows).filter(([id]) =>
      id.startsWith('navLabel:'),
    );
    for (const [id, label] of labels) {
      if (label[0] + label[2] > action[0] + 1)
        add('nav-overlap', id, vi.rows[id], label);
    }
  }
  for (const [id, next] of Object.entries(other.rows)) {
    const base = vi.rows[id];
    if (!base) continue;
    const type = id.split(':')[0];
    if (next[9] && next[4] > Math.max(3, base[4] + 3))
      add('clipping', id, base, next);
    if (type === 'navLabel' && width >= 1051 && next[7] > 1)
      add('nav-wrap', id, base, next);
    if (
      ['action', 'locale', 'theme', 'member'].includes(type) &&
      Math.abs(next[0] - base[0]) >= 12
    )
      add('header-alignment', id, base, next);
    if (
      [
        'header',
        'navigation',
        'locale',
        'action',
        'member',
        'theme',
        'selector',
        'segment',
        'megaTab',
        'megaCard',
        'dialog',
        'overlayControl',
      ].includes(type)
    ) {
      if (
        Math.abs(next[3] - base[3]) >= 12 ||
        Math.abs(next[2] - base[2]) >= Math.max(28, base[2] * 0.22)
      )
        add('control-proportions', id, base, next);
    }
    if (type === 'title' && next[3] > base[3] * 1.46)
      add('heading-rhythm', id, base, next);
  }
  return findings;
}

async function setLanguage(page, language) {
  await page.locator('.language-trigger').click();
  await page
    .locator('.language-options [data-language="' + language + '"]')
    .click();
  await page.waitForFunction(
    (code) =>
      document.documentElement.lang === code &&
      !document.querySelector('.language-trigger')?.hasAttribute('aria-busy'),
    language,
  );
}

async function states(page, route, width, theme, language) {
  const results = { page: await measure(page) };
  if (screenshots && route === 'index.html') {
    await page
      .locator('.home-scooters [role=tablist]')
      .evaluate((element) =>
        element.scrollIntoView({ block: 'center', behavior: 'instant' }),
      );
    await page.screenshot({
      path: path.join(
        screenshots,
        'scooter-tiers-' + [width, theme, language].join('-') + '.png',
      ),
    });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
  if (screenshots && screenshotRoutes.has(route)) {
    await page.screenshot({
      path: path.join(
        screenshots,
        [route.replace(/[^\w-]+/g, '-'), width, theme, language].join('-') +
          '.png',
      ),
    });
  }
  if (route === 'index.html' && width >= 1051) {
    await page.locator('.nav-trigger[aria-controls="menu-1"]').hover();
    await page.locator('#menu-1 [role="tab"]').nth(1).click();
    results.mega = await measure(page);
    if (screenshots)
      await page.screenshot({
        path: path.join(
          screenshots,
          'mega-' + [width, theme, language].join('-') + '.png',
        ),
      });
    await page.keyboard.press('Escape');
    await page.mouse.move(width / 2, 650);
  }
  if (process.env.UI_INTERACTIVE === '1') {
    if (route === 'index.html') {
      for (const id of await page
        .locator('.nav-trigger')
        .evaluateAll((nodes) =>
          nodes.map((node) => node.getAttribute('aria-controls')),
        )) {
        const trigger = page.locator(
          '.nav-trigger[aria-controls="' + id + '"]',
        );
        if (width < 1051) {
          await page.locator('.menu-toggle').click();
          await trigger.click();
        } else {
          await trigger.hover();
        }
        const panel = page.locator('#' + id);
        await panel.waitFor();
        results[id] = await measure(page);
        const tabs = panel.getByRole('tab');
        for (let index = 1; index < (await tabs.count()); index++) {
          await tabs.nth(index).click();
          results[id + '-tab' + index] = await measure(page);
        }
        await tabs.first().click();
        await page.keyboard.press('Escape');
        if (width < 1051) await page.keyboard.press('Escape');
        await page.mouse.move(width / 2, 850);
      }
      await page.locator('.language-trigger').click();
      results.language = await measure(page);
      await page.keyboard.press('Escape');
      await page.locator('.quick-search-trigger').click();
      await page.locator('.qs-input').fill('VF 9');
      await page
        .locator('.qs-results .qs-item strong')
        .filter({ hasText: /VF 9/ })
        .first()
        .waitFor();
      results.search = await measure(page);
      await page.locator('.qs-chips [data-qs-chip]').nth(2).click();
      await page.locator('.qs-results .qs-badge').first().waitFor();
      results.searchTools = await measure(page);
      await page.keyboard.press('Escape');
      await page.locator('.account-trigger').click();
      await page.locator('#account-notice[open]').waitFor();
      results.account = await measure(page);
      await page.keyboard.press('Escape');
      const scooterTiers = page.locator('.home-scooters [role=tab]');
      for (const index of [1, 2]) {
        const tier = scooterTiers.nth(index);
        await tier.click();
        if ((await tier.getAttribute('aria-selected')) !== 'true')
          throw new Error('The scooter tier did not activate');
        results['scooterTier' + index] = await measure(page);
      }
      await scooterTiers.first().click();
    }
    const featureTabs = page.locator('.vehicle-feature-tabs button');
    if ((await featureTabs.count()) > 1) {
      await featureTabs.last().click();
      await page.waitForFunction(
        () =>
          document
            .querySelector('.vehicle-feature-tabs button:last-child')
            ?.getAttribute('aria-selected') === 'true',
      );
      results.vehicleFeature = await measure(page);
      await featureTabs.first().click();
      await page.waitForFunction(
        () =>
          document
            .querySelector('.vehicle-feature-tabs button:first-child')
            ?.getAttribute('aria-selected') === 'true',
      );
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
  return results;
}

(async () => {
  if (screenshots) fs.mkdirSync(screenshots, { recursive: true });
  const { vehicleViewers } = await import('../data/vehicle-viewers.js');
  const { destinations } = await import('../data/destinations.js');
  const routes = new Set([
    'index.html',
    '404.html',
    ...fs
      .readdirSync(path.join(root, 'pages'))
      .filter((x) => x.endsWith('.html'))
      .map((x) => 'pages/' + x),
    ...vehicleViewers.map((item) => item.route),
    ...destinations
      .map(({ id }) => 'pages/' + id + '.html')
      .filter((x) => fs.existsSync(path.join(root, x))),
  ]);
  const filter = process.env.UI_PAGES?.split(',');
  const jobs = [...routes]
    .filter((x) => !filter || filter.includes(x))
    .flatMap((route) =>
      widths.flatMap((width) =>
        themes.map((theme) => ({ route, width, theme })),
      ),
    );
  const results = [],
    findings = [],
    controlIssues = [],
    errors = [];
  function recordControls(job, language, samples) {
    for (const [state, sample] of Object.entries(samples)) {
      if (sample.overflow > 2)
        findings.push({
          ...job,
          language,
          state,
          type: 'document-overflow',
          pixels: sample.overflow,
        });
      for (const control of sample.controls)
        controlIssues.push({ ...job, language, state, ...control });
    }
  }
  const server = await start('/vinf21');
  const site = server.base + '/vinf21/';
  const browser = await chromium.launch();
  const links = new Set();
  try {
    await Promise.all(
      Array.from({ length: Number(process.env.UI_WORKERS) || 8 }, async () => {
        for (let job; (job = jobs.shift());) {
          const { route, width, theme } = job;
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            colorScheme: theme,
            reducedMotion: 'reduce',
          });
          const page = await context.newPage();
          const pageErrors = [];
          page.on('pageerror', (error) => pageErrors.push(error.message));
          await context.route('**/*', (request) => {
            const r = request.request();
            if (
              !r.url().startsWith(server.base) ||
              r.resourceType() === 'media'
            )
              return request.abort();
            if (
              !screenshots &&
              process.env.UI_REAL_IMAGES !== '1' &&
              r.resourceType() === 'image'
            )
              return request.fulfill({ body: pixel, contentType: 'image/png' });
            return request.continue();
          });
          await page.addInitScript(() => {
            new PerformanceObserver((list) => {
              for (const e of list.getEntries())
                if (!e.hadRecentInput)
                  window.uiShifts = (window.uiShifts || 0) + e.value;
            }).observe({ type: 'layout-shift', buffered: true });
          });
          try {
            await page.goto(site + route, { waitUntil: 'domcontentloaded' });
            await page
              .locator('main')
              .locator(':scope > *')
              .first()
              .waitFor({ state: 'attached' });
            if (vehicleViewers.some((x) => x.route === route))
              await page
                .locator('[data-vehicle-viewer]')
                .first()
                .waitFor({ state: 'attached' });
            await page.evaluate(() => document.fonts.ready);
            for (const href of await page
              .locator('a[href]')
              .evaluateAll((nodes) => nodes.map((x) => x.href))) {
              if (!href.startsWith(site)) continue;
              const url = new URL(href);
              links.add(url.pathname.slice('/vinf21/'.length) + url.search);
            }
            const baseline = await states(page, route, width, theme, 'vi');
            recordControls(job, 'vi', baseline);
            results.push({
              ...job,
              language: 'vi',
              components: Object.keys(baseline.page.rows).length,
              ...baseline.page,
              rows: undefined,
            });
            for (const lang of locales.slice(1)) {
              await setLanguage(page, lang);
              const localized = await states(page, route, width, theme, lang);
              recordControls(job, lang, localized);
              for (const [state, sample] of Object.entries(localized)) {
                findings.push(
                  ...compare(
                    route,
                    width,
                    theme,
                    lang,
                    state,
                    baseline[state],
                    sample,
                  ),
                );
              }
              const { rows, ...geometry } = localized.page;
              results.push({
                ...job,
                language: lang,
                components: Object.keys(rows).length,
                ...geometry,
              });
            }
          } catch (error) {
            errors.push({ ...job, error: error.message.split('\n')[0] });
          } finally {
            if (pageErrors.length) errors.push({ ...job, error: pageErrors });
            await context.close();
          }
        }
      }),
    );
  } finally {
    await browser.close();
    await server.close();
  }
  fs.writeFileSync(
    output,
    JSON.stringify(
      {
        routes: [...routes],
        links: [...links].sort(),
        results,
        findings,
        controlIssues,
        errors,
      },
      null,
      2,
    ),
  );
  console.log(
    results.length,
    'renders;',
    findings.length,
    'comparisons flagged;',
    controlIssues.length,
    'wrapping or overflowing controls;',
    errors.length,
    'errors;',
    output,
  );
  const blocking = new Set([
    'page-overflow',
    'document-overflow',
    'nav-overlap',
    'nav-wrap',
    'clipping',
  ]);
  if (
    errors.length ||
    (process.argv.includes('--strict') &&
      (controlIssues.length || findings.some(({ type }) => blocking.has(type))))
  )
    process.exitCode = 1;
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
