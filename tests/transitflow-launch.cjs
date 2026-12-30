// Verification + screenshot + 30-45s scroll recordings for /projects/transitflow Launch Page
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.LAUNCH_OUT || path.join(process.cwd(), 'test-results/transitflow-launch');
const RECORD_VIDEO = process.env.RECORD_VIDEO === '1';
fs.mkdirSync(OUT, { recursive: true });

async function smoothScrollTo(page, targetY, durationMs, stepMs = 45) {
  const startY = await page.evaluate(() => window.scrollY);
  const steps = Math.max(2, Math.round(durationMs / stepMs));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const y = Math.round(startY + (targetY - startY) * eased);
    await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: 'instant' }), y);
    await page.waitForTimeout(stepMs);
  }
}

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
  try {
    // ── 1. Desktop 1440×900: screenshots + reverse-scrub + interactive + Axe
    const dCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      ...(RECORD_VIDEO
        ? { recordVideo: { dir: path.join(OUT, 'video-desktop'), size: { width: 1440, height: 900 } } }
        : {}),
    });
    const page = await dCtx.newPage();
    await page.goto(`${BASE}/projects/transitflow`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);

    // Measure hero height & device coverage
    const heroBox = await page.locator('.tfl-hero-device').boundingBox();
    console.log('Hero device bounds @1440 top:', heroBox);
    await page.screenshot({ path: path.join(OUT, '1440-01-hero-top.png') });

    // Compute key scroll offsets
    const offsets = await page.evaluate(() => {
      const top = (sel) => {
        const el = document.querySelector(sel);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      };
      const height = (sel) => {
        const el = document.querySelector(sel);
        return el ? el.getBoundingClientRect().height : 0;
      };
      return {
        heroTop: top('.tfl-hero-track'),
        heroH: height('.tfl-hero-track'),
        highlights: top('#highlights'),
        statement: top('.tfl-statement'),
        statementH: height('.tfl-statement'),
        filmTop: top('#feature-chapters'),
        filmH: height('#feature-chapters'),
        closer: top('#closer-look'),
        bento: top('.tfl-bento'),
        handoff: top('#experience-the-app'),
        notes: top('#design-notes'),
        scrollMax: document.documentElement.scrollHeight - window.innerHeight,
      };
    });
    console.log('Section offsets @1440:', offsets);

    const heroEnd = Math.round(offsets.heroTop + offsets.heroH - 900 + 118);
    const filmStart = Math.round(offsets.filmTop - 118);
    const filmRange = Math.max(100, offsets.filmH - (900 - 118));
    const filmAt = (p) => Math.round(filmStart + filmRange * p);

    if (RECORD_VIDEO) {
      // Controlled ~36 second cinematic desktop recording including reverse scrub!
      await page.waitForTimeout(1600);
      await smoothScrollTo(page, heroEnd, 3200);
      await page.waitForTimeout(800);
      await smoothScrollTo(page, offsets.highlights - 118, 2600);
      await page.waitForTimeout(2200);
      await smoothScrollTo(page, offsets.statement - 60, 2200);
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, filmAt(0.05), 1800);
      await page.waitForTimeout(700);
      await smoothScrollTo(page, filmAt(0.28), 2600);
      await smoothScrollTo(page, filmAt(0.55), 2600);
      await smoothScrollTo(page, filmAt(0.76), 2800);
      await smoothScrollTo(page, filmAt(0.98), 2600);
      await page.waitForTimeout(1200);
      // Reverse scrub proof!
      await smoothScrollTo(page, filmAt(0.42), 2600);
      await page.waitForTimeout(700);
      await smoothScrollTo(page, filmAt(0.98), 2200);
      await smoothScrollTo(page, offsets.closer - 118, 2200);
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, offsets.bento - 118, 1800);
      await page.waitForTimeout(700);
      await smoothScrollTo(page, offsets.handoff - 118, 1800);
      await page.waitForTimeout(900);
      await smoothScrollTo(page, offsets.notes - 118, 1800);
      await page.waitForTimeout(1200);
    }

    // Exact static state captures
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), heroEnd);
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, '1440-02-hero-settled.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.highlights - 118);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, '1440-03-highlights.png') });

    // Slide to Transfers & verify controls (keep full slide in viewport!)
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.highlights - 118);
    await page.waitForTimeout(250);
    await page.getByRole('button', { name: 'Pause highlights autoplay' }).click();
    await page.getByRole('button', { name: 'Show Transfers highlight' }).click();
    await page.waitForTimeout(750);
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.highlights - 118);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, '1440-03b-highlights-transfers.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.statement + 60);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, '1440-04-statement.png') });

    // Pinned film 4 beats + exact reverse scrub assertion
    const getDash = () => page.evaluate(() => {
      const p = document.querySelector('.tfl-film-route-svg path:nth-of-type(3)');
      return p ? parseFloat(getComputedStyle(p).strokeDashoffset || '0') : NaN;
    });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), filmAt(0.08));
    await page.waitForTimeout(600);
    const dStart = await getDash();
    await page.screenshot({ path: path.join(OUT, '1440-05a-film-stops.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), filmAt(0.42));
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, '1440-05b-film-map.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), filmAt(0.57));
    await page.waitForTimeout(600);
    const dMid = await getDash();
    await page.screenshot({ path: path.join(OUT, '1440-05c-film-route.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), filmAt(0.98));
    await page.waitForTimeout(600);
    const dEnd = await getDash();
    await page.screenshot({ path: path.join(OUT, '1440-05d-film-itinerary.png') });

    // Scroll BACK to start and verify strokeDashoffset un-drew completely
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), filmAt(0.08));
    await page.waitForTimeout(700);
    const dReversed = await getDash();
    console.log('Reverse scrub strokeDashoffset:', { dStart, dMid, dEnd, dReversed });
    assert.ok(dStart > dMid && dMid > dEnd, `Expected route stroke to draw on scroll forward (${dStart} -> ${dMid} -> ${dEnd})`);
    assert.ok(Math.abs(dReversed - dStart) < 40, `Expected reverse scrub to reset route stroke (${dReversed} vs ${dStart})`);

    // Closer look
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.closer - 118);
    await page.waitForTimeout(500);
    await page.getByRole('tab', { name: /ET departure/i }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, '1440-06-closer-look.png') });

    // Bento, Handoff, Notes
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.bento - 118);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, '1440-07-bento.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.handoff - 118);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, '1440-08-handoff.png') });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), offsets.notes - 118);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, '1440-09-notes.png') });

    // Verify broken images
    const broken = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img')).filter((img) => {
        if (img.loading === 'lazy') return false;
        return !img.complete || img.naturalWidth === 0;
      }).map((i) => i.src)
    );
    assert.deepEqual(broken, [], 'Broken eager images detected');

    // Verify handoff link
    await expect(page.locator('.tfl-handoff-cta')).toHaveAttribute('href', '/lab/transitflow');
    await expect(page.locator('.tfl-bar-cta')).toHaveAttribute('href', '/lab/transitflow');

    // Run Axe accessibility audit
    await axeCheck(page, '.tfl-page', '/projects/transitflow launch page');

    let desktopVideo = null;
    if (RECORD_VIDEO) desktopVideo = await page.video().path();
    await dCtx.close();

    // ── 2. Mobile 390×844 recording + screenshots
    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      ...(RECORD_VIDEO
        ? { recordVideo: { dir: path.join(OUT, 'video-mobile'), size: { width: 390, height: 844 } } }
        : {}),
    });
    const mp = await mCtx.newPage();
    await mp.goto(`${BASE}/projects/transitflow`, { waitUntil: 'networkidle' });
    await mp.waitForTimeout(600);
    await mp.screenshot({ path: path.join(OUT, '390-01-hero.png') });

    const mOverflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(mOverflow <= 1, `Horizontal overflow at 390px: ${mOverflow}`);

    if (RECORD_VIDEO) {
      const mMax = await mp.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      await mp.waitForTimeout(1400);
      for (let frac = 0.14; frac <= 1; frac += 0.14) {
        await smoothScrollTo(mp, Math.round(mMax * Math.min(1, frac)), 3600, 60);
        await mp.waitForTimeout(900);
      }
      await mp.waitForTimeout(1200);
    }

    const mHighlights = await mp.evaluate(() => document.querySelector('#highlights')?.getBoundingClientRect().top + window.scrollY - 108);
    await mp.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), mHighlights);
    await mp.waitForTimeout(400);
    await mp.screenshot({ path: path.join(OUT, '390-02-highlights.png') });

    const mFlow = await mp.evaluate(() => document.querySelector('.tfl-mobile-film')?.getBoundingClientRect().top + window.scrollY - 108);
    await mp.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), mFlow);
    await mp.waitForTimeout(400);
    await mp.screenshot({ path: path.join(OUT, '390-03-stacked-flow.png') });

    let mobileVideo = null;
    if (RECORD_VIDEO) mobileVideo = await mp.video().path();
    await mCtx.close();

    // ── 3. Responsive checks + captures at 768 and 1920
    for (const vp of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1920, height: 1080 }]) {
      const rCtx = await browser.newContext({ viewport: vp });
      const rp = await rCtx.newPage();
      await rp.goto(`${BASE}/projects/transitflow`, { waitUntil: 'networkidle' });
      await rp.waitForTimeout(500);
      const ov = await rp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(ov <= 1, `Horizontal overflow at ${vp.width}px: ${ov}`);
      if (vp.width === 768 || vp.width === 1920) {
        await rp.screenshot({ path: path.join(OUT, `${vp.width}-01-hero.png`) });
      }
      await rCtx.close();
    }

    // ── 4. Reduced motion check
    const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(`${BASE}/projects/transitflow`, { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(300);
    const rmState = await rmPage.evaluate(() => ({
      mobileFilmVisible: getComputedStyle(document.querySelector('.tfl-mobile-film')).display !== 'none',
      filmTrackHidden: getComputedStyle(document.querySelector('.tfl-film-track')).display === 'none',
      wordOpacity: getComputedStyle(document.querySelector('.tfl-word')).opacity,
    }));
    console.log('Reduced motion state:', rmState);
    assert.equal(rmState.mobileFilmVisible, true);
    assert.equal(rmState.filmTrackHidden, true);
    assert.equal(rmState.wordOpacity, '1');
    await rmPage.screenshot({ path: path.join(OUT, 'reduced-motion-1440.png'), fullPage: false });
    await rmCtx.close();

    console.log('PASS TransitFlow Launch Page QA complete!');
    if (desktopVideo) console.log('Desktop video:', desktopVideo);
    if (mobileVideo) console.log('Mobile video:', mobileVideo);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
