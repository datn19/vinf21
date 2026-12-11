const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('./static-server.cjs');

async function check(page, home, locale, theme, stale) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      message.text().startsWith('Quick Search')
    ) {
      errors.push(message.text());
    }
  });
  if (stale) {
    const latest = fs.readFileSync(
      path.join(__dirname, '../js/vehicle-recommendation.js'),
      'utf8',
    );
    const cached = latest.replace(
      'export function hasRecommendationProfile(',
      'function hasRecommendationProfile(',
    );
    assert.notEqual(cached, latest, 'Test fixture must omit the newer export');
    await page.route('**/js/vehicle-recommendation.js', (route) =>
      route.fulfill({
        contentType: 'text/javascript; charset=utf-8',
        body: cached,
      }),
    );
  }

  await page.goto(home + 'index.html', { waitUntil: 'domcontentloaded' });
  if (locale !== 'vi') {
    await page.locator('.language-trigger').click();
    await page
      .locator('.language-options [data-language="' + locale + '"]')
      .click();
    await page.locator('html[lang="' + locale + '"]').waitFor();
  }
  const trigger = page.locator('.quick-search-trigger');
  const dialog = page.locator('#quick-search-dialog');
  const input = dialog.locator('.qs-input');
  await trigger.click();
  await dialog.waitFor();
  assert.equal(
    await input.evaluate((element) => document.activeElement === element),
    true,
  );
  assert.equal(await dialog.locator('.qs-recommendation-card').count(), 4);

  await input.fill('VF 6');
  await dialog.locator('[data-qs-autocomplete-value="VF 6"]').click();
  assert.equal(await input.inputValue(), 'VF 6');
  assert.match(
    await dialog.locator('.qs-item strong').first().textContent(),
    /VF 6/,
  );
  await input.fill('');
  await dialog.locator('[data-qs-history-value="VF 6"]').waitFor();
  assert.equal(await dialog.locator('.qs-recommendation-card').count(), 4);
  const recommendations = await dialog
    .locator('.qs-recommendation-card strong')
    .allTextContents();
  assert.ok(recommendations.some((title) => title.trim() === 'VF 6'));

  await page.keyboard.press('Control+k');
  await dialog.waitFor({ state: 'hidden' });
  await page.keyboard.press('Control+k');
  await dialog.waitFor();
  await dialog.locator('[data-qs-history-value="VF 6"]').waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('html').getAttribute('lang'), locale);
  assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
  assert.equal(await page.locator('#quick-search-dialog').count(), 1);

  await page.goto(home + 'pages/compare.html?models=vf3,vf5,vf7,vf9');
  await page.locator('#comparison [data-model]').last().waitFor();
  assert.equal(await page.locator('#comparison [data-model]').count(), 4);
  assert.equal(
    await page.locator('#comparison [data-swap]:visible').count(),
    3,
  );
  // The shortcut must also initialize the dialog on a page with no previous click.
  await page.keyboard.press('Control+k');
  await dialog.waitFor();
  await dialog.locator('[data-qs-history-value="VF 6"]').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#comparison [data-model]').count(), 4);
  assert.deepEqual(errors, []);
}

(async () => {
  const server = await start('/vinf21');
  const browser = await chromium.launch();
  const jobs = ['vi', 'en', 'fr', 'de'].flatMap((locale) =>
    ['light', 'dark'].flatMap((theme) =>
      [1440, 390].flatMap((width) =>
        [false, true].map((stale) => ({ locale, theme, width, stale })),
      ),
    ),
  );
  try {
    const results = await Promise.allSettled(
      Array.from({ length: 4 }, async () => {
        for (let job; (job = jobs.shift());) {
          const { locale, theme, width, stale } = job;
          const page = await browser.newPage({
            viewport: { width, height: 900 },
            colorScheme: theme,
          });
          try {
            await check(page, server.base + '/vinf21/', locale, theme, stale);
            console.log(
              'PASS',
              locale,
              theme,
              width,
              stale ? 'older dependency' : 'current modules',
            );
          } finally {
            await page.close();
          }
        }
      }),
    );
    for (const result of results)
      if (result.status === 'rejected') throw result.reason;
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
