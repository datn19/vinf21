const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('./static-server.cjs');

async function testRanking() {
  const { advisorBudget, advisorKinds, advisorWeights, recommendForAdvisor } =
    await import('../js/advisor-recommendation.js');
  const { cosineSimilarity } = await import('../js/vehicle-recommendation.js');
  const run = (options = {}, fixtures) =>
    recommendForAdvisor(
      {
        kind: 'car',
        needs: ['family'],
        dailyKm: 40,
        min: 0,
        max: null,
        ...options,
      },
      fixtures,
    );
  const [first, second] = run({ max: 650e6 });
  assert.ok(first && second);
  assert.deepEqual(run({ max: 50e6 }), []);
  assert.deepEqual(run({ kind: 'bus', needs: ['transit'], max: 50e6 }), []);
  assert.equal(run({ kind: 'bus', needs: ['transit'] })[0].id, 'ebus');
  assert.ok(
    run({ kind: 'commercial', needs: ['taxi'] }).every(
      ({ id }) => !['ec-van', 'ebus'].includes(id),
    ),
  );
  assert.equal(run({ kind: 'commercial', needs: ['cargo'] })[0].id, 'ec-van');
  assert.deepEqual(
    run({ kind: 'commercial', needs: ['cargo', 'passenger'] }),
    [],
  );
  assert.ok(run().every((p) => p.seats >= 4));
  assert.equal(run({ min: 296e6, max: 296e6 })[0].variant.id, 'plus');
  assert.equal(run({ min: first.price, max: first.price }, [first]).length, 1);
  assert.equal(run({ max: 650e6 }, [first, second]).length, 2);
  assert.deepEqual(run({ dailyKm: -1 }), []);
  for (const price of [undefined, null, 0, -1, NaN, Infinity, '250000000']) {
    assert.deepEqual(run({ max: 650e6 }, [{ ...first, price }]), []);
  }
  assert.ok(
    advisorBudget('car', [{ ...first, price: 4.81e9 }]).ceiling >= 4.81e9,
  );
  assert.equal(advisorBudget('bicycle').step, 5e5);
  const weights = advisorWeights(['urban', 'school', 'urban']);
  assert.deepEqual(weights, advisorWeights(['school']));
  assert.ok(
    Math.abs(
      [...advisorWeights(['family', 'safety']).values()].reduce(
        (a, b) => a + b,
        0,
      ) - 1,
    ) < 1e-10,
  );
  const a = new Map([
      [0, 1],
      [1, 1],
    ]),
    b = new Map([[0, 1]]);
  assert.equal(
    cosineSimilarity(
      a,
      b,
      new Map([
        [0, 0.25],
        [1, 0.75],
      ]),
    ),
    0.5,
  );
  assert.equal(cosineSimilarity(a, new Map()), 0);
  const longer = { ...first, id: 'longer', rangeKm: 600 };
  const shorter = { ...first, id: 'shorter', rangeKm: 300 };
  assert.equal(
    run({ dailyKm: 30 }, [longer, shorter])[0].score,
    run({ dailyKm: 30 }, [longer, shorter])[1].score,
  );
  assert.equal(run({ dailyKm: 350 }, [shorter, longer])[0].id, 'longer');
  assert.deepEqual(
    run({}, [longer, shorter]).map((p) => p.id),
    run({}, [shorter, longer]).map((p) => p.id),
  );
  assert.ok(
    run({}, [{ ...first, rangeConflict: true }])[0].confidence <
      run({}, [{ ...first, rangeConflict: false }])[0].confidence,
  );
  assert.ok(
    run({}, [{ ...first, rangeKm: null }])[0].utility <
      run({}, [first])[0].utility,
  );
  for (const [kind, , , , needs] of advisorKinds) {
    if (kind === 'petrol') assert.deepEqual(run({ kind, needs: [] }), []);
    for (const need of needs) {
      const required =
        kind === 'commercial' && ['value', 'longrange'].includes(need)
          ? ['cargo', need]
          : [need];
      const hits = run({ kind, needs: required });
      assert.ok(
        hits.length &&
          hits.every((p) => p.kinds.includes(kind) && Number.isFinite(p.score)),
        kind + ' ' + need,
      );
    }
  }
  console.log('PASS ranking, boundaries, every category and usage need');
}

