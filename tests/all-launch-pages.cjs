// Verification + visual captures for all 4 new Apple-style Launch Pages (Clarity AI, Muse, Exposure, ROLL) + TransitFlow sanity check
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.ALL_LAUNCH_OUT || path.join(process.cwd(), 'test-results/all-launches');
fs.mkdirSync(OUT, { recursive: true });

const NEW_SLUGS = ['clarity-ai', 'muse', 'exposure', 'roll'];
const ALL_SLUGS = ['transitflow', ...NEW_SLUGS];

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
    for (const slug of NEW_SLUGS) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/projects/${slug}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);

      await page.screenshot({ path: path.join(OUT, `${slug}-1440-hero.png`) });

      const offsets = await page.evaluate(() => {
        const top = (s) => (document.querySelector(s)?.getBoundingClientRect().top ?? 0) + window.scrollY;
        const h = (s) => document.querySelector(s)?.getBoundingClientRect().height ?? 0;
        return {
          heroEnd: top('.pl-hero-track') + h('.pl-hero-track') - 900 + 118,
          filmStart: top('#feature-chapters') - 118,
          filmRange: Math.max(100, h('#feature-chapters') - (900 - 118)),
          closer: top('#closer-look') - 118,
          bento: top('.pl-bento') - 118,
        };
      });

      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.heroEnd));
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(OUT, `${slug}-1440-hero-settled.png`) });

      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.filmStart + offsets.filmRange * 0.64));
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(OUT, `${slug}-1440-film-mid.png`) });

      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.filmStart + offsets.filmRange * 0.96));
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(OUT, `${slug}-1440-film-end.png`) });

      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(offsets.closer));
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, `${slug}-1440-closer.png`) });

      // Links & zero broken images
      await expect(page.locator('.pl-handoff-cta')).toHaveAttribute('href', `/lab/${slug}`);
      await expect(page.locator('.pl-bar-cta')).toHaveAttribute('href', `/lab/${slug}`);
      const broken = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img')).filter((img) => img.loading !== 'lazy' && (!img.complete || img.naturalWidth === 0)).map((i) => i.src)
      );
      assert.deepEqual(broken, [], `Broken eager images on /projects/${slug}`);

      // Axe WCAG 2.1 AA
      await axeCheck(page, '.pl-page', `/projects/${slug}`);

      // Overflow across desktop & mobile widths
      for (const width of [390, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(180);
        const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(ov <= 1, `Horizontal overflow on /projects/${slug} at ${width}px: ${ov}`);
        if (width === 390) {
          await page.screenshot({ path: path.join(OUT, `${slug}-390-hero.png`) });
        }
      }
      await ctx.close();

      // Reduced motion check
      const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
      const rp = await rmCtx.newPage();
      await rp.goto(`${BASE}/projects/${slug}`, { waitUntil: 'networkidle' });
      const rmState = await rp.evaluate(() => ({
        mobileFilmVisible: getComputedStyle(document.querySelector('.pl-mobile-film')).display !== 'none',
        filmTrackHidden: getComputedStyle(document.querySelector('.pl-film-track')).display === 'none',
        wordOpacity: getComputedStyle(document.querySelector('.pl-word')).opacity,
      }));
      assert.deepEqual(rmState, { mobileFilmVisible: true, filmTrackHidden: true, wordOpacity: '1' }, `Reduced motion mismatch on /projects/${slug}`);
      await rmCtx.close();

      console.log(`PASS /projects/${slug} (Axe 0, overflow 0, reduced motion OK)`);
    }

    // Verify all 5 /lab/* routes still load HTTP 200
    for (const slug of ALL_SLUGS) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const p = await ctx.newPage();
      const res = await p.goto(`${BASE}/lab/${slug}`, { waitUntil: 'domcontentloaded' });
      assert.equal(res.status(), 200, `/lab/${slug} returned ${res.status()}`);
      await ctx.close();
    }
    console.log('PASS All 5 /lab/* working applications verified HTTP 200!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
