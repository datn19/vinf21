const assert = require('node:assert/strict');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { start } = require('./static-server.cjs');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/TIEN DAT/AppData/Local/Python/pythoncore-3.14-64/Lib/site-packages/playwright/driver/package',
);

async function profileAndHistory(page, base) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('ie104-test-seeded')) return;
    for (const storage of [localStorage, sessionStorage]) {
      storage.setItem('vinfast-accounts', 'legacy fixture');
      storage.setItem('vinfast-session', 'legacy fixture');
    }
    localStorage.setItem('vinfast-favorites', '["vf3"]');
    sessionStorage.setItem('ie104-test-seeded', '1');
  });
  for (const path of [
    'vf3.html',
    'product.html?id=kinet',
    'fadil.html',
    'vf3.html',
  ]) {
    await page.goto(base + '/pages/' + path);
    await page.locator('[data-vehicle-technical] table').first().waitFor();
  }
  await page.goto(base + '/pages/catalog.html');
  await page.locator('[data-recent-list] [data-favorite]').first().waitFor();
  assert.deepEqual(
    await page
      .locator('[data-recent-list] [data-favorite]')
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.favorite)),
    ['vf3', 'fadil', 'kinet'],
  );
  await page.locator('.account-trigger').click();
  const dialog = page.locator('#account-notice');
  await dialog.waitFor();
  const password = require('node:crypto').randomUUID();
  const email = 'student@example.test';
  await dialog.locator('[data-account-mode=register]').click();
  await dialog.locator('[name=name]').fill('Sinh viên');
  await dialog.locator('[name=email]').fill(email);
  await dialog.locator('[name=password]').fill(password);
  await dialog.locator('[name=confirmation]').fill(password + 'x');
  await dialog.locator('.account-submit').click();
  assert.equal(await dialog.locator('[name=confirmation]').evaluate(el => el.validity.customError), true);
  await dialog.locator('[name=confirmation]').fill(password);
  const eye = dialog.locator('[aria-controls="account-password"]');
  const confirmEye = dialog.locator('[aria-controls="account-confirmation"]');
  await eye.press('Space');
  assert.equal(await dialog.locator('[name=password]').getAttribute('type'), 'text');
  assert.equal(await dialog.locator('[name=confirmation]').getAttribute('type'), 'password');
  await confirmEye.click();
  assert.equal(await dialog.locator('[name=confirmation]').getAttribute('type'), 'text');
  await eye.press('Enter');
  assert.equal(await dialog.locator('[name=password]').getAttribute('type'), 'password');
  await page.locator('.account-submit').click();
  await page.locator('#account-menu').waitFor();
  assert.equal(await page.locator('[data-favorite-count]').textContent(), '1');
  await page.keyboard.press('Escape');
  await page.locator('#account-menu').waitFor({ state: 'hidden' });
  assert.equal(
    await page
      .locator('.account-trigger')
      .evaluate((button) => button === document.activeElement),
    true,
  );
  assert.equal(
    await page.evaluate(() =>
      [localStorage, sessionStorage].some((storage) =>
        ['vinfast-accounts', 'vinfast-session'].some((key) =>
          storage.getItem(key),
        ),
      ),
    ),
    false,
  );
  await page.reload();
  await page.locator('.account-trigger').click();
  await page.locator('[data-signout]').click();
  assert.equal(
    await page.evaluate(() => localStorage.getItem('vinfast-demo-profile')),
    null,
  );
  await page.locator('.account-trigger').click();
  await dialog.locator('[name=email]').fill(email);
  await dialog.getByText('Quên mật khẩu?').click();
  await dialog.getByText('Quay lại đăng nhập').click();
  await dialog.getByText('Quên mật khẩu?').click();
  const replacement = require('node:crypto').randomUUID();
  await dialog.locator('[name=password]').fill(replacement);
  await dialog.locator('[name=confirmation]').fill(replacement);
  await dialog.locator('[name=email]').fill('invalid');
  await dialog.locator('.account-submit').click();
  assert.ok(await dialog.locator('[name=email]').evaluate(input => input.validity.typeMismatch));
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const fits = await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth);
    assert.ok(fits);
  }
  await dialog.locator('[name=email]').fill(email);
  await dialog.locator('.account-submit').click();
  await dialog.getByText('Đã đổi mật khẩu mô phỏng.', { exact: false }).waitFor();
  await dialog.locator('[name=password]').fill(password);
  await dialog.locator('.account-submit').click();
  await dialog.getByText('Email hoặc mật khẩu chưa đúng.').waitFor();
  await dialog.locator('[name=password]').fill(replacement);
  await dialog.locator('.account-submit').click();
  await page.locator('#account-menu').waitFor();
  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  assert.ok(!stored.includes(email) && !stored.includes(password));
  await page.locator('[data-signout]').click();
  await page.locator('[data-clear-recent]').click();
  assert.equal(await page.locator('[data-recent-vehicles]').isVisible(), false);
  assert.equal(
    await page
      .locator('#results [data-favorite="vf3"]')
      .getAttribute('aria-pressed'),
    'true',
  );
}

