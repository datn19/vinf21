const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('./static-server.cjs');

const expected = {
  'vf5-green': {
    name: 'VF 5 Green',
    price: 460e6,
    count: 5,
    variant: 'green',
    type: 'car',
    colors: ['ce18', 'ce17', 'ce11', 'ce2q', 'ce1p'],
    compare: ['vf5', 'vf6', 'vf7'],
  },
  rasad: {
    name: 'Rasad',
    price: 65.9e6,
    count: 4,
    variant: 'dual-battery',
    type: 'scooter',
    colors: ['den-bong', 'xanh-cam-thach', 'trang-sua', 'nau-titanium'],
    compare: ['sadie', 'kinet', 'viper'],
  },
  sadie: {
    name: 'Sadie',
    price: 51.9e6,
    count: 6,
    variant: 'dual-battery',
    type: 'scooter',
    colors: ['nau-titanium', 'den-bong', 'do-tuoi', 'trang-sua', 'xanh-cam-thach', 'xam-xi-mang'],
    compare: ['rasad', 'kyo', 'viper'],
  },
};

async function checkData() {
  const { products } = await import('../data/products.js');
  const { lineupAdditions } = await import('../data/lineup-additions.js');
  const { getSpecificationFields, vehicleSpecifications } =
    await import('../data/vehicle-specifications.js');
  const { recommendForAdvisor } =
    await import('../js/advisor-recommendation.js');
  const { autocompleteKeywords } =
    await import('../js/vehicle-recommendation.js');
  assert.equal(products.length, new Set(products.map(({ id }) => id)).size);
  for (const [id, item] of Object.entries(expected)) {
    const product = products.find((record) => record.id === id);
    const model = vehicleSpecifications.find((record) => record.id === id);
    const fields = new Map(
      getSpecificationFields(model).map((field) => [
        field.id,
        String(field.value),
      ]),
    );
    const settings = {
      min: item.price,
      max: item.price,
      dailyKm: 50,
      kind: item.type === 'car' ? 'commercial' : 'scooter',
      needs: item.type === 'car' ? ['taxi'] : ['performance'],
    };
    assert.equal(recommendForAdvisor(settings)[0]?.id, id);
    assert.ok(
      !recommendForAdvisor({ ...settings, min: 0, max: item.price - 1 }).some(
        (p) => p.id === id,
      ),
    );
    assert.equal(product.detailPath, id);
    assert.equal(model.variants[0].id, item.variant);
    assert.equal(model.variants[0].price, item.price);
    assert.equal(lineupAdditions[id].colors.length, item.count);
    assert.equal(autocompleteKeywords(item.name)[0], item.name);
    if (item.type === 'car') {
      assert.equal(fields.get('range_nedc'), '320 km (NEDC)');
      assert.equal(fields.get('surround_camera'), 'Không trang bị');
      assert.ok(!recommendForAdvisor({ ...settings, needs: ['cargo'] }).length);
    } else {
      assert.match(
        fields.get('range_manufacturer_with_optional_battery'),
        /160 km.*30 km\/h/,
      );
      assert.equal(fields.get('motor_water_resistance'), 'IP67');
      assert.equal(fields.get('battery_water_resistance'), 'IP68');
      assert.ok(!fields.has('phone_projection'));
    }
    console.log(
      'PASS verified data, price cap and recommendation',
      id,
      fields.size,
      'fields',
    );
  }
}

