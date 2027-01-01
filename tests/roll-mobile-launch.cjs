// QA + screenshots + desktop/mobile scroll recordings for /mobile/roll Apple-style launch page
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.ROLL_OUT || '/Users/devocor/.gemini/antigravity/brain/83838954-117c-4ff2-a4b1-720a9a807c15/roll-mobile-launch';
const RECORD_VIDEO = process.env.RECORD_VIDEO === '1';
fs.mkdirSync(OUT, { recursive: true });

async function smoothScrollTo(page, targetY, durationMs, stepMs = 45) {
  const startY = await page.evaluate(() => window.scrollY);
  const steps = Math.max(2, Math.round(durationMs / stepMs));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: 'instant' }), Math.round(startY + (targetY - startY) * eased));
    await page.waitForTimeout(stepMs);
  }
}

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
    const dCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      ...(RECORD_VIDEO ? { recordVideo: { dir: path.join(OUT, 'video-desktop'), size: { width: 1440, height: 900 } } } : {}),
    });
    const page = await dCtx.newPage();
    await page.goto(`${BASE}/mobile/roll`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);

    const offsets = await page.evaluate(() => {
      const top = (s) => (document.querySelector(s)?.getBoundingClientRect().top ?? 0) + window.scrollY;
      const h = (s) => document.querySelector(s)?.getBoundingClientRect().height ?? 0;
      return {
        heroEnd: top('.ml-hero-track') + h('.ml-hero-track') - 900 + 118,
        seqStart: top('#sequence') - 118,
        seqRange: Math.max(100, h('#sequence') - (900 - 118)),
        closer: top('#closer-look') - 118,
        gallery: top('#all-screens') - 118,
        why: top('#why-mobile') - 118,
      };
    });
    const seqAt = (p) => Math.round(offsets.seqStart + offsets.seqRange * p);

    if (RECORD_VIDEO) {
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, Math.round(offsets.heroEnd), 2600);
      await page.waitForTimeout(600);
      await smoothScrollTo(page, seqAt(0.05), 1400);
      await page.waitForTimeout(700);
      await smoothScrollTo(page, seqAt(0.32), 2600);
      await page.waitForTimeout(500);
      await smoothScrollTo(page, seqAt(0.55), 2400);
      await smoothScrollTo(page, seqAt(0.74), 2400);
      await smoothScrollTo(page, seqAt(0.96), 2400);
      await page.waitForTimeout(800);
      // Reverse scrub check
      await smoothScrollTo(page, seqAt(0.32), 2200);
      await smoothScrollTo(page, seqAt(0.96), 1800);
      await smoothScrollTo(page, Math.round(offsets.closer), 1800);
      await page.waitForTimeout(700);
      await smoothScrollTo(page, Math.round(offsets.gallery), 1800);
      await page.waitForTimeout(700);
      await smoothScrollTo(page, Math.round(offsets.why), 1800);
      await page.waitForTimeout(1000);
    }

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), 0);
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, '1440-01-hero-top.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.heroEnd));
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, '1440-02-hero-settled.png') });

    // Sequence 4 beats + reverse scrub proof
    const getInviteOpacity = () =>
      page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.ml-seq-phone .ml-layer')).opacity || '0'));

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), seqAt(0.05));
    await page.waitForTimeout(500);
    const opStart = await getInviteOpacity();
    await page.screenshot({ path: path.join(OUT, '1440-03a-qr.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), seqAt(0.33));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, '1440-03b-flying-photos.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), seqAt(0.71));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, '1440-03c-reveal.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), seqAt(0.97));
    await page.waitForTimeout(500);
    const opEnd = await getInviteOpacity();
    await page.screenshot({ path: path.join(OUT, '1440-03d-recap.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), seqAt(0.05));
    await page.waitForTimeout(500);
    const opRev = await getInviteOpacity();
    console.log('Reverse scrub invite opacity:', { opStart, opEnd, opRev });
    assert.ok(opStart > 0.9 && opEnd < 0.05 && opRev > 0.9, 'Reverse scrub failed');

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.closer));
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, '1440-04-closer.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.gallery));
    await page.waitForTimeout(450);
    assert.equal(await page.locator('.ml-rail-item').count(), 12);
    await page.screenshot({ path: path.join(OUT, '1440-05-gallery.png') });

    // Tappable prototype works
    await page.locator('.ml-tap-phone').click();
    await expect(page.locator('.ml-proto-box')).toContainText('02 · Home');

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.why));
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT, '1440-06-closing.png') });

    await expect(page.locator('.ml-btn-primary')).toHaveAttribute('href', '/lab/roll');
    await axeCheck(page, '.ml-page', '/mobile/roll');

    const dVideo = RECORD_VIDEO ? await page.video().path() : null;
    await dCtx.close();

    // Mobile 390px + recording
    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      ...(RECORD_VIDEO ? { recordVideo: { dir: path.join(OUT, 'video-mobile'), size: { width: 390, height: 844 } } } : {}),
    });
    const mp = await mCtx.newPage();
    await mp.goto(`${BASE}/mobile/roll`, { waitUntil: 'networkidle' });
    await mp.waitForTimeout(500);
    const mOv = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(mOv <= 1, `Overflow at 390px: ${mOv}`);
    await mp.screenshot({ path: path.join(OUT, '390-01-hero.png') });
    if (RECORD_VIDEO) {
      const mMax = await mp.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      for (const f of [0.18, 0.42, 0.68, 1]) {
        await smoothScrollTo(mp, Math.round(mMax * f), 2600, 60);
        await mp.waitForTimeout(600);
      }
    }
    const mVideo = RECORD_VIDEO ? await mp.video().path() : null;
    await mCtx.close();

    // Responsive + reduced motion
    for (const vp of [{ width: 768, height: 1024 }, { width: 1920, height: 1080 }]) {
      const rc = await browser.newContext({ viewport: vp });
      const rp = await rc.newPage();
      await rp.goto(`${BASE}/mobile/roll`, { waitUntil: 'networkidle' });
      const ov = await rp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(ov <= 1, `Overflow at ${vp.width}px: ${ov}`);
      if (vp.width === 768) await rp.screenshot({ path: path.join(OUT, '768-01-hero.png') });
      await rc.close();
    }

    const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(`${BASE}/mobile/roll`, { waitUntil: 'networkidle' });
    const rmState = await rmPage.evaluate(() => ({
      mobileSeqVisible: getComputedStyle(document.querySelector('.ml-mobile-seq')).display !== 'none',
      seqTrackHidden: getComputedStyle(document.querySelector('.ml-seq-track')).display === 'none',
    }));
    assert.deepEqual(rmState, { mobileSeqVisible: true, seqTrackHidden: true });
    await rmCtx.close();

    console.log('PASS /mobile/roll QA complete! (Axe 0, reverse scrub OK, 12 screens, reduced motion OK)');
    if (dVideo) console.log('Desktop video:', dVideo);
    if (mVideo) console.log('Mobile video:', mVideo);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