async function installment(page, base) {
  await page.goto(base + '/pages/installment.html');
  await page.locator('[name=months]').fill('12');
  await page.locator('[name=annualRate]').fill('0');
  const submit = page.locator('[data-cost-form] [type=submit]');
  const canvas = page.locator('[data-loan-chart] canvas');
  await submit.click();
  const interestFree = await canvas.evaluate((node) => node.toDataURL());
  assert.equal(await page.locator('[data-schedule] tbody tr').count(), 12);
  assert.equal(
    (
      await page.locator('[data-schedule] tfoot td').nth(1).textContent()
    ).replace(/\D/g, ''),
    '0',
  );
  await page.locator('[name=annualRate]').fill('7');
  assert.equal(await canvas.count(), 0);
  await submit.click();
  assert.notEqual(
    await canvas.evaluate((node) => node.toDataURL()),
    interestFree,
  );
  await page.locator('[data-loan-chart]').screenshot({
    path: join(
      tmpdir(),
      'vinf-ie104-loan-' + page.viewportSize().width + '.png',
    ),
  });
  await page.locator('[data-cost-form] [type=reset]').click();
  await canvas.waitFor({ state: 'detached' });
}

async function simulations(page, base) {
  await page.goto(base + '/pages/buy-car.html?model=vf6');
  await page.locator('[name=simulation]').check();
  await page.locator('[data-shop-form] [type=submit]').click();
  await page.locator('[data-shop-summary]').waitFor();
  await page.locator('[data-cost-path="pages/on-road-cost.html"]').click();
  assert.equal(await page.locator('[data-price-model]').inputValue(), 'vf6');
  await page.locator('[data-cost-form] [type=submit]').click();
  assert.match(
    await page.locator('[data-cost-result]').textContent(),
    /Tổng dự toán/,
  );
  await page.goto(base + '/pages/test-drive.html?model=vf3');
  await page.locator('#test-drive [type=submit]').click();
  assert.equal(
    await page.locator('#test-drive [aria-invalid=true]').count(),
    3,
  );
  await page.locator('#city').selectOption({ label: 'Hà Nội' });
  const date = page.locator('#date');
  await date.fill(await date.getAttribute('min'));
  await page.locator('#consent').check();
  await page.locator('#test-drive [type=submit]').click();
  await page.locator('dialog[open]').waitFor();
  assert.equal(await page.evaluate(() => localStorage.length), 0);
}

async function catalogAndCompare(page, base) {
  await page.goto(base + '/pages/catalog.html?group=personal&sort=price-desc');
  await page.locator('#results .product-price-row p').first().waitFor();
  const priceList = () =>
    page
      .locator('#results .product-price-row p')
      .allTextContents()
      .then((values) =>
        values
          .filter((value) => value.includes('Giá snapshot'))
          .map((value) => Number(value.replace(/\D/g, ''))),
      );
  let prices = await priceList();
  assert.ok(
    prices.length > 1 &&
      prices.every((value, i) => i === 0 || prices[i - 1] >= value),
  );
  await page.locator('#catalog-sort').click();
  await page.locator('[data-sort-option="price-asc"]').click();
  prices = await priceList();
  assert.ok(prices.every((value, i) => i === 0 || prices[i - 1] <= value));
  await page.reload();
  await page.locator('[data-sort-option="price-asc"][aria-selected="true"]').waitFor({ state: 'attached' });
  await page.locator('#search').fill('vf 3');
  assert.equal(await page.locator('#results article').count(), 1);
  await page.locator('#search').fill('xe khong ton tai');
  assert.equal(await page.locator('#results article').count(), 0);
  await page.locator('.catalog-active button[type=reset]').click();
  await page.waitForFunction(
    () => !new URL(location.href).searchParams.has('sort'),
  );
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );

  await page.goto(base + '/pages/compare.html');
  await page.locator('#left').selectOption('vf7');
  await page.locator('#right').selectOption('vf7');
  assert.equal(await page.locator('#comparison tbody:visible').count(), 0);
  await page.locator('#right-variant').selectOption('plus');
  assert.match(
    await page.locator('#comparison thead').textContent(),
    /Plus FWD/,
  );
  await page.locator('#right-variant').selectOption('awd');
  assert.match(
    await page.locator('#comparison thead').textContent(),
    /Plus AWD/,
  );
  await page.locator('#right').selectOption('vf9');
  const text = await page.locator('#comparison table').textContent();
  for (const value of ['NEDC', 'WLTP', 'Chưa có dữ liệu'])
    assert.ok(text.includes(value));
  assert.equal(await page.locator('#right option[value=viper]').count(), 0);
  await page.locator('main [name=vehicleType]').selectOption('scooter');
  await page.locator('#right').selectOption('viper');
  assert.match(await page.locator('#comparison thead').textContent(), /Viper/);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}

