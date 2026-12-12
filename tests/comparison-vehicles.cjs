const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('./static-server.cjs');

const languages = {
  vi: ['Thêm xe thứ 3', 'Thêm xe thứ 4', 'Tối đa 4 xe'],
  en: ['Add 3rd vehicle', 'Add 4th vehicle', '4 vehicles maximum'],
  fr: [
    'Ajouter un 3e véhicule',
    'Ajouter un 4e véhicule',
    '4 véhicules maximum',
  ],
  de: [
    '3. Fahrzeug hinzufügen',
    '4. Fahrzeug hinzufügen',
    'Maximal 4 Fahrzeuge',
  ],
};
const widths = [1440, 768, 390];
const themes = ['light', 'dark'];
const captures = process.env.COMPARE_SCREENSHOTS;

async function language(page, locale) {
  if ((await page.locator('html').getAttribute('lang')) === locale) return;
  await page.locator('.language-trigger').click();
  await page
    .locator('.language-options [data-language="' + locale + '"]')
    .click();
  await page.waitForFunction(
    (lang) =>
      document.documentElement.lang === lang &&
      !document.querySelector('.language-trigger').hasAttribute('aria-busy'),
    locale,
  );
}

async function check(page, url, width, theme, locale) {
  const errors = [],
    viewerRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (
      /\.glb(?:$|\?)|model-viewer(?:\.min)?\.js|sketchfab\.com/.test(
        request.url(),
      )
    )
      viewerRequests.push(request.url());
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const region = page.locator('#comparison');
  const add = page.locator('[data-add-vehicle]');
  const models = region.locator('[data-model]');
  const variants = region.locator('[data-variant]');
  const images = region.locator('.compare-picture img');
  const count = region.locator('[data-count]');
  const digit = region.locator('.compare-digit');
  const track = digit.locator('.compare-digit-track');
  const type = page.locator('[name=vehicleType]');
  const state = () =>
    region.evaluate((node) =>
      [...node.querySelectorAll('[data-slot]')].map((cell) => [
        cell.querySelector('[data-model]').value,
        cell.querySelector('[data-variant]').value,
        cell.querySelector('img').getAttribute('src'),
      ]),
    );
  const group = (name) =>
    region.locator('tbody[data-group="' + name + '"] [data-group-toggle]');

  async function geometry(size) {
    await page.waitForFunction(
      (expected) =>
        document.querySelector('[data-count]')?.textContent ===
        String(expected),
      size,
    );
    assert.equal(
      await digit.evaluate((element) =>
        element.style.getPropertyValue('--digit-offset'),
      ),
      String(size - 2),
    );
    assert.equal(await models.count(), size);
    assert.equal(await region.locator('[data-swap]:visible').count(), size - 1);
    assert.equal(
      await region.locator('[data-remove]:visible').count(),
      size > 2 ? size : 0,
    );
    const measured = await region.evaluate((element) => {
      const strip = (selector) =>
        [...element.querySelectorAll(selector)].map((cell) => {
          const { left, width } = cell.getBoundingClientRect();
          return [
            Math.round(left),
            Math.round(width),
            getComputedStyle(cell).borderRightWidth,
          ];
        });
      const toolbar = [
        ...document.querySelectorAll('.compare-toolbar :is(select, button)'),
      ].map((control) => {
        const { top, width, height } = control.getBoundingClientRect();
        const style = getComputedStyle(control);
        return [
          Math.round(top),
          Math.round(width),
          height,
          style.borderRadius,
          style.fontSize,
        ];
      });
      return [
        strip('.compare-sticky th'),
        strip('[data-field=segment] > *'),
        toolbar,
        element.scrollWidth,
        element.clientWidth,
        document.documentElement.scrollWidth,
      ];
    });
    const [head, data, toolbar, scrollWidth, clientWidth, documentWidth] =
      measured;
    assert.deepEqual(
      head,
      data,
      'The vehicle headers and continuous grid must align',
    );
    assert.equal(head[0][2], '1px');
    assert.ok(
      head.slice(1).every((cell) => Math.abs(cell[1] - head[1][1]) <= 1),
    );
    assert.ok(
      head[1][1] >= (width <= 600 ? 160 : 176) - 1,
      'Vehicle columns must retain their readable minimum width',
    );
    assert.deepEqual(
      toolbar[0],
      toolbar[1],
      'Toolbar controls must have identical geometry',
    );
    assert.ok(
      (width >= 768 && size < 4) || width === 1440 || scrollWidth > clientWidth,
    );
    assert.equal(
      documentWidth,
      width,
      'Only the comparison region may overflow',
    );
    assert.equal(await add.isDisabled(), size === 4);
    assert.equal((await add.textContent()).trim(), languages[locale][size - 2]);
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    await images.evaluateAll((nodes) =>
      Promise.all(nodes.map((image) => image.decode())),
    );
    const pictures = await region
      .locator('.compare-vehicle')
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const image = cell.querySelector('img');
          const box = image.getBoundingClientRect();
          const frame = cell
            .querySelector('.compare-picture')
            .getBoundingClientRect();
          const model = cell
            .querySelector('[data-model]')
            .getBoundingClientRect();
          const variant = cell
            .querySelector('[data-variant]')
            .getBoundingClientRect();
          return {
            contained:
              box.top >= frame.top &&
              box.bottom <= frame.bottom &&
              box.left >= frame.left &&
              box.right <= frame.right &&
              box.bottom < model.top,
            fit: getComputedStyle(image).objectFit,
            width: box.width,
            height: box.height,
            modelTop: model.top,
            variantTop: variant.top,
          };
        }),
      );
    assert.ok(
      pictures.every(
        (picture) =>
          picture.contained &&
          picture.fit === 'contain' &&
          picture.width <= 250 &&
          picture.height <= 140 &&
          picture.modelTop === pictures[0].modelTop &&
          picture.variantTop === pictures[0].variantTop,
      ),
      JSON.stringify(pictures),
    );
  }

  async function capture(name) {
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.compare-picture img')].every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    );
    if (!captures) return;
    await region.evaluate((element) => element.scrollTo(0, 0));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: join(captures, name),
      animations: 'disabled',
    });
  }

  await add.waitFor();
  await language(page, locale);
  await geometry(2);
  if (captures && width === 1440 && theme === 'light' && locale === 'vi')
    await capture('comparison-2.png');
  await add.click();
  await geometry(3);
  if (captures && width === 1440 && theme === 'light' && locale === 'vi')
    await capture('comparison-3.png');
  await add.click();
  await geometry(4);

  await models.nth(0).selectOption('vf6');
  await models.nth(1).selectOption('vf7');
  await models.nth(2).selectOption('vf8');
  await models.nth(3).selectOption('vf9');
  await variants.nth(1).selectOption('plus');
  await group('Động cơ và vận hành').click();
  await group('Quãng đường').click();
  assert.equal(
    await region.locator('[data-field=power_peak] td').nth(1).textContent(),
    '150',
  );
  const ranges = await region
    .locator('[data-field=range_nedc] td')
    .allTextContents();
  assert.match(ranges[1], /500,5 km \(NEDC\)/u);
  assert.ok(ranges[3].includes('—'));
  assert.match(
    await region.locator('[data-field=range_wltp] td').nth(3).textContent(),
    /626 km \(WLTP\)/u,
  );
  assert.equal(
    await region.locator('[data-field=range_wltp] .is-best').count(),
    0,
  );
  assert.equal(
    await region.locator('[data-field=power_peak] .is-best').count(),
    1,
  );
  const beforeVariant = await state();
  await variants.nth(0).selectOption('plus');
  const afterVariant = await state();
  assert.notEqual(beforeVariant[0][2], afterVariant[0][2]);
  assert.deepEqual(beforeVariant.slice(1), afterVariant.slice(1));
  assert.equal(
    await region.locator('[data-field=power_peak] td').nth(0).textContent(),
    '150',
  );

  for (let index = 0; index < 3; index++) {
    const before = await state();
    const expected = before.slice();
    [expected[index], expected[index + 1]] = [
      expected[index + 1],
      expected[index],
    ];
    await region.locator('[data-swap="' + index + '"]').click();
    assert.deepEqual(await state(), expected);
    await region.locator('[data-swap="' + index + '"]').click();
    assert.deepEqual(await state(), before);
  }

  await models.nth(1).selectOption('vf6');
  await variants.nth(1).selectOption('plus');
  assert.equal(await region.locator('tbody:visible').count(), 0);
  assert.equal(await models.count(), 4);
  await variants.nth(1).selectOption('eco');
  assert.equal(
    await group('Động cơ và vận hành').getAttribute('aria-expanded'),
    'true',
  );
  await models.nth(1).selectOption('vf7');
  await variants.nth(1).selectOption('plus');
  for (const captureTheme of ['light', 'dark']) {
    if (captures && width === 1440 && theme === captureTheme && locale === 'vi')
      await capture(
        captureTheme === 'light' ? 'comparison-4.png' : 'comparison-4-dark.png',
      );
  }
  if (captures && width === 390 && theme === 'dark' && locale === 'de')
    await capture('comparison-mobile.png');

  await region.evaluate((element) => {
    element.scrollTo({ top: 360, left: 60, behavior: 'instant' });
    const row = element.querySelector('.compare-sticky');
    window.scrollTo({
      top: window.scrollY + row.getBoundingClientRect().top + 40,
      behavior: 'instant',
    });
  });
  const pinnedHeader = page.locator('.compare-pinned.is-visible table');
  await pinnedHeader.waitFor();
  const pinned = await region.evaluate((element) => {
    const top = document
      .querySelector('#site-header')
      .getBoundingClientRect().bottom;
    const headers = element.previousElementSibling.querySelectorAll('th');
    const sourceHeaders = element.querySelectorAll('.compare-sticky th');
    return [
      Math.abs(headers[1].getBoundingClientRect().top - top),
      element.scrollLeft,
      element.scrollTop,
      Math.abs(
        headers[0].getBoundingClientRect().left -
          element.getBoundingClientRect().left,
      ),
      Math.abs(
        headers[1].getBoundingClientRect().left -
          sourceHeaders[1].getBoundingClientRect().left,
      ),
      window.scrollY,
    ];
  });
  assert.ok(
    pinned[0] <= 2,
    'Trim headers should stay visible when scrolled vertically',
  );
  if (width === 390) assert.ok(pinned[1] > 0 && pinned[3] <= 2);
  assert.equal(pinned[2], 0, 'Only the page scrolls vertically');
  assert.ok(pinned[4] <= 2 && pinned[5] > 0);
  if (captures && width === 390 && theme === 'dark' && locale === 'de') {
    await page.screenshot({
      path: join(captures, 'comparison-mobile-pinned.png'),
    });
  }
  const prior = await state();
  const nextLocale = locale === 'fr' ? 'de' : 'fr';
  await language(page, nextLocale);
  assert.deepEqual(await state(), prior);
  assert.equal(
    await group('Động cơ và vận hành').getAttribute('aria-expanded'),
    'true',
  );
  const [left, top] = await region.evaluate((element) => [
    element.scrollLeft,
    element.scrollTop,
  ]);
  assert.ok(Math.abs(left - pinned[1]) <= 1 && Math.abs(top - pinned[2]) <= 1);
  await language(page, locale);

  for (let index = 3; index >= 0; index--) {
    const before = await state();
    await region.locator('[data-remove="' + index + '"]').click();
    assert.deepEqual(
      await state(),
      before.filter((_, slot) => slot !== index),
    );
    await geometry(3);
    await add.click();
    await geometry(4);
  }
  await region.locator('[data-remove="3"]').click();
  await region.locator('[data-remove="2"]').click();
  await geometry(2);
  await type.selectOption('scooter');
  const scooters = ['kinet', 'viper', 'evo-grand', 'vero-x'];
  await models.nth(0).selectOption(scooters[0]);
  await models.nth(1).selectOption(scooters[1]);
  await geometry(2);
  await add.click();
  await models.nth(2).selectOption(scooters[2]);
  await geometry(3);
  await add.click();
  await models.nth(3).selectOption(scooters[3]);
  await geometry(4);
  assert.equal(await models.first().locator('option[value=vf5]').count(), 0);
  assert.equal(await count.textContent(), '4');
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.compare-picture img')].every(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  );
  assert.ok(
    (await images.evaluateAll((nodes) => nodes.map((node) => node.src))).every(
      (src) => src.startsWith(new URL(url).origin),
    ),
  );
  if (captures && width === 768 && theme === 'light' && locale === 'vi')
    await capture('comparison-4-scooters.png');
  if (width === 1440 && theme === 'light' && locale === 'vi') {
    await type.selectOption('car');
    await models.nth(0).selectOption('vf3');
    await models.nth(1).selectOption('vf8-new');
    await models.nth(2).selectOption('vf-mpv7');
    await models.nth(3).selectOption('fadil');
    const range = region.locator('[data-field=range_nedc]');
    assert.equal(await range.locator('.is-best').count(), 1);
    assert.match(await range.locator('.is-best').textContent(), /480 km/);
    assert.equal(
      await range.locator('td').nth(3).textContent(),
      'Không áp dụng',
    );
    await models.nth(3).selectOption('vf8');
    await group('Tiện nghi').click();
    assert.equal(
      await region
        .locator('[data-field=den_suong_mu_truoc] td')
        .nth(3)
        .textContent(),
      'Không',
    );
    await variants.nth(3).selectOption('plus');
    assert.equal(
      await region
        .locator('[data-field=den_suong_mu_truoc] td')
        .nth(3)
        .textContent(),
      'Có',
    );
    assert.equal(
      await track.evaluate(
        (element) => getComputedStyle(element).transitionDuration,
      ),
      '0.44s',
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await region.locator('[data-remove="3"]').click();
    await region.locator('[data-remove="2"]').click();
    await geometry(2);
    await add.evaluate((button) => {
      button.click();
      button.click();
    });
    await geometry(4);
    for (const [index, id] of ['ecvan', 'ebus', 'vf5-green', 'vf8'].entries())
      await models.nth(index).selectOption(id);
    const cells = (id) => region.locator('[data-field="' + id + '"] td');
    assert.equal(await cells('seats').nth(1).textContent(), 'Cần xác nhận');
    assert.equal(await cells('tro_ly_ao').nth(2).textContent(), 'Không');
    assert.equal(
      await cells('range_nedc').nth(3).getAttribute('data-status'),
      'conflicted',
    );
    assert.equal(
      await region.locator('[data-field=range_nedc] .is-best').count(),
      0,
    );
    await type.selectOption('scooter');
    for (const [index, id] of ['drgnfly', 'sadie', 'rasad', 'kinet'].entries())
      await models.nth(index).selectOption(id);
    assert.match(await cells('wheelbase').first().textContent(), /1\.143/);
    assert.match(await cells('tires').nth(1).textContent(), /90\/90-14/);
    assert.match(await cells('tires').nth(2).textContent(), /110\/80-14/);
    assert.equal(
      await cells('charger_power').nth(1).getAttribute('data-status'),
      'unverified',
    );
    assert.equal(
      await track.evaluate(
        (element) => getComputedStyle(element).transitionDuration,
      ),
      '0s',
    );
  }
  assert.deepEqual(viewerRequests, []);
  assert.deepEqual(errors, []);
}

(async () => {
  if (captures) mkdirSync(captures, { recursive: true });
  const server = await start('/vinf21');
  const browser = await chromium.launch();
  const url = server.base + '/vinf21/pages/compare.html';
  const jobs = widths.flatMap((width) =>
    themes.flatMap((theme) =>
      Object.keys(languages).map((locale) => [width, theme, locale]),
    ),
  );
  const failures = [];
  try {
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let job; (job = jobs.shift());) {
          const [width, theme, locale] = job;
          const page = await browser.newPage({
            viewport: { width, height: 900 },
            colorScheme: theme,
          });
          try {
            await check(page, url, width, theme, locale);
            console.log('PASS', width, theme, locale, 'cars and scooters, 2–4');
          } catch (error) {
            failures.push([job, error.stack]);
          } finally {
            await page.close();
          }
        }
      }),
    );
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
