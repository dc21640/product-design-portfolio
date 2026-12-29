// Deterministic end-to-end regression suite for TransitFlow (/lab/transitflow).
// Run against a running production build: NODE_PATH=./node_modules node tests/transitflow-workflow.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.TRANSIT_QA_OUT || path.join(process.cwd(), 'test-results/transit-qa');
const VIDEO_DIR = path.join(OUT, 'video');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

async function axeCheck(page, label) {
  const res = await new AxeBuilder({ page })
    .include('.tf-app')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

async function waitTiles(page) {
  await expect
    .poll(() => page.locator('.leaflet-tile').evaluateAll((imgs) => imgs.every((i) => i.complete)), {
      timeout: 12000,
    })
    .toBe(true);
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];

  try {
    // ── JOURNEYS A, B, C, D (Deterministic sample fixture) ──
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: [],
      recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${BASE}/lab/transitflow?sample=1&from=A&to=D&date=2026-11-12&time=08:55`);
    await page.locator('#app-workspace').waitFor();
    await expect(page.locator('.tf-sample')).toBeVisible();
    await expect(page.getByLabel('From', { exact: true })).toHaveValue('Sample origin');
    await expect(page.getByLabel('To', { exact: true })).toHaveValue('Sample north stop');
    await waitTiles(page);
    await axeCheck(page, 'Plan view');

    // Journey B — One-transfer journey
    await page.getByRole('button', { name: 'Find Routes', exact: true }).click();
    await expect(page.locator('.tf-trip-option').first()).toBeVisible();
    await expect(page.locator('.tf-directions')).toContainText('Sample north stop');
    await expect(page.locator('.tf-directions')).toContainText('09:42');
    await expect(page.locator('.tf-transfer-note')).toContainText('7 min wait');
    await page.locator('.tf-leg-stops summary').first().click();
    await expect(page.locator('.tf-leg-stops li').first()).toContainText('Sample midpoint');
    await waitTiles(page);
    await page.screenshot({ path: path.join(OUT, 'after-transfer.png') });
    await axeCheck(page, 'Transfer results');

    // Save trip & verify reload persistence
    await page.getByRole('button', { name: 'Save trip', exact: true }).click();
    await expect(page.getByRole('status').last()).toContainText('Trip saved locally');
    await page.getByRole('tab', { name: 'Saved (1)', exact: true }).click();
    await expect(page.locator('.tf-saved-card')).toContainText('Sample origin → Sample north stop');
    await page.screenshot({ path: path.join(OUT, 'after-saved.png') });
    await axeCheck(page, 'Saved trips');

    await page.reload();
    await page.getByRole('tab', { name: 'Saved (1)', exact: true }).click();
    await expect(page.locator('.tf-saved-card')).toContainText('Sample origin → Sample north stop');
    await page.getByRole('button', { name: 'Re-check trip', exact: true }).click();
    await expect(page.locator('.tf-directions')).toContainText('09:42');

    // Journey A — Direct trip + Arrive By mode
    await page.getByLabel('To', { exact: true }).fill('campus');
    await page.getByRole('option', { name: 'Sample campus stop Stop ID C', exact: true }).click();
    await page.getByRole('button', { name: 'Arrive by', exact: true }).click();
    await page.locator('#tf-time').fill('09:30');
    await page.getByRole('button', { name: 'Find Routes', exact: true }).click();
    await expect(page.locator('.tf-trip-option').first()).toContainText('09:25');
    await page.screenshot({ path: path.join(OUT, 'after-direct-arrive.png') });

    // Journey C — Out-of-coverage date
    await page.locator('#tf-date').fill('2027-03-15');
    await page.getByRole('button', { name: 'Find Routes', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'No routes found', exact: true })).toBeVisible();
    await expect(page.locator('.tf-results')).toContainText('covers');

    // Journey D — Network exploration & stop details with scheduled departures
    await page.locator('#tf-date').fill('2026-11-12');
    await page.locator('#tf-time').fill('08:50');
    await page.locator('.tf-network summary').click();
    await page.getByLabel('Find a stop', { exact: true }).fill('Sample origin');
    await page.locator('.tf-suggestions button').first().click();
    await expect(page.locator('.tf-stop-focus')).toContainText('Stop ID A');
    await expect(page.locator('.tf-departures')).toContainText('09:00');
    await page.screenshot({ path: path.join(OUT, 'after-stop-details.png') });
    await axeCheck(page, 'Stop details');

    // Live-network check inside browser UI (real Blacksburg Transit GTFS!)
    await page.goto(`${BASE}/lab/transitflow`);
    await page.locator('#app-workspace').waitFor();
    await expect(page.locator('.tf-head small')).toContainText('Published schedules · not live', { timeout: 20000 });
    await page.locator('.tf-network summary').click();
    await expect(page.locator('.tf-coverage')).toContainText('Published coverage:');
    await waitTiles(page);
    await page.screenshot({ path: path.join(OUT, 'after-live-desktop.png') });

    const videoPath = await page.video().path();
    await ctx.close();
    console.log('PASS Journeys A–D + Live BT Feed. Video:', videoPath);

    // ── JOURNEY E — Outage handling (503 does not silently swap synthetic data) ──
    const ctxE = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageE = await ctxE.newPage();
    pageE.on('pageerror', (e) => errors.push(e.message));
    await pageE.route('**/api/transit/network', (r) =>
      r.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Published schedule temporarily unavailable.' }),
      })
    );
    await pageE.goto(`${BASE}/lab/transitflow`);
    await expect(pageE.getByText('Published schedule temporarily unavailable.')).toBeVisible();
    await expect(pageE.locator('.tf-sample')).toHaveCount(0);
    await pageE.getByRole('button', { name: 'Explore sample scenario', exact: true }).click();
    await expect(pageE.locator('.tf-sample')).toContainText('not valid for travel');
    await ctxE.close();
    console.log('PASS Journey E (Feed outage shows honest error, no silent fake fallback)');

    // ── JOURNEY F — Responsive overflow checks (320, 390, 768, 1024, 1440) + mobile captures ──
    const ctxF = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageF = await ctxF.newPage();
    pageF.on('pageerror', (e) => errors.push(e.message));
    for (const width of [320, 390, 768, 1024, 1440]) {
      await pageF.setViewportSize({ width, height: 844 });
      await pageF.goto(`${BASE}/lab/transitflow?sample=1&from=A&to=D&date=2026-11-12&time=08:55`);
      await expect(pageF.locator('.tf-sample')).toBeVisible();
      const overflow = await pageF.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(overflow, false, `Horizontal overflow at ${width}px on Plan`);
      if (width === 390) {
        await waitTiles(pageF);
        await pageF.screenshot({ path: path.join(OUT, 'after-mobile-plan-390.png') });
      }
      await pageF.getByRole('button', { name: 'Find Routes', exact: true }).click();
      await expect(pageF.locator('.tf-trip-option').first()).toBeVisible();
      const rOverflow = await pageF.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(rOverflow, false, `Horizontal overflow at ${width}px on Results`);
      if (width === 390) {
        await pageF.screenshot({ path: path.join(OUT, 'after-mobile-results-390.png') });
      }
    }
    await ctxF.close();
    console.log('PASS Journey F (Responsive checks at 320, 390, 768, 1024, 1440)');

    assert.deepEqual(errors, [], `Page errors: ${errors.join('; ')}`);
    console.log('ALL TRANSITFLOW WORKFLOW TESTS PASSED.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
