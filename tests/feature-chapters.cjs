// Deterministic verification for Apple-style Feature Chapters, closer-look widgets, and Highlights player.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.CHAPTERS_QA_OUT || path.join(process.cwd(), 'test-results/chapters-qa');
fs.mkdirSync(OUT, { recursive: true });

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

    // 1. Homepage hero & 5-column index row check
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, 'home-hero-1440.png') });
    const indexCols = await page.locator('.refined-index-links a').count();
    assert.equal(indexCols, 5, 'Expected 5 project index links');
    const firstTop = await page.locator('.refined-index-links a').first().evaluate((el) => el.getBoundingClientRect().top);
    const lastTop = await page.locator('.refined-index-links a').last().evaluate((el) => el.getBoundingClientRect().top);
    assert.ok(Math.abs(firstTop - lastTop) < 4, 'All 5 index links must align on one desktop row');
    console.log('PASS Homepage hero + 5-project single-row index bar');

    // 2. Signature interactive chapter checks across all 5 case studies
    const cases = [
      { slug: 'clarity-ai', tabName: /Chapter C/i, check: async (sec) => {
        await sec.getByRole('button', { name: '[S2]' }).click();
        await expect(sec.locator('.fc-passage-box')).toContainText('double-check whether the claim matched');
      }},
      { slug: 'transitflow', tabName: /Chapter B/i, check: async (sec) => {
        await sec.getByRole('button', { name: 'Expand details' }).click();
        await expect(sec.locator('.fc-passage-box')).toContainText('Same-stop wait');
        await sec.getByRole('button', { name: 'Replay route' }).click();
      }},
      { slug: 'muse', tabName: /Chapter B/i, check: async (sec) => {
        await sec.getByRole('button', { name: /\+ Save to board/ }).click();
        await expect(sec.getByRole('button', { name: /Saved to Quiet structures/ })).toBeVisible();
      }},
      { slug: 'exposure', tabName: /Chapter C/i, check: async (sec) => {
        await sec.getByRole('button', { name: 'Rate 5 stars' }).click();
        await expect(sec.getByRole('button', { name: 'Rate 5 stars' })).toHaveAttribute('aria-pressed', 'true');
        await sec.getByRole('button', { name: /Picked/ }).click();
        await expect(sec.getByText('0 selects')).toBeVisible();
      }},
      { slug: 'roll', tabName: /Chapter D/i, check: async (sec) => {
        await sec.getByRole('button', { name: 'Trigger Reveal' }).click();
        await expect(sec.getByText('Unlocked locally')).toBeVisible();
      }},
    ];

    for (const c of cases) {
      await page.goto(`${BASE}/projects/${c.slug}`, { waitUntil: 'networkidle' });
      const sec = page.locator('#feature-chapters');
      await sec.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await sec.getByRole('tab', { name: c.tabName }).click();
      await page.waitForTimeout(250);
      await c.check(sec);
      await axeCheck(page, '#feature-chapters', `/projects/${c.slug} feature chapters`);
      await sec.screenshot({ path: path.join(OUT, `chapter-${c.slug}-1440.png`) });

      // Highlights modal open, advance, restart, Escape close
      await sec.getByRole('button', { name: /Explore the highlights/ }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: /Next/ }).click();
      await dialog.getByRole('button', { name: 'Restart' }).click();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
    console.log('PASS All 5 Feature Chapters, signature interactions, Highlights player, and Axe');

    // Reduced motion check
    const rctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const rp = await rctx.newPage();
    await rp.goto(`${BASE}/projects/roll`, { waitUntil: 'networkidle' });
    const overflow = await rp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `Reduced-motion 390px overflow on /projects/roll: ${overflow}`);
    await rp.locator('#feature-chapters').scrollIntoViewIfNeeded();
    await rp.locator('#feature-chapters').screenshot({ path: path.join(OUT, 'chapter-roll-390.png') });
    await rctx.close();

    const videoPath = await page.video().path();
    await ctx.close();
    console.log('PASS Reduced-motion 390px check. Video:', videoPath);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