async function checkDetail(page, base, width, theme, locale, withMedia) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.url().startsWith(base) && response.status() >= 400)
      errors.push(response.url() + ' ' + response.status());
  });
  for (const [id, { name, count, colors }] of Object.entries(expected)) {
    await page.goto(base + '/pages/' + id + '.html');
    const viewer = page.locator('[data-vehicle-viewer="' + id + '"]');
    await viewer.waitFor();
    if (
      locale !== 'vi' &&
      (await page.locator('html').getAttribute('lang')) !== locale
    ) {
      await page.locator('.language-trigger').click();
      await page
        .locator('.language-options [data-language="' + locale + '"]')
        .click();
    }
    await page
      .locator('html[lang="' + locale + '"][data-theme="' + theme + '"]')
      .waitFor();
    assert.equal(await viewer.getAttribute('data-viewer-mode'), '2d');
    assert.equal(
      await viewer.locator('[data-viewer-mode-button="3d"]').count(),
      0,
    );
    const swatches = viewer.locator('[data-color-index]');
    assert.equal(await swatches.count(), count);
    const imageSources = new Set();
    for (let i = 0; i < count; i++) {
      await swatches.nth(i).click();
      await viewer
        .locator('.exterior-stage[aria-busy="false"]')
        .waitFor({ state: 'attached' });
      assert.equal(
        await viewer.getAttribute('data-preview-state'),
        withMedia ? 'original' : 'unavailable',
      );
      const image = viewer.locator('.exterior-stage img');
      if (withMedia) {
        assert.ok(
          await image
            .last()
            .evaluate((img) => img.decode().then(() => img.naturalWidth > 0)),
        );
        const src = await image.last().getAttribute('src');
        imageSources.add(src);
        assert.ok(src.endsWith(`/model-preview/${id}/${colors[i]}.webp`), src);
      } else assert.equal(await image.count(), 0);
      assert.match(
        await viewer.locator('a[href*=".webp"]').getAttribute('href'),
        /^https:\/\//,
      );
    }
    assert.equal(imageSources.size, withMedia ? count : 0);
    const hero = page.locator('.vehicle-showroom-banner img');
    assert.equal(await hero.count(), withMedia ? (id === 'vf5-green' ? 1 : 2) : 0);
    for (const image of await hero.all()) {
      assert.ok(await image.evaluate((img) => img.decode().then(() => img.naturalWidth > 0)));
    }
    const gallery = page.locator('main .detail-gallery');
    if (withMedia) {
      assert.ok((await gallery.locator('[data-slide] img').count()) >= 4);
      assert.doesNotMatch(await gallery.textContent(), /\bundefined\b/);
    } else {
      assert.equal(await gallery.count(), 0);
    }
    const technical = page.locator('[data-vehicle-technical="' + id + '"]');
    await technical.locator('[data-spec-field]').first().waitFor();
    assert.ok((await technical.locator('[data-spec-field]').count()) >= 30);
    assert.equal(
      (await page.locator('[data-vehicle-features] [role="tab"]').count()) > 2,
      true,
    );
    await page.locator('[data-vehicle-features] [role="tab"]').last().click();
    await page.waitForFunction(
      () =>
        Array.from(
          document.querySelectorAll('[data-vehicle-features] [role="tab"]'),
        )
          .at(-1)
          ?.getAttribute('aria-selected') === 'true',
    );
    await page.locator('main [data-favorite="' + id + '"]').click();
    assert.equal(
      await page
        .locator('main [data-favorite="' + id + '"]')
        .getAttribute('aria-pressed'),
      'true',
    );
    assert.ok(
      await page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem('vinfast-recent-vehicles')).includes(
            key,
          ),
        id,
      ),
    );
    assert.equal(await page.locator('h1').textContent(), name);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `${id}: ${width}px ${locale} ${theme}`,
    );
    assert.ok(
      (
        await page
          .locator('main a[href*="test-drive.html"]')
          .getAttribute('href')
      ).endsWith('model=' + id),
    );
    if (locale !== 'vi') {
      await page.waitForFunction(() => {
        const vietnamese = /[\u1ea0-\u1ef9\u0103\u0111\u01a1\u01b0]/i;
        const main = document.querySelector('main');
        const text = [main.innerText, document.title];
        document
          .querySelectorAll(
            'meta[name="description"], main [aria-label], main [alt], main [title]',
          )
          .forEach((element) => {
            for (const attribute of ['content', 'aria-label', 'alt', 'title']) {
              text.push(element.getAttribute(attribute) || '');
            }
          });
        return text.every((value) => !vietnamese.test(value));
      });
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    'PASS detail and colour previews',
    width,
    theme,
    locale,
    withMedia ? 'local images' : 'public links',
  );
}

