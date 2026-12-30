// Deterministic verification for Guided Demo Launchers (/lab/*) and Behind the Interface (/projects/*).
// Run against a running production build: NODE_PATH=./node_modules node tests/guided-demos-decisions.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.GUIDED_QA_OUT || path.join(process.cwd(), 'test-results/guided-qa');
fs.mkdirSync(OUT, { recursive: true });

const SLUGS = ['clarity-ai', 'transitflow', 'muse', 'exposure', 'roll'];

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

    // 1. All 5 guided app launchers
    for (const slug of SLUGS) {
      await page.goto(`${BASE}/lab/${slug}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => window.localStorage.removeItem(`portfolio-guide-state-${location.pathname.split('/').pop()}-v1`));
      await page.reload({ waitUntil: 'networkidle' });

      const launcher = page.locator('.dl-launcher');
      await expect(launcher).toBeVisible();
      await axeCheck(page, '.dl-wrap', `/lab/${slug} launcher`);
      await page.screenshot({ path: path.join(OUT, `launcher-${slug}-1440.png`) });

      // Explore a Sample opens guided walkthrough
      await launcher.getByRole('button', { name: 'Explore a Sample' }).click();
      await expect(page.locator('.dl-steps-panel')).toBeVisible();
      await page.getByRole('button', { name: /Next tip/ }).click();
      await axeCheck(page, '.dl-wrap', `/lab/${slug} walkthrough`);

      // Hide guide collapses and persists across reload
      await page.getByRole('button', { name: 'Hide guide' }).click();
      await expect(page.getByRole('button', { name: 'Explore Guide' })).toBeVisible();
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.getByRole('button', { name: 'Explore Guide' })).toBeVisible();

      // Reopen guide cleanly
      await page.getByRole('button', { name: 'Explore Guide' }).click();
      await expect(page.locator('.dl-steps-panel')).toBeVisible();
    }
    console.log('PASS All 5 guided app launchers, walkthrough persistence, and Axe');

    // 2. All 5 Behind the Interface case-study sections
    for (const slug of SLUGS) {
      await page.goto(`${BASE}/projects/${slug}`, { waitUntil: 'networkidle' });
      const section = page.locator('#behind-the-interface');
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(950);
      await expect(section).toBeVisible();
      await axeCheck(page, '#behind-the-interface', `/projects/${slug} design decisions`);
      await section.screenshot({ path: path.join(OUT, `decisions-${slug}-1440.png`) });

      // Toggle Before/Current only when verified before screenshot exists
      const toggle = section.getByRole('group', { name: 'Compare interface version' });
      if (slug === 'roll') {
        await expect(toggle).toHaveCount(0);
      } else {
        await expect(toggle).toBeVisible();
        await toggle.getByRole('button', { name: 'Before' }).click();
        await page.waitForTimeout(150);
        await toggle.getByRole('button', { name: 'Current' }).click();
      }

      // Keyboard arrow tab navigation
      const firstTab = section.getByRole('tab').first();
      await firstTab.focus();
      await page.keyboard.press('ArrowRight');
      await expect(section.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');

      // Annotation interaction
      const noteBtns = section.locator('.dd-note-btn');
      if ((await noteBtns.count()) > 1) {
        await noteBtns.nth(1).click();
        await expect(noteBtns.nth(1)).toHaveAttribute('aria-pressed', 'true');
      }

      // Verify demo link points to valid route
      const demoHref = await section.locator('.dd-demo-link').getAttribute('href');
      assert.ok(demoHref && (demoHref.startsWith('/lab/') || demoHref.startsWith('/mobile/')), `Unexpected demo link: ${demoHref}`);
    }
    console.log('PASS All 5 Behind the Interface sections, Before/Current toggles, keyboard tabs, and Axe');

    const videoPath = await page.video().path();
    await ctx.close();

    // 3. Responsive checks across 320, 390, 768, 1024, 1440, 1920
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      const rctx = await browser.newContext({ viewport: { width, height: 900 } });
      const rp = await rctx.newPage();
      for (const route of ['/projects/roll', '/projects/clarity-ai', '/lab/roll', '/lab/clarity-ai']) {
        await rp.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
        const overflow = await rp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 1, `Overflow on ${route} at ${width}px: ${overflow}`);
      }
      if (width === 390) {
        await rp.goto(`${BASE}/projects/roll`, { waitUntil: 'networkidle' });
        await rp.locator('#behind-the-interface').scrollIntoViewIfNeeded();
        await rp.locator('#behind-the-interface').screenshot({ path: path.join(OUT, 'decisions-roll-390.png') });
        await rp.goto(`${BASE}/lab/clarity-ai`, { waitUntil: 'networkidle' });
        await rp.screenshot({ path: path.join(OUT, 'launcher-clarity-ai-390.png') });
      }
      await rctx.close();
    }
    console.log('PASS Responsive checks (320, 390, 768, 1024, 1440, 1920). Video:', videoPath);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
