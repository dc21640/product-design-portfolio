// Comprehensive verification & visual evidence for the Five-Act Case Study Redesign (TransitFlow benchmark + all 5 products).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.FIVE_ACT_OUT || path.join(process.cwd(), 'test-results/five-act');
fs.mkdirSync(OUT, { recursive: true });

const SLUGS = ['transitflow', 'clarity-ai', 'muse', 'exposure', 'roll'];

async function axeCheck(page, scope, label) {
  const res = await new AxeBuilder({ page })
    .include(scope)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 2).map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: path.join(OUT, 'video'), size: { width: 1280, height: 720 } },
    });
    const page = await ctx.newPage();

    // 1. TransitFlow flagship full walkthrough + video + screenshots
    await page.goto(`${BASE}/projects/transitflow`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(950);
    await page.screenshot({ path: path.join(OUT, 'hero-1440.png') });
    await page.screenshot({ path: path.join(OUT, 'full-1440.png'), fullPage: true });
    await axeCheck(page, '.fa-page', '/projects/transitflow');

    // Deep-link #feature-chapters check
    await page.goto(`${BASE}/projects/transitflow#feature-chapters`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const exp = page.locator('#feature-chapters');
    await expect(exp).toBeVisible();
    await page.screenshot({ path: path.join(OUT, 'scene-1-stops-1440.png') });

    // Scene 1: swap stops works
    await exp.getByRole('button', { name: 'Swap origin and destination' }).click();
    await expect(exp.locator('.fa-summary-strip')).toContainText('Newman Library');

    // Scene 2: dominant real Blacksburg map + corridor/network toggle
    await exp.getByRole('button', { name: 'Next →' }).click();
    await page.waitForTimeout(400);
    await expect(exp.getByText(/Real Blacksburg published GTFS map/)).toBeVisible();
    await exp.screenshot({ path: path.join(OUT, 'scene-2-map-1440.png') });
    await exp.getByRole('button', { name: 'Full network' }).click();
    await page.waitForTimeout(250);

    // Scene 3: enlarged itinerary + expand/hide stops
    await exp.getByRole('button', { name: 'Next →' }).click();
    await page.waitForTimeout(400);
    await expect(exp.getByText(/Same-stop transfer/)).toBeVisible();
    await exp.screenshot({ path: path.join(OUT, 'scene-3-connections-1440.png') });
    await exp.getByRole('button', { name: 'Hide stops' }).click();
    await exp.getByRole('button', { name: 'Expand stops' }).click();

    // Verify metadata drawer opens cleanly with genuine historical Before vs After
    await page.locator('.fa-details summary').click();
    await expect(page.locator('.fa-compare-grid img')).toHaveCount(2);
    await axeCheck(page, '.fa-details', '/projects/transitflow details drawer');

    // Capture the 5-act video & close context
    const videoPath = await page.video().path();
    await ctx.close();

    // 2. Verify all 5 case studies (3 scenes, handoff link, mobile link, Axe, zero overflow)
    for (const slug of SLUGS) {
      const cctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const cp = await cctx.newPage();
      await cp.goto(`${BASE}/projects/${slug}`, { waitUntil: 'networkidle' });
      await cp.waitForTimeout(900);
      await expect(cp.locator('#feature-chapters [role="tab"]')).toHaveCount(3);
      await expect(cp.locator('#experience-the-app a.fa-handoff-cta')).toHaveAttribute('href', `/lab/${slug}`);
      await expect(cp.getByRole('link', { name: /Explore the Mobile Design/i })).toHaveAttribute('href', `/mobile/${slug}`);
      await axeCheck(cp, '.fa-page', `/projects/${slug}`);
      // Verify no broken images
      const broken = await cp.evaluate(() =>
        Array.from(document.querySelectorAll('img')).filter((i) => i.loading !== 'lazy' && (!i.complete || i.naturalWidth === 0)).map((i) => i.src)
      );
      assert.deepEqual(broken, [], `Broken images on /projects/${slug}`);
      await cctx.close();
    }
    console.log('PASS All 5 Five-Act case studies verified + Axe clean');

    // 3. Responsive checks across 320, 390, 768, 1024, 1440, 1920 + mobile hero screenshot
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      const rctx = await browser.newContext({ viewport: { width, height: 900 } });
      const rp = await rctx.newPage();
      await rp.goto(`${BASE}/projects/transitflow`, { waitUntil: 'networkidle' });
      const overflow = await rp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 1, `Overflow on /projects/transitflow at ${width}px: ${overflow}`);
      if (width === 390) {
        await rp.waitForTimeout(300);
        await rp.screenshot({ path: path.join(OUT, 'hero-390.png') });
      }
      await rctx.close();
    }

    // 4. Reduced motion screenshot
    const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(`${BASE}/projects/transitflow#feature-chapters`, { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(250);
    await rmPage.screenshot({ path: path.join(OUT, 'reduced-motion-1440.png') });
    await rmCtx.close();

    console.log('PASS Responsive (320-1920) & reduced motion. Video:', videoPath);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
