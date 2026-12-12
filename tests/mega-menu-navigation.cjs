const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { start } = require('./static-server.cjs');

const languages = ['vi', 'en', 'fr', 'de'];
const themes = ['light', 'dark'];
const viewports = [1440, 390];
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jvY8AAAAASUVORK5CYII=',
  'base64',
);

async function openMenu(page, id, mobile) {
  if (mobile) await page.locator('.menu-toggle').tap();
  const trigger = page.locator('.nav-trigger[aria-controls="' + id + '"]');
  if (mobile) await trigger.tap();
  else await trigger.hover();
  const menu = page.locator('#' + id);
  await menu.waitFor();
  return menu;
}

async function checkWhilePageLoads(browser, home) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  try {
    await page.route('**/js/home.js', async (route) => {
      await gate;
      await route.continue();
    });
    await page.goto(home, { waitUntil: 'domcontentloaded' });
    const menu = await openMenu(page, 'menu-1', false);
    assert.equal(
      await page.locator('main').evaluate((el) => el.childElementCount),
      0,
    );
    const firstTab = menu.getByRole('tab').first();
    await firstTab.focus();
    await firstTab.press('ArrowDown');
    assert.equal(
      await menu.getByRole('tab').nth(1).getAttribute('aria-selected'),
      'true',
    );
    await menu.getByRole('link', { name: /Minio Green/ }).click();
    await page.waitForURL('**/pages/minio-green.html');
    await page.locator('main h1').waitFor();
    console.log(
      'PASS keyboard tab and real navigation while the home renderer is pending',
    );
    const versions = new URL('pages/vf9.html#vf9-versions', home).href;
    await page.goto(versions);
    await page.waitForFunction(() => {
      const target = document.getElementById('vf9-versions');
      if (!target || window.scrollY === 0) return false;
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop);
      return Math.abs(target.getBoundingClientRect().top - margin) <= 2;
    });
    console.log(
      'PASS fragment navigation to a section added by the vehicle renderer',
    );
  } finally {
    release();
    await page.close();
  }
}

async function checkConfiguration(browser, site, { width, language, theme }) {
  const mobile = width === 390;
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const siteOrigin = new URL(site).origin;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.addInitScript(
    ({ lang, mode }) => {
      localStorage.setItem('vinfast-language', lang);
      localStorage.setItem('vinfast-theme', mode);
    },
    { lang: language, mode: theme },
  );
  await context.route('**/*', (route) => {
    const request = route.request();
    if (request.resourceType() === 'image')
      return route.fulfill({ body: pixel, contentType: 'image/png' });
    if (request.resourceType() === 'media') return route.abort();
    return route.continue();
  });

  const entry = site + (theme === 'light' ? '/index.html' : '/pages/vf5.html');
  async function loadEntry() {
    await page.goto(entry, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      ({ lang, mode }) =>
        document.querySelector('.nav-trigger') &&
        document.documentElement.lang === lang &&
        document.documentElement.dataset.theme === mode,
      { lang: language, mode: theme },
    );
  }

  try {
    await loadEntry();
    const inventory = await page
      .locator('nav .mega-menu')
      .evaluateAll((menus) =>
        menus.flatMap((menu) => {
          const tabs = [...menu.querySelectorAll('[role="tab"]')];
          const entries = (parent, selector, tabId) =>
            [...(parent?.querySelectorAll(selector) || [])].map(
              (anchor, index) => ({
                menuId: menu.id,
                tabId,
                index,
                selector,
                href: anchor.href,
              }),
            );
          return [
            ...tabs.flatMap((tab) =>
              entries(
                document.getElementById(tab.getAttribute('aria-controls')),
                '.mega-product-card',
                tab.id,
              ),
            ),
            ...entries(menu, '.mega-tools a', null),
          ];
        }),
      );
    const categoryCount = new Set(
      inventory.map((item) => item.tabId).filter(Boolean),
    ).size;
    assert.equal(categoryCount, 11);
    assert.equal(inventory.length, 71);
    for (const [index, item] of inventory.entries()) {
      try {
        if (index) await loadEntry();
        const menu = await openMenu(page, item.menuId, mobile);
        let section = menu;
        if (item.tabId) {
          const tab = menu.locator('#' + item.tabId);
          if (mobile) await tab.tap();
          else await tab.click();
          assert.equal(await tab.getAttribute('aria-selected'), 'true');
          section = menu.locator(
            '#' + (await tab.getAttribute('aria-controls')),
          );
        }
        const link = section.locator(item.selector).nth(item.index);
        assert.equal(await link.evaluate((anchor) => anchor.href), item.href);
        assert.equal(new URL(item.href).origin, siteOrigin);
        const [response] = await Promise.all([
          page.waitForResponse(
            (r) => r.url() === item.href && r.request().isNavigationRequest(),
          ),
          page.waitForEvent('framenavigated', {
            predicate: (frame) =>
              frame === page.mainFrame() && frame.url() === item.href,
          }),
          mobile ? link.tap() : link.click(),
        ]);
        assert.equal(response.status(), 200);
        await page.waitForLoadState('domcontentloaded');
      } catch (error) {
        throw new Error(
          item.menuId +
            ' / ' +
            (item.tabId || 'tools') +
            ' / ' +
            item.href +
            ': ' +
            error.message,
        );
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS',
      width,
      language,
      theme,
      categoryCount,
      'categories,',
      inventory.length,
      'navigations',
    );
  } finally {
    await context.close();
  }
}

(async () => {
  const server = await start('/vinf21');
  const browser = await chromium.launch();
  const site = server.base + '/vinf21';
  const matrix = viewports.flatMap((width) =>
    languages.flatMap((language) =>
      themes.map((theme) => ({ width, language, theme })),
    ),
  );
  try {
    await checkWhilePageLoads(browser, site + '/index.html');
    const failures = [];
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let entry; (entry = matrix.shift());) {
          try {
            await checkConfiguration(browser, site, entry);
          } catch (error) {
            failures.push([entry, error.message]);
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
