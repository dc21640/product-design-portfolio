// End-to-end verification of the Unified Project Experience:
// Homepage (ONE Explore Project CTA per product) -> Case Study (5 Acts) -> ACT V Handoff -> /lab/* Demo -> Back.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.UNIFIED_JOURNEY_OUT || path.join(process.cwd(), 'test-results/unified-journey');
fs.mkdirSync(OUT, { recursive: true });

const PROJECTS = [
  { slug: 'clarity-ai', handoffCta: 'Explore Clarity AI' },
  { slug: 'transitflow', handoffCta: 'Plan a Journey' },
  { slug: 'muse', handoffCta: 'Create with Muse' },
  { slug: 'exposure', handoffCta: 'Review with Exposure' },
  { slug: 'roll', handoffCta: 'Open ROLL' },
];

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

    // 1. Homepage: exactly 5 featured projects, ONE Explore Project primary action each, NO competing Try App buttons
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await expect(page.locator('.ps-section')).toHaveCount(5);
    await expect(page.locator('.ps-actions a')).toHaveCount(5);
    await expect(page.locator('.ps-actions a', { hasText: 'Explore Project' })).toHaveCount(5);
    await expect(page.getByRole('link', { name: /Try [Aa]pp/ })).toHaveCount(0);

    // Screenshot unified single-CTA showcase on homepage
    await page.locator('#project-clarity-ai').scrollIntoViewIfNeeded();
    await page.waitForTimeout(850);
    await page.locator('#project-clarity-ai').screenshot({ path: path.join(OUT, 'home-single-cta-clarity-1440.png') });
    await page.locator('#project-roll').scrollIntoViewIfNeeded();
    await page.waitForTimeout(850);
    await page.locator('#project-roll').screenshot({ path: path.join(OUT, 'home-single-cta-roll-1440.png') });
    await axeCheck(page, '#work', '/ #work');
    await axeCheck(page, '#project-roll', '/ #project-roll');
    console.log('PASS Homepage: 5 projects, exactly 1 Explore Project CTA each, 0 competing Try App CTAs, Axe clean');

    // 2. Full journey for every single project
    for (const p of PROJECTS) {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      const section = page.locator(`#project-${p.slug}`);
      await section.locator('.ps-actions a').click();
      await expect(page).toHaveURL(new RegExp(`/projects/${p.slug}$`));
      await page.locator('.case-hero-cinematic').waitFor();

      // Jump to Live Demo secondary anchor exists & Mobile concept link exists
      await expect(page.getByRole('link', { name: /Jump to Live Demo/ })).toHaveAttribute('href', '#experience-the-app');
      await expect(page.getByRole('link', { name: 'Explore the Mobile Design' })).toHaveAttribute('href', `/mobile/${p.slug}`);

      // ACT V Experience the App handoff + Axe
      const handoff = page.locator('#experience-the-app');
      await handoff.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await expect(handoff.getByRole('heading', { name: /Now it’s your turn/ })).toBeVisible();
      await axeCheck(page, '#experience-the-app', `/projects/${p.slug} handoff`);
      if (p.slug === 'roll' || p.slug === 'clarity-ai') {
        await handoff.screenshot({ path: path.join(OUT, `handoff-${p.slug}-1440.png`) });
      }

      // Click ACT V handoff into real /lab/<slug> app & verify browser Back returns to case study
      await handoff.getByRole('link', { name: p.handoffCta, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/lab/${p.slug}$`));
      await page.locator('#app-workspace').waitFor();
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`/projects/${p.slug}$`));
    }
    console.log('PASS Full 5-project journey: Home -> Case Study -> ACT V Handoff -> /lab/* -> Back');

    // 3. Responsive overflow across 320, 390, 768, 1024, 1440, 1920
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      const rctx = await browser.newContext({ viewport: { width, height: 900 } });
      const rp = await rctx.newPage();
      for (const route of ['/', '/projects/clarity-ai', '/projects/roll']) {
        await rp.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
        const overflow = await rp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 1, `Overflow on ${route} at ${width}px: ${overflow}`);
      }
      if (width === 390) {
        await rp.goto(`${BASE}/projects/roll`, { waitUntil: 'networkidle' });
        await rp.locator('#experience-the-app').scrollIntoViewIfNeeded();
        await rp.locator('#experience-the-app').screenshot({ path: path.join(OUT, 'handoff-roll-390.png') });
      }
      await rctx.close();
    }
    const videoPath = await page.video().path();
    await ctx.close();
    console.log('PASS Responsive checks (320-1920). Video:', videoPath);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
