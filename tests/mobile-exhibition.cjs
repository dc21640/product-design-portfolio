// Deterministic regression & visual audit for the Mobile Product Design Exhibition (/mobile/*).
// Run against a running production build: NODE_PATH=./node_modules node tests/mobile-exhibition.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.EXHIBITION_QA_OUT || path.join(process.cwd(), 'test-results/mobile-exhibition');
const VIDEO_DIR = path.join(OUT, 'video');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

async function axeCheck(page, scope, label) {
  const res = await new AxeBuilder({ page })
    .include(scope)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];

  try {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));

    // 1. Homepage -> Mobile Exhibition Hub
    await page.goto(`${BASE}/`);
    await page.locator('#project-roll').waitFor();
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Mobile' }).click();
    await page.locator('.mc-page').waitFor();
    await expect(page.getByRole('heading', { name: 'Designed for the way we move.' })).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, 'exhibition-hero-1440.png') });
    await page.locator('#exposure').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, 'exhibition-exposure-1440.png') });
    await axeCheck(page, '.mc-page', '/mobile');

    // 2. ROLL interactive prototype + Presentation Mode
    await page.goto(`${BASE}/mobile/roll`);
    await page.locator('.mc-page').waitFor();
    await page.locator('#walkthrough').scrollIntoViewIfNeeded();
    await page.locator('.mc-tap-stage').click();
    await page.waitForTimeout(250);
    await expect(page.locator('#walkthrough')).toContainText('Screen 2 of 8');
    await page.getByRole('button', { name: 'Restart', exact: true }).click();
    await expect(page.locator('#walkthrough')).toContainText('Screen 1 of 8');

    const presBtn = page.getByRole('button', { name: /Launch presentation/ });
    await presBtn.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Slide 1 of 10');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(200);
    await expect(dialog).toContainText('Slide 2 of 10');
    await page.screenshot({ path: path.join(OUT, 'roll-presentation-mode-1440.png') });
    await axeCheck(page, '.mc-pres-overlay', 'ROLL Presentation Mode');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(presBtn).toBeFocused();
    await axeCheck(page, '.mc-page', '/mobile/roll');

    // 3. All 4 dedicated mobile adaptation pages + Desktop/Mobile Compare + Next chain
    const slugs = ['clarity-ai', 'transitflow', 'muse', 'exposure'];
    for (const slug of slugs) {
      await page.goto(`${BASE}/mobile/${slug}`);
      await page.locator('.mc-page').waitFor();
      const badImgs = await page.evaluate(() =>
        [...document.querySelectorAll('img')].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src)
      );
      assert.deepEqual(badImgs, [], `Broken images on /mobile/${slug}`);
      await expect(page.getByRole('link', { name: /Try web app|Open working web app/ }).first()).toHaveAttribute(
        'href',
        `/lab/${slug}`
      );
      await page.locator('#comparison').scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT, `mobile-${slug}-compare-1440.png`) });
      await axeCheck(page, '.mc-page', `/mobile/${slug}`);
    }

    // 4. Case study -> dedicated mobile route link check
    for (const slug of slugs) {
      await page.goto(`${BASE}/projects/${slug}`);
      await expect(page.getByRole('link', { name: /Explore the Mobile Design/i }).first()).toHaveAttribute(
        'href',
        `/mobile/${slug}`
      );
    }

    // 5. About page acknowledges mobile explorations
    await page.goto(`${BASE}/about`);
    await expect(page.locator('#main')).toContainText('high-fidelity mobile concepts');

    // 6. Journey into live web app & back to portfolio
    await page.goto(`${BASE}/mobile/clarity-ai`);
    await page.getByRole('link', { name: /Try web app/ }).first().click();
    await page.locator('#app-workspace').waitFor();
    await expect(page.getByRole('link', { name: /Portfolio/ })).toBeVisible();

    const videoPath = await page.video().path();
    await ctx.close();
    console.log('PASS Exhibition journeys, interactive prototype, Presentation Mode, Compare, Axe. Video:', videoPath);

    // 7. Responsive overflow checks across 320, 390, 768, 1024, 1440
    const ctxR = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageR = await ctxR.newPage();
    pageR.on('pageerror', (e) => errors.push(e.message));
    for (const w of [320, 390, 768, 1024, 1440]) {
      await pageR.setViewportSize({ width: w, height: 844 });
      for (const route of ['/mobile', '/mobile/roll', '/mobile/clarity-ai', '/mobile/transitflow', '/mobile/muse', '/mobile/exposure']) {
        await pageR.goto(`${BASE}${route}`);
        await pageR.locator('.mc-page').waitFor();
        const ov = await pageR.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        assert.equal(ov, false, `Overflow at ${w}px on ${route}`);
        if (w === 390 && route === '/mobile') {
          await pageR.waitForTimeout(200);
          await pageR.screenshot({ path: path.join(OUT, 'exhibition-mobile-390.png') });
        }
      }
    }
    await ctxR.close();
    console.log('PASS Responsive checks across all 6 mobile routes (320, 390, 768, 1024, 1440)');

    assert.deepEqual(errors, [], `Page errors: ${errors.join('; ')}`);
    console.log('ALL MOBILE EXHIBITION TESTS PASSED.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