async function checkIntegration(page, base) {
  for (const [id, { name, price, type, variant, compare }] of Object.entries(
    expected,
  )) {
    await page.goto(base + '/index.html');
    await page
      .locator('main [data-model]')
      .filter({ hasText: name })
      .first()
      .waitFor({ state: 'attached' });
    await page
      .locator('#site-header a[href$="/' + id + '.html"]')
      .first()
      .waitFor({ state: 'attached' });
    await page.goto(base + '/pages/catalog.html?q=' + encodeURIComponent(name));
    await page
      .locator('main a[href$="/' + id + '.html"]')
      .first()
      .waitFor();
    await page.locator('.quick-search-trigger').click();
    await page.locator('#quick-search-dialog .qs-input').fill(name);
    await page
      .locator('#quick-search-dialog a[href$="/' + id + '.html"]')
      .first()
      .waitFor();
    for (const size of [2, 3, 4]) {
      await page.goto(
        base +
          '/pages/compare.html?models=' +
          [id, ...compare].slice(0, size).join(','),
      );
      await page.locator('#comparison [data-model]').last().waitFor();
      assert.equal(
        await page.locator('#comparison [data-model]').count(),
        size,
      );
      assert.equal(
        await page.locator('#comparison [data-model]').first().inputValue(),
        id,
      );
      assert.equal(
        await page.locator('#comparison [data-variant]').first().inputValue(),
        variant,
      );
    }
    await page.goto(base + '/pages/test-drive.html?model=' + id);
    await page.locator('#test-drive select[name="vehicleType"]').waitFor();
    assert.equal(
      await page.locator('#test-drive select[name="vehicleType"]').inputValue(),
      type,
    );
    assert.equal(await page.locator('#model').inputValue(), id);
    await page.locator('#city').selectOption({ index: 1 });
    await page
      .locator('#date')
      .fill(await page.locator('#date').getAttribute('min'));
    await page.locator('#consent').check();
    await page.locator('#test-drive button[type="submit"]').click();
    await page.locator('main dialog[open] #summary').waitFor();
    assert.ok(
      (await page.locator('main dialog[open] #summary').textContent()).includes(
        name,
      ),
    );
    for (const tool of type === 'scooter'
      ? ['on-road-cost', 'operating-cost']
      : ['on-road-cost']) {
      await page.goto(base + '/pages/' + tool + '.html?model=' + id);
      await page.locator('main select[name="model"]').waitFor();
      assert.equal(
        await page.locator('main select[name="model"]').inputValue(),
        id,
      );
      if (tool === 'on-road-cost') {
        assert.equal(
          Number(await page.locator('main input[name="price"]').inputValue()),
          price,
        );
      } else {
        await page.locator('main canvas').waitFor();
      }
    }
    console.log('PASS website integrations', id);
  }
}

async function checkExistingMedia(page, base) {
  const models = [
    ['minio-green', 'Minio Green', 12],
    ['herio-green', 'Herio Green', 4],
    ['nerio-green', 'Nerio Green', 4],
    ['limo-green', 'Limo Green', 4],
    ['ec-van', 'EC Van', 4],
    ['ebus', 'EBus', 0],
    ['product.html?id=kinet', 'Kinet', 5],
    ['viper', 'Viper', 4],
    ['vero-x', 'Vero X', 4],
  ];
  for (const [route, name, previews] of models) {
    const errors = [];
    const failed = (response) => {
      if (response.url().startsWith(base) && response.status() >= 400)
        errors.push(response.url());
    };
    page.on('response', failed);
    await page.goto(base + '/pages/catalog.html?q=' + encodeURIComponent(name));
    const card = page
      .locator('main article.product-card')
      .filter({ hasText: name })
      .first();
    const cardSource = await card
      .locator('img')
      .evaluate((img) => img.decode().then(() => img.currentSrc));
    assert.match(cardSource, /\.webp$/);
    await card.locator('a').first().click();
    assert.ok(
      page.url().endsWith(route.includes('?') ? route : route + '.html'),
      name,
    );
    const viewer = page.locator('[data-vehicle-viewer]').first();
    const stage = viewer.locator('.exterior-stage');
    const image = stage.locator('img').last();
    await viewer.locator('.exterior-stage[aria-busy="false"]').waitFor();
    await image.waitFor();
    assert.ok(
      await image.evaluate((img) =>
        img.decode().then(() => img.naturalWidth > 0),
      ),
    );
    const paths = new Set();
    for (const swatch of await viewer.locator('[data-color-index]').all()) {
      await swatch.click();
      await viewer.locator('.exterior-stage[aria-busy="false"]').waitFor();
      if ((await viewer.getAttribute('data-preview-state')) === 'original') {
        paths.add(await image.getAttribute('src'));
      }
    }
    assert.equal(paths.size, previews, name + ' verified colour previews');
    assert.deepEqual(errors, []);
    page.off('response', failed);
    console.log('PASS listing and detail images', name, previews);
  }
}

(async () => {
  await checkData();
  const withMedia = !process.argv.includes('--built');
  const server = await start(withMedia ? '/vinf21' : '');
  const base = server.base + (withMedia ? '/vinf21' : '/dist');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    if (withMedia) {
      await checkIntegration(page, base);
      await checkExistingMedia(page, base);
    }
    await page.close();
    const scenarios = [1440, 768, 390].flatMap((width) =>
      ['light', 'dark'].flatMap((theme) =>
        ['vi', 'en', 'fr', 'de'].map((locale) => [width, theme, locale]),
      ),
    );
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let entry; (entry = scenarios.shift());) {
          const [width, theme, locale] = entry;
          const page = await browser.newPage({
            colorScheme: theme,
            viewport: { width, height: 900 },
            reducedMotion: 'reduce',
          });
          try {
            await checkDetail(page, base, width, theme, locale, withMedia);
          } finally {
            await page.close();
          }
        }
      }),
    );
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