async function testBrowser(page, base, width, language, theme) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(base + '/pages/catalog.html');
  const advisor = page.locator('#ev-advisor');
  await advisor.locator('> summary').click();
  if (language !== 'vi') {
    await page.locator('.language-trigger').click();
    await page
      .locator('.language-options [data-language="' + language + '"]')
      .click();
    await page.waitForFunction(
      (lang) => document.documentElement.lang === lang,
      language,
    );
  }
  const kind = advisor.locator('[data-adv-kind]');
  const max = advisor.locator('[data-adv-max]');
  const min = advisor.locator('[data-adv-min]');
  assert.deepEqual(
    await min.evaluate((input) => {
      const style = getComputedStyle(input);
      return [style.backgroundColor, style.height];
    }),
    ['rgba(0, 0, 0, 0)', '36px'],
  );
  const distance = advisor.locator('[data-adv-km]');
  const menu = advisor.locator('.ev-advisor-needs > summary');
  const run = advisor.locator('[data-adv-run]');
  const results = advisor.locator('.ev-advisor-card');
  assert.equal(await distance.inputValue(), '40');
  await menu.press('Enter');
  assert.equal(
    await advisor.locator('.ev-advisor-needs').getAttribute('open'),
    '',
  );
  await advisor.locator('[data-adv-needs] input[value=safety]').check();
  assert.match(
    await advisor.locator('[data-adv-need-summary]').textContent(),
    /\+1/,
  );
  await page.keyboard.press('Escape');
  assert.equal(
    await advisor.locator('.ev-advisor-needs').getAttribute('open'),
    null,
  );
  await menu.click();
  await distance.click();
  assert.equal(
    await advisor.locator('.ev-advisor-needs').getAttribute('open'),
    null,
  );
  await distance.fill('-1');
  await run.click();
  assert.equal(await distance.getAttribute('aria-invalid'), 'true');
  await distance.fill('31.5');
  await max.press('Home');
  for (let key = 0; key < 5; key++) await max.press('ArrowRight');
  assert.equal(await max.inputValue(), '50000000');
  await run.click();
  assert.equal(await results.count(), 0);
  await max.press('End');
  await kind.selectOption('scooter');
  assert.equal(await max.getAttribute('step'), '500000');
  assert.match(await max.inputValue(), /^100500000$/);
  if (width === 390) {
    await min.scrollIntoViewIfNeeded();
    const box = await min.boundingBox();
    const client = await page.context().newCDPSession(page);
    const point = { x: box.x + 10, y: box.y + box.height / 2 };
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [point],
    });
    for (const offset of [8, 16, 24, 32]) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ ...point, x: point.x + offset }],
      });
    }
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    assert.ok(
      Number(await min.inputValue()) > 0,
      'touch drag moves minimum thumb',
    );
    await min.press('Home');
  }
  await kind.selectOption('bus');
  await run.click();
  assert.equal(await results.count(), 1);
  assert.equal(await advisor.locator('[data-adv-compare]').isVisible(), false);
  assert.match(
    await results.locator('img').getAttribute('src'),
    /studio\/ebus\/card\.webp$/,
  );
  assert.equal(
    await results
      .locator('img')
      .evaluate((img) => img.decode().then(() => img.naturalWidth)),
    760,
  );
  await kind.selectOption('car');
  await run.click();
  assert.equal(await results.count(), 3);
  assert.equal(await distance.inputValue(), '31.5');
  assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    width,
  );
  const compare = advisor.locator('[data-adv-compare]');
  const link = new URL(await compare.getAttribute('href'), base);
  const variants = link.searchParams.get('variants').split(',');
  await compare.click();
  await page.locator('[data-variant]').last().waitFor();
  assert.deepEqual(
    await page
      .locator('[data-variant]')
      .evaluateAll((nodes) => nodes.map((node) => node.value)),
    variants,
  );
  if (language === 'vi' && width === 1440) {
    const busImage = 'img[src$="studio/ebus/card.webp"]';
    await page.goto(base + '/pages/catalog.html?q=EBus');
    await page.locator('main ' + busImage).waitFor();
    await page.locator('.quick-search-trigger').click();
    await page.locator('#quick-search-dialog .qs-input').fill('EBus');
    await page.locator('#quick-search-dialog ' + busImage).waitFor();
    await page.goto(base + '/pages/compare.html?models=ebus,vf3');
    await page.locator('#comparison ' + busImage).waitFor();
  }
  assert.deepEqual(errors, []);
}

(async () => {
  await testRanking();
  const server = await start('/vinf21');
  const browser = await chromium.launch();
  try {
    const jobs = [1440, 768, 390].flatMap((width) =>
      ['vi', 'en', 'fr', 'de'].flatMap((language) =>
        ['light', 'dark'].map((theme) => [width, language, theme]),
      ),
    );
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let job; (job = jobs.shift());) {
          const [width, language, theme] = job;
          const page = await browser.newPage({
            viewport: { width, height: 900 },
            colorScheme: theme,
            hasTouch: width === 390,
          });
          try {
            await testBrowser(page, server.base + '/vinf21', ...job);
            console.log('PASS browser', ...job);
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
