const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('./static-server.cjs');

async function chooseSort(page, order) {
  await page.locator('#catalog-sort').click();
  await page.locator('[data-sort-option="' + order + '"]').click();
}

const names = (page) =>
  page.locator('#results .product-card h3').allTextContents();
const sortValue = (page) => new URL(page.url()).searchParams.get('sort');

async function check(page, site, width, theme, language) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(site + '/pages/catalog.html?source=test&kind=car&sort=name');
  const trigger = page.locator('#catalog-sort');
  const toggle = page.locator('.catalog-filter-toggle');
  const panel = page.locator('#catalog-filter-panel');
  const count = page.locator('#result-count');
  await trigger.waitFor();
  if (language !== 'vi') {
    await page.locator('.language-trigger').click();
    await page
      .locator('.language-options [data-language="' + language + '"]')
      .click();
    await page.locator('html[lang="' + language + '"]').waitFor();
  }

  assert.equal(sortValue(page), 'name-asc');
  assert.equal(new URL(page.url()).searchParams.get('source'), 'test');
  assert.equal(
    await page
      .locator('[data-catalog-group="car"]')
      .getAttribute('aria-pressed'),
    'true',
  );
  assert.equal(await panel.getAttribute('inert'), '');
  const ascending = await names(page);
  await trigger.press('End');
  assert.equal(
    await page
      .locator('[data-sort-option="name-desc"]')
      .evaluate((option) => document.activeElement === option),
    true,
  );
  await page.keyboard.press('Enter');
  assert.equal(sortValue(page), 'name-desc');
  assert.deepEqual(await names(page), ascending.slice().reverse());
  await trigger.press('ArrowDown');
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(
    await trigger.evaluate((button) => document.activeElement === button),
    true,
  );
  await trigger.click();
  await page.locator('#search').click();
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
  await page.evaluate(() => document.fonts.ready);
  await trigger.evaluate((button) => button.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await trigger.press('Home');
  const scrollChange = await page
    .locator('[data-sort-option="featured"]')
    .evaluate(async (option) => {
      const before = window.scrollY;
      window.scrollTo({ top: before, behavior: 'instant' });
      option.click();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      return window.scrollY - before;
    });
  assert.equal(scrollChange, 0);
  const featured = await names(page);
  assert.equal(sortValue(page), 'featured');
  await chooseSort(page, 'bestseller');
  const bestseller = await names(page);
  assert.equal(sortValue(page), 'bestseller');
  if (width === 1440 && theme === 'light' && language === 'vi') {
    const priorities = await page.evaluate(async () => {
      const { sortVehicleResults } = await import('../js/vehicle-sort.js');
      const fixtures = [
        { name: 'A', rank: 1, bestseller: false },
        { name: 'B', rank: 2, bestseller: true },
      ];
      return ['featured', 'bestseller'].map(
        (order) => sortVehicleResults(fixtures, order, (item) => item)[0].name,
      );
    });
    assert.deepEqual(priorities, ['A', 'B']);
  }

  await page.locator('[data-catalog-group="scooter"]').click();
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  assert.equal(await panel.getAttribute('inert'), null);
  await panel.locator('[data-catalog-need="city"]').click();
  assert.equal(new URL(page.url()).searchParams.get('need'), 'city');
  const city = await names(page);
  await panel.locator('#price-preset').selectOption('20-45');
  assert.equal(await panel.locator('#price-min').inputValue(), '20');
  assert.equal(await panel.locator('#price-max').inputValue(), '45');
  assert.ok((await names(page)).every((name) => city.includes(name)));
  await panel.locator('#price-min').fill('60');
  assert.equal(await panel.locator('#price-preset').inputValue(), '');
  assert.equal((await names(page)).length, 0);
  assert.equal(
    await panel.locator('#price-max').getAttribute('aria-invalid'),
    'true',
  );
  await panel.locator('#price-max').fill('70');
  assert.equal(
    await panel.locator('#price-max').getAttribute('aria-invalid'),
    'false',
  );
  const total = (await names(page)).length;
  assert.match(await count.textContent(), new RegExp('^' + total));
  assert.match(
    await panel.locator('.catalog-view-results').textContent(),
    new RegExp(String(total)),
  );
  await panel.locator('.catalog-view-results').click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(
    await toggle.evaluate((button) => button === document.activeElement),
    true,
  );
  await page.locator('[data-remove-filter="need"]').click();
  assert.equal(new URL(page.url()).searchParams.has('need'), false);
  await page.locator('.catalog-active [type=reset]').click();
  assert.equal(new URL(page.url()).searchParams.has('pmin'), false);
  assert.equal(new URL(page.url()).searchParams.has('sort'), false);
  await page.locator('#search').fill('VF 6');
  await page.waitForFunction(
    () => document.querySelectorAll('#results article').length === 1,
  );
  assert.equal((await names(page))[0], 'VF 6');
  await page.locator('[data-remove-filter="search"]').click();
  assert.ok((await names(page)).length > 20);
  assert.equal(await page.locator('html').getAttribute('lang'), language);
  assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    width,
  );

  await page.locator('.quick-search-trigger').click();
  const dialog = page.locator('#quick-search-dialog');
  await dialog.locator('[data-qs-tab=car]').click();
  const quickFeatured = await dialog
    .locator('.qs-item strong')
    .allTextContents();
  assert.equal(
    new URL(
      await dialog.locator('[data-qs-catalog-link]').getAttribute('href'),
    ).searchParams.get('sort'),
    'featured',
  );
  await dialog.locator('[data-qs-filter-toggle]').click();
  await dialog.locator('[data-qs-sort]').selectOption('bestseller');
  const quickBestseller = await dialog
    .locator('.qs-item strong')
    .allTextContents();
  assert.deepEqual(quickFeatured, featured.slice(0, quickFeatured.length));
  assert.deepEqual(
    quickBestseller,
    bestseller.slice(0, quickBestseller.length),
  );
  const launch = dialog.locator('[data-qs-catalog-link]');
  assert.equal(
    new URL(await launch.getAttribute('href')).searchParams.get('sort'),
    'bestseller',
  );
  await launch.click();
  await page
    .locator('[data-sort-option="bestseller"][aria-selected="true"]')
    .waitFor({ state: 'attached' });
  assert.equal(
    await page
      .locator('[data-catalog-group="car"]')
      .getAttribute('aria-pressed'),
    'true',
  );
  assert.deepEqual(await names(page), bestseller);
  if (width === 1440 && theme === 'light' && language === 'vi') {
    await page.locator('#ev-advisor > summary').click();
    await page.locator('[data-adv-run]').click();
    assert.ok((await page.locator('.ev-advisor-card').count()) >= 2);
    const favorites = page.locator('#results [data-favorite]');
    await favorites.first().click();
    assert.equal(await favorites.first().getAttribute('aria-pressed'), 'true');
    const trayIds = await page.locator('#results [data-compare-toggle]').evaluateAll(
      (buttons) => buttons.slice(0, 4).map((button) => button.dataset.compareToggle),
    );
    for (const id of trayIds) {
      await page.locator('#results [data-compare-toggle="' + id + '"]').click();
    }
    assert.equal(await page.locator('.compare-tray-chip').count(), 4);
    await page.locator('[data-compare-launch]').click();
    await page.locator('#comparison [data-model]').last().waitFor();
    assert.deepEqual(
      await page.locator('#comparison [data-model]').evaluateAll((selects) => selects.map((select) => select.value)),
      trayIds,
    );
  }
  assert.deepEqual(errors, []);
}

(async () => {
  const server = await start('/vinf21');
  const browser = await chromium.launch();
  const jobs = [1440, 768, 390].flatMap((width) =>
    ['light', 'dark'].flatMap((theme) =>
      ['vi', 'en', 'fr', 'de'].map((language) => [width, theme, language]),
    ),
  );
  const errors = [];
  try {
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let job; (job = jobs.shift());) {
          const [width, theme, language] = job;
          const page = await browser.newPage({
            viewport: { width, height: 900 },
            colorScheme: theme,
          });
          try {
            await check(page, server.base + '/vinf21', width, theme, language);
            console.log('PASS', width, theme, language);
          } catch (error) {
            errors.push([job, error.stack]);
          } finally {
            await page.close();
          }
        }
      }),
    );
    if (errors.length)
      throw new Error(
        errors
          .map(([job, message]) => job.join(' ') + '\n' + message)
          .join('\n'),
      );
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
