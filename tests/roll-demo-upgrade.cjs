// End-to-end QA for upgraded /lab/roll demo on desktop (1440) and phone (390)
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.ROLL_DEMO_OUT || '/Users/devocor/.gemini/antigravity/brain/83838954-117c-4ff2-a4b1-720a9a807c15/roll-demo-upgrade';
fs.mkdirSync(OUT, { recursive: true });

async function axeCheck(page, scope, label) {
  const res = await new AxeBuilder({ page }).include(scope).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/lab/roll`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // 1. Sample album + plain simulation statement + guided path + Reset demo
    await expect(page.locator('.roll-welcome')).toContainText(/simulated/i);
    await expect(page.locator('.roll-welcome')).toContainText(/stay in this browser/i);
    await expect(page.getByRole('button', { name: 'Reset demo' })).toBeVisible();
    await expect(page.locator('.roll-guide-bar')).toBeVisible();
    await page.screenshot({ path: path.join(OUT, 'desktop-home.png') });

    // 2. Open Blacksburg Autumn -> check distinct colored name pills on photos
    await page.getByRole('button', { name: 'Explore Demo Album' }).click();
    await page.waitForTimeout(300);
    const pills = await page.locator('.roll-owner-pill').allTextContents();
    assert.ok(pills.includes('Daven') && pills.includes('Maya') && pills.includes('Jordan') && pills.includes('Sam'), `Expected all 4 friend names, got ${pills}`);
    await page.locator('.roll-photo-grid').scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(OUT, 'desktop-album-friends.png') });

    // 3. Test unsupported file import error message
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await expect(page.locator('.roll-import-errors')).toContainText(/unsupported/i);

    // 4. Switch friends via guided path button
    await page.locator('.roll-guide-steps button', { hasText: 'Switch friends' }).click();
    await expect(page.locator('.roll-guide-steps button', { hasText: 'Switch friends' })).toHaveClass(/is-done/);

    // 5. Jump to locked Reveal album -> check undeveloped frames, countdown, Reveal now
    await page.locator('.roll-guide-steps button', { hasText: 'Reveal' }).click();
    await page.waitForTimeout(300);
    await expect(page.locator('.roll-reveal-panel')).toContainText(/Countdown/);
    await expect(page.locator('.roll-reveal-slot.is-undeveloped')).toHaveCount(3);
    await page.locator('.roll-reveal-panel').scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(OUT, 'desktop-locked-reveal.png') });

    // Trigger sequential developing Reveal & capture developing banner + Skip button
    await page.getByRole('button', { name: 'Reveal now' }).click();
    await page.waitForTimeout(200);
    await expect(page.locator('.roll-develop-banner')).toContainText(/Developing frame/);
    await page.screenshot({ path: path.join(OUT, 'desktop-developing.png') });
    await page.getByRole('button', { name: 'Skip' }).click();
    await expect(page.locator('.roll-develop-banner')).toHaveCount(0);

    // 6. Open recap composer -> confirm Phone Story (9:16) default + export real PNG
    await page.getByRole('button', { name: 'Create recap' }).click();
    await page.waitForTimeout(250);
    await expect(page.getByRole('button', { name: 'Phone Story (9:16)' })).toHaveClass(/is-active/);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export Recap PNG' }).click(),
    ]);
    assert.match(download.suggestedFilename(), /-story\.png$/);
    await download.saveAs(path.join(OUT, 'story-recap-export.png'));
    await page.screenshot({ path: path.join(OUT, 'desktop-recap.png') });

    // Axe WCAG 2.1 AA
    await axeCheck(page, '.roll-shell', '/lab/roll recap');
    await page.getByRole('button', { name: 'Reset demo' }).click();
    await page.waitForTimeout(250);
    await axeCheck(page, '.roll-shell', '/lab/roll home');
    await ctx.close();

    // 7. Phone 390px check + screenshot
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mp = await mCtx.newPage();
    await mp.goto(`${BASE}/lab/roll`, { waitUntil: 'networkidle' });
    await mp.waitForTimeout(400);
    const ov = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(ov <= 1, `Horizontal overflow at 390px: ${ov}`);
    await mp.screenshot({ path: path.join(OUT, 'mobile-home.png') });
    await mp.locator('.roll-guide-steps button', { hasText: 'Reveal' }).click();
    await mp.waitForTimeout(300);
    await mp.locator('.roll-reveal-panel').scrollIntoViewIfNeeded();
    await mp.waitForTimeout(150);
    await mp.screenshot({ path: path.join(OUT, 'mobile-locked-reveal.png') });
    await mCtx.close();

    // 8. Reduced motion instant Reveal
    const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const rp = await rmCtx.newPage();
    await rp.goto(`${BASE}/lab/roll`, { waitUntil: 'networkidle' });
    await rp.locator('.roll-guide-steps button', { hasText: 'Reveal' }).click();
    await rp.getByRole('button', { name: 'Reveal now' }).click();
    await expect(rp.locator('.roll-develop-banner')).toHaveCount(0);
    await rmCtx.close();

    console.log('PASS /lab/roll upgrade QA complete! (All 8 features, Axe 0, 390px overflow 0, story PNG, reduced motion OK)');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