async function drivingTools(page, base) {
  const field = name => page.locator('main [name="' + name + '"]');
  const results = page.locator('[data-cost-result]');
  await page.goto(base + '/pages/test-drive.html?model=viper');
  assert.equal(await field('vehicleType').inputValue(), 'scooter');
  assert.equal(await page.locator('#model').inputValue(), 'viper');
  await field('vehicleType').selectOption('car');
  await field('search').fill('vf6');
  assert.deepEqual(await page.locator('#model option').allTextContents(), ['Chọn mẫu xe', 'VF 6']);
  assert.equal(await page.locator('#model').inputValue(), '');

  await page.goto(base + '/pages/on-road-cost.html?model=vf6');
  await field('variant').selectOption('1');
  assert.equal(await field('price').inputValue(), '699000000');
  await field('color').selectOption('1');
  await page.locator('[data-preview]').evaluate(img => img.decode());
  await field('paint').fill('1000000');
  await field('province').selectOption('Hà Nội');
  assert.match(await results.innerText(), /714\.000\.000/);
  await results.locator('summary').click();
  await field('province').selectOption('Huế');
  assert.match(await results.innerText(), /700\.140\.000/);
  assert.equal(await results.locator('details').getAttribute('open'), '');
  await field('vehicleType').selectOption('scooter');
  await field('model').selectOption('viper');
  await field('battery').selectOption('rent');
  assert.equal(await field('price').inputValue(), '29000000');
  assert.equal(await field('paint').inputValue(), '0');
  assert.equal(await field('road').isDisabled(), true);
  assert.match(await results.innerText(), /29\.685\.000/);

  await page.goto(base + '/pages/operating-cost.html?model=viper');
  await field('years').selectOption('2');
  await field('monthlyKm').fill('500');
  assert.equal(await field('kmSlider').inputValue(), '500');
  await field('battery').selectOption('rent');
  await field('rentPerMonth').fill('100000');
  await field('swapPerKm').fill('150');
  const chart = page.locator('main canvas');
  assert.match(await results.innerText(), /3\.840\.000/);
  assert.match(await chart.getAttribute('aria-label'), /3\.840\.000/);
  const before = await chart.evaluate(c => c.toDataURL());
  await field('homeShare').focus();
  await page.keyboard.press('End');
  assert.match(await results.innerText(), /3\.480\.000/);
  assert.notEqual(await chart.evaluate(c => c.toDataURL()), before);
  await field('model').selectOption('amio');
  assert.equal(await field('rentPerMonth').isDisabled(), true);
  assert.match(await results.innerText(), /1\.080\.000/);
  await field('kmSlider').focus();
  await page.keyboard.press('Home');
  assert.equal(await field('monthlyKm').inputValue(), '0');
  assert.ok(!(await results.innerText()).includes('NaN'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function locatorResponse(page, base, mode) {
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.abort(),
  );
  if (mode !== 'normal') {
    await page.route('**/locator-public.json', async (route) => {
      if (mode === 'empty')
        return route.fulfill({ json: { version: 1, locations: [] } });
      if (mode === 'bad-json') return route.fulfill({ body: '{' });
      if (mode === '404') return route.fulfill({ status: 404, body: '' });
      return route.abort();
    });
  }
  if (mode === 'unavailable')
    await page.route('**/data/locator-locations.js', (route) => route.abort());
  await page.goto(base + '/pages/locations.html');
  if (mode === 'empty')
    await page.getByText('Danh mục hiện chưa có địa điểm.').waitFor();
  else if (mode === 'unavailable')
    await page
      .getByRole('heading', { name: 'Chưa tải được dữ liệu địa điểm' })
      .waitFor();
  else {
    await page.locator('.locator-results article').first().waitFor();
    assert.equal(
      await page.locator('[data-locator-fallback]').count(),
      mode === 'normal' ? 0 : 1,
    );
  }
}

(async () => {
  const server = await start('/vinf21');
  const browser = await chromium.launch();
  const base = server.base + '/vinf21';
  async function run(width, test) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await test(page);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  try {
    await run(1440, (page) => profileAndHistory(page, base));
    console.log('PASS profile and vehicle history');
    for (const width of [1440, 768, 390]) {
      await run(width, async (page) => {
        await installment(page, base);
        await catalogAndCompare(page, base);
        await simulations(page, base);
        await drivingTools(page, base);
        await page.goto(base + '/index.html');
        await page.locator('#vinfastIntro').waitFor({ state: 'attached' });
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      });
      console.log(
        'PASS installment, catalog, comparison and home smoke',
        width,
      );
    }
    for (const mode of [
      'normal',
      'empty',
      '404',
      'bad-json',
      'offline',
      'unavailable',
    ]) {
      await run(390, (page) => locatorResponse(page, base, mode));
      console.log('PASS locator data', mode);
    }
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
