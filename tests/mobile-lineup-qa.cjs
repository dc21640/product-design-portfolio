// Comprehensive QA for /mobile lineup + /mobile/clarity-ai, /mobile/transitflow, /mobile/muse, /mobile/exposure
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.LINEUP_OUT || '/Users/devocor/.gemini/antigravity/brain/83838954-117c-4ff2-a4b1-720a9a807c15/mobile-lineup-qa';
fs.mkdirSync(OUT, { recursive: true });

const SLUGS = ['clarity-ai', 'transitflow', 'muse', 'exposure'];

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
    // 1. /mobile lineup
    const hCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const hp = await hCtx.newPage();
    await hp.goto(`${BASE}/mobile`, { waitUntil: 'networkidle' });
    await hp.waitForTimeout(400);
    await hp.screenshot({ path: path.join(OUT, 'lineup-1440-hero.png') });
    assert.equal(await hp.locator('.ml-lineup-reveal').count(), 4);
    assert.equal(await hp.locator('.ml-five-slot').count(), 5);
    assert.equal(await hp.locator('.ml-lineup-explore').count(), 5);
    const fiveTop = await hp.evaluate(() => document.querySelector('.ml-lineup-five').getBoundingClientRect().top + window.scrollY - 80);
    await hp.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(fiveTop));
    await hp.waitForTimeout(350);
    await hp.screenshot({ path: path.join(OUT, 'lineup-1440-five.png') });
    await axeCheck(hp, '.ml-lineup-page', '/mobile');

    for (const width of [390, 768, 1024, 1440, 1920]) {
      await hp.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await hp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await hp.waitForTimeout(150);
      const ov = await hp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(ov <= 1, `Overflow on /mobile at ${width}px: ${ov}`);
      if (width === 390) await hp.screenshot({ path: path.join(OUT, 'lineup-390-hero.png') });
    }
    await hCtx.close();
    console.log('PASS /mobile lineup (ROLL hero, 4 reveals, 5 phones side-by-side, Axe 0, overflow 0)');

    // 2. All 4 rebuilt concept launch pages
    for (const slug of SLUGS) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/mobile/${slug}`, { waitUntil: 'networkidle' });
      await p.waitForTimeout(450);

      const offsets = await p.evaluate(() => {
        const top = (s) => (document.querySelector(s)?.getBoundingClientRect().top ?? 0) + window.scrollY;
        const h = (s) => document.querySelector(s)?.getBoundingClientRect().height ?? 0;
        return {
          seqStart: top('#sequence') - 118,
          seqRange: Math.max(100, h('#sequence') - (900 - 118)),
        };
      });
      const seqAt = (frac) => Math.round(offsets.seqStart + offsets.seqRange * frac);

      await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), seqAt(0.46));
      await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(OUT, `${slug}-1440-seq-mid.png`) });

      await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), seqAt(0.95));
      await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(OUT, `${slug}-1440-seq-end.png`) });

      assert.equal(await p.locator('.ml-rail-item').count(), 6);
      await expect(p.locator('.ml-btn-primary')).toHaveAttribute('href', `/lab/${slug}`);

      // Tappable prototype advances
      const before = await p.locator('.ml-proto-box h3').textContent();
      await p.locator('.ml-tap-phone').click();
      const after = await p.locator('.ml-proto-box h3').textContent();
      assert.notEqual(before, after, `Prototype did not advance on /mobile/${slug}`);

      await axeCheck(p, '.ml-page', `/mobile/${slug}`);

      for (const width of [390, 768, 1024, 1440, 1920]) {
        await p.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await p.waitForTimeout(150);
        const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(ov <= 1, `Overflow on /mobile/${slug} at ${width}px: ${ov}`);
        if (width === 390) await p.screenshot({ path: path.join(OUT, `${slug}-390-hero.png`) });
      }
      await ctx.close();

      // Reduced motion check
      const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
      const rp = await rmCtx.newPage();
      await rp.goto(`${BASE}/mobile/${slug}`, { waitUntil: 'networkidle' });
      const rm = await rp.evaluate(() => ({
        mobileSeqVisible: getComputedStyle(document.querySelector('.ml-mobile-seq')).display !== 'none',
        seqTrackHidden: getComputedStyle(document.querySelector('.ml-seq-track')).display === 'none',
      }));
      assert.deepEqual(rm, { mobileSeqVisible: true, seqTrackHidden: true }, `Reduced motion failed on /mobile/${slug}`);
      await rmCtx.close();

      console.log(`PASS /mobile/${slug} (Axe 0, 6 screens, prototype OK, overflow 0, reduced motion OK)`);
    }

    // 3. Untouched /mobile/roll sanity check
    const rCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const rp = await rCtx.newPage();
    const res = await rp.goto(`${BASE}/mobile/roll`, { waitUntil: 'domcontentloaded' });
    assert.equal(res.status(), 200);
    await rCtx.close();

    console.log('ALL 5 MOBILE LAUNCH PAGES + /mobile/roll VERIFIED!');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
