const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('./static-server.cjs');

async function choose(page, language, wait = true) {
  await page.locator('.language-trigger').click();
  await page
    .locator('.language-options [data-language="' + language + '"]')
    .click();
  if (wait)
    await page.waitForFunction(
      (code) =>
        document.documentElement.lang === code &&
        !document.querySelector('.language-trigger').hasAttribute('aria-busy'),
      language,
    );
}

async function check(browser, site, width, theme) {
  const context = await browser.newContext({
    viewport: { width, height: 890 },
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const localeRequests = [];
  const extraAssets = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (/\/(english|fr|de)\.json$/.test(url.pathname))
      localeRequests.push(url.pathname);
    if (
      /\.glb$|model-viewer\.min\.js/.test(url.pathname) ||
      url.hostname.endsWith('sketchfab.com')
    )
      extraAssets.push(url.href);
  });
  let allowFrench;
  const gate = new Promise((resolve) => (allowFrench = resolve));
  await context.route('**/locales/fr.json', async (route) => {
    await gate;
    await route.continue();
  });
  await context.route('https://sketchfab.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<p>Embed lifecycle fixture</p>',
    }),
  );

  try {
    await page.goto(site + '/pages/vf9.html', {
      waitUntil: 'domcontentloaded',
    });
    const viewer = page.locator('[data-vehicle-viewer]');
    const summary = page.locator('[data-vehicle-summary]');
    const features = page.locator('[data-vehicle-features]');
    await viewer.waitFor();
    await summary.locator('.vehicle-variant-choices button').last().click();
    await viewer.locator('.swatches button').last().click();
    await viewer.locator('.exterior-stage[aria-busy="false"]').waitFor();
    await viewer.locator('[data-viewer-zoom-in]').click();
    const featureTab = features.locator('[role="tab"]').last();
    await featureTab.click();
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-vehicle-features] [role=tab]:last-child')
          ?.getAttribute('aria-selected') === 'true',
    );

    const state = () =>
      page.evaluate(() => {
        const root = document.querySelector('[data-vehicle-viewer]');
        return {
          variant: document.querySelector('[data-vehicle-summary]').dataset
            .selectedVariant,
          color: root.dataset.selectedColor,
          mode: root.dataset.viewerMode,
          zoom: root
            .querySelector('.viewer-stage')
            .style.getPropertyValue('--viewer-zoom'),
          feature: document.querySelector('[data-vehicle-features]').dataset
            .selectedCategory,
          theme: document.documentElement.dataset.theme,
          navigationCount: performance.getEntriesByType('navigation').length,
        };
      });
    const before = await state();
    const reading = page.locator('[data-vehicle-technical] h2').first();
    await reading.evaluate((el) =>
      window.scrollBy({
        top: el.getBoundingClientRect().top - 84,
        behavior: 'instant',
      }),
    );
    const firstTop = await reading.evaluate(
      (el) => el.getBoundingClientRect().top,
    );
    await choose(page, 'fr', false);
    assert.equal(await page.locator('html').getAttribute('lang'), 'vi');
    await choose(page, 'de');
    const french = page.waitForResponse((response) =>
      response.url().endsWith('/fr.json'),
    );
    allowFrench();
    await french;
    assert.equal(await page.locator('html').getAttribute('lang'), 'de');
    const nextTop = await reading.evaluate(
      (el) => el.getBoundingClientRect().top,
    );
    assert.ok(
      Math.abs(firstTop - nextTop) < 12,
      'Reading anchor moved by ' + (nextTop - firstTop),
    );
    for (const code of ['fr', 'en', 'vi', 'de']) await choose(page, code);
    assert.deepEqual(await state(), before);
    assert.equal(new Set(localeRequests).size, 3);
    assert.equal(localeRequests.length, 3);
    assert.deepEqual(extraAssets, []);

    const mode3d = viewer.locator('[data-viewer-mode-button="3d"]');
    await mode3d.click();
    const iframe = viewer.locator('iframe');
    await iframe.waitFor();
    const embed = await iframe.elementHandle();
    const requests = extraAssets.length;
    await choose(page, 'fr');
    await page
      .getByRole('link', { name: 'Voir les versions', exact: true })
      .waitFor();
    await page.getByText('Dès 1,348 Md VND', { exact: true }).waitFor();
    assert.equal(await viewer.getAttribute('data-viewer-mode'), '3d');
    assert.equal(
      await embed.evaluate(
        (node) =>
          node === document.querySelector('[data-vehicle-viewer] iframe'),
      ),
      true,
    );
    assert.equal(extraAssets.length, requests);

    await page.goto(site + '/pages/test-drive.html?model=vf9', {
      waitUntil: 'domcontentloaded',
    });
    await page.locator('html[lang="fr"]').waitFor();
    const form = page.locator('#test-drive');
    await form.waitFor();
    await page.locator('#city').selectOption({ label: 'Hà Nội' });
    await page
      .locator('#date')
      .fill(await page.locator('#date').getAttribute('min'));
    await page.locator('#consent').check();
    const values = () =>
      form.evaluate((node) => ({
        model: node.querySelector('#model').value,
        city: node.querySelector('#city').value,
        date: node.querySelector('#date').value,
        consent: node.querySelector('#consent').checked,
      }));
    const expected = await values();
    await choose(page, 'en');
    await choose(page, 'de');
    assert.deepEqual(await values(), expected);
    await form.locator('button[type="submit"]').click();
    await page.locator('main dialog[open]').waitFor();
    await page.keyboard.press('Escape');
    if (width < 1051) await page.locator('.menu-toggle').click();
    await page.locator('[aria-controls="menu-1"]').click();
    await page.locator('#menu-1 [role="tab"]').nth(1).click();
    await Promise.all([
      page.waitForURL('**/pages/minio-green.html'),
      page
        .locator('#menu-1 [role="tabpanel"]:visible .mega-product-card')
        .first()
        .click(),
    ]);
    await page.locator('html[lang="de"]').waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'PASS',
      width,
      theme,
      'anchor delta',
      Math.round(nextTop - firstTop),
      'px; stale response, locale cache, variant, paint, zoom, tab, embed, form',
    );
  } finally {
    allowFrench();
    await context.close();
  }
}

(async () => {
  const server = await start('/vinf21');
  const browser = await chromium.launch();
  try {
    await check(browser, server.base + '/vinf21', 1440, 'light');
    await check(browser, server.base + '/vinf21', 390, 'dark');
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
