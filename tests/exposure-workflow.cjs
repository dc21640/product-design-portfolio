// Deterministic end-to-end regression suite for Exposure (/lab/exposure).
// Run against a running production build: NODE_PATH=./node_modules node tests/exposure-workflow.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { unzipSync, strFromU8 } = require('fflate');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.EXPOSURE_QA_OUT || path.join(process.cwd(), 'test-results/exposure-qa');
const VIDEO_DIR = path.join(OUT, 'video');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Deterministic generated local PNG fixtures (no external network dependency)
async function makeFixtures(page, count) {
  return page.evaluate((n) => {
    const out = [];
    const colors = ['#7c4f3d', '#3e5e54', '#4d5d73', '#8a6f45', '#5b4c63', '#2e5964'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('canvas');
      c.width = i % 2 === 0 ? 480 : 320;
      c.height = i % 2 === 0 ? 320 : 480;
      const ctx = c.getContext('2d');
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#f5f0e8';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(`IMG ${i + 1}`, 28, c.height / 2);
      const data = c.toDataURL('image/png').split(',')[1];
      out.push({ name: `shoot_${String(i + 1).padStart(2, '0')}.png`, mimeType: 'image/png', data });
    }
    return out;
  }, count);
}

async function ready(page) {
  await page.goto(BASE + '/lab/exposure', { waitUntil: 'networkidle' });
  await page.locator('#app-workspace').waitFor();
  await expect(page.getByText('Restoring your collection…')).toHaveCount(0);
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];

  try {
    // ── Journey A: Complete photographer workflow (12 real imported photos + video + screenshots) ──
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
      recordVideo: { dir: VIDEO_DIR, size: { width: 1440, height: 900 } },
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('JourneyA: ' + e.message));

    await ready(page);
    const fixtures = await makeFixtures(page, 12);
    const uploadFiles = fixtures.map((f) => ({
      name: f.name,
      mimeType: f.mimeType,
      buffer: Buffer.from(f.data, 'base64'),
    }));
    await page.getByLabel('Import photos', { exact: true }).setInputFiles(uploadFiles);
    await expect(page.getByRole('status').last()).toContainText('12 photos imported');
    await wait(350);
    await page.screenshot({ path: path.join(OUT, 'after-library.png') });

    // Open reviewer, navigate, rate, pick, reject, clear rating (0), shortcuts (?), compare (C)
    await page.getByRole('button', { name: 'Review shoot_01.png', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Full image review' })).toBeVisible();
    await page.keyboard.press('5');
    await page.keyboard.press('p');
    await expect(page.getByRole('button', { name: 'Rate 5 stars', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.xp-film summary').click();
    await wait(200);
    await page.screenshot({ path: path.join(OUT, 'after-review.png') });

    // Second image: rate 4, pick
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('4');
    await page.keyboard.press('p');

    // Third image: rate 3, pick
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('3');
    await page.keyboard.press('p');

    // Fourth image: reject (X)
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('x');
    await expect(page.getByRole('button', { name: '✕ Rejected', exact: true })).toHaveAttribute('aria-pressed', 'true');

    // Fifth image: rate 2 then clear with 0
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('2');
    await page.keyboard.press('0');
    await expect(page.getByRole('button', { name: 'Rate 2 stars', exact: true })).toHaveAttribute('aria-pressed', 'false');

    // Side-by-side Compare mode
    await page.keyboard.press('c');
    await expect(page.locator('.xp-compare-grid')).toBeVisible();
    await wait(200);
    await page.screenshot({ path: path.join(OUT, 'after-compare.png') });
    await page.keyboard.press('c');

    // Keyboard shortcut guide
    await page.keyboard.press('?');
    await expect(page.getByRole('region', { name: 'Keyboard shortcuts' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    // Filter Library to Favorites (3) & Rejected (1)
    await page.getByRole('button', { name: 'Favorites', exact: true }).click();
    await expect(page.locator('.xp-photo')).toHaveCount(3);
    await page.getByRole('button', { name: 'Rejected', exact: true }).click();
    await expect(page.locator('.xp-photo')).toHaveCount(1);
    await page.getByRole('button', { name: 'All Photos', exact: true }).click();

    // Proofing -> Preview as Client -> Approve 2, Request revision + note on 1 -> Return
    await page.getByRole('navigation', { name: 'Exposure stages' }).getByRole('button', { name: /^Proofing/ }).click();
    await expect(page.locator('.xp-proof-row')).toHaveCount(3);
    await page.getByRole('button', { name: 'Preview as Client', exact: true }).click();
    await page.getByRole('button', { name: 'Approve', exact: true }).click();
    await wait(200);
    await page.screenshot({ path: path.join(OUT, 'after-client-preview.png') });
    await page.getByRole('button', { name: 'Next proofing photo', exact: true }).click();
    await page.getByRole('button', { name: 'Approve', exact: true }).click();
    await page.getByRole('button', { name: 'Next proofing photo', exact: true }).click();
    await page.getByRole('button', { name: 'Request revision', exact: true }).click();
    await page.getByLabel('Revision note (optional)', { exact: true }).fill('Brighten shadows slightly on the left edge.');
    await page.getByRole('button', { name: 'Return to photographer view', exact: true }).click();
    await expect(page.locator('.xp-proofing-stage')).toContainText('2 approved · 1 revisions · 0 pending');
    await page.screenshot({ path: path.join(OUT, 'after-proofing.png') });

    // Immediate reload & verify persistence
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText('Restoring your collection…')).toHaveCount(0);
    await expect(page.locator('.xp-count')).toHaveText('3 selected');
    await page.getByRole('navigation', { name: 'Exposure stages' }).getByRole('button', { name: /^Proofing/ }).click();
    await expect(page.locator('.xp-proofing-stage')).toContainText('Brighten shadows slightly');

    // Delivery -> Export ZIP + verify exact bytes + Export CSV
    await page.getByRole('navigation', { name: 'Exposure stages' }).getByRole('button', { name: /^Delivery/ }).click();
    await wait(200);
    await page.screenshot({ path: path.join(OUT, 'after-delivery.png') });

    const [zipDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download Selected Photos', exact: true }).click(),
    ]);
    const zipBytes = fs.readFileSync(await zipDl.path());
    const archive = unzipSync(zipBytes);
    const selectedEntries = Object.keys(archive).filter((k) => k.startsWith('selected/')).sort();
    assert.equal(selectedEntries.length, 3, `Expected 3 files in ZIP, got ${selectedEntries.length}`);
    for (let i = 0; i < 3; i++) {
      const original = Buffer.from(fixtures[i].data, 'base64');
      assert.ok(Buffer.from(archive[selectedEntries[i]]).equals(original), `Byte mismatch for ${selectedEntries[i]}`);
    }
    const zipManifest = strFromU8(archive['manifest.csv']);
    assert.ok(zipManifest.includes('Brighten shadows slightly'), 'ZIP manifest missing revision note');
    assert.ok(zipManifest.includes('"shoot_04.png"'), 'ZIP manifest missing rejected row');

    const [csvDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download CSV manifest', exact: true }).click(),
    ]);
    const csvText = fs.readFileSync(await csvDl.path(), 'utf8');
    assert.ok(csvText.includes('"rejected"') && csvText.includes('"export_included"'));
    assert.ok(csvText.includes('Brighten shadows slightly'));

    // Axe WCAG 2.1 AA audits across Library, Proofing, Delivery
    const delAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(delAxe.violations.map((v) => v.id), [], 'Delivery axe violations');
    await page.getByRole('navigation', { name: 'Exposure stages' }).getByRole('button', { name: /^Proofing/ }).click();
    const proofAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(proofAxe.violations.map((v) => v.id), [], 'Proofing axe violations');
    await page.getByRole('button', { name: 'Library', exact: true }).click();
    const libAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(libAxe.violations.map((v) => v.id), [], 'Library axe violations');

    const videoPath = await page.video().path();
    await ctx.close();
    console.log('PASS Journey A (12 imports, culling, compare, proofing, client preview, persist, exact-byte ZIP, CSV, axe). Video:', videoPath);

    // ── Journey B: Fast batch & rapid culling + immediate reload ──
    const bCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const bPage = await bCtx.newPage();
    await ready(bPage);
    await bPage.getByRole('button', { name: 'Select multiple', exact: true }).click();
    await bPage.getByRole('button', { name: 'Select visible', exact: true }).click();
    await bPage.getByRole('button', { name: 'Pick', exact: true }).click();
    await bPage.getByLabel('Apply rating to marked photos', { exact: true }).selectOption('4');
    await bPage.reload({ waitUntil: 'networkidle' });
    await expect(bPage.getByText('Restoring your collection…')).toHaveCount(0);
    await expect(bPage.locator('.xp-count')).toHaveText('6 selected');
    await bCtx.close();
    console.log('PASS Journey B (Batch select/pick/rate + immediate reload persistence)');

    // ── Journey C: Error handling (corrupt, unsupported, duplicate filenames, invalid metadata) ──
    const cCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const cPage = await cCtx.newPage();
    await ready(cPage);
    await cPage.getByLabel('Import photos', { exact: true }).setInputFiles({
      name: 'bad.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('corrupt bytes'),
    });
    await expect(cPage.getByRole('status').last()).toContainText('could not store');

    await cPage.getByLabel('Import photos', { exact: true }).setInputFiles({
      name: 'doc.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello'),
    });
    await expect(cPage.getByRole('status').last()).toContainText('JPG, PNG, WebP');

    // Duplicate filename disambiguation
    await cPage.getByLabel('Import photos', { exact: true }).setInputFiles([
      'public/editorial/street-1.jpg',
      'public/editorial/street-1.jpg',
    ]);
    await expect(cPage.getByRole('button', { name: 'Review street-1 (2).jpg', exact: true })).toHaveCount(1);

    // Invalid stored metadata recovery
    await cPage.evaluate(() => localStorage.setItem('exposure-studio-v1', '{bad json'));
    await cPage.reload({ waitUntil: 'networkidle' });
    await expect(cPage.getByText('Restoring your collection…')).toHaveCount(0);
    await expect(cPage.locator('.xp-photo')).toHaveCount(6);
    await cCtx.close();
    console.log('PASS Journey C (Corrupt, unsupported, duplicate names, invalid metadata recovery)');

    // ── Journey D: Responsive overflow checks at 320, 390, 768, 1024, 1440 ──
    for (const [w, h] of [[320, 720], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
      const rCtx = await browser.newContext({ viewport: { width: w, height: h } });
      const rPage = await rCtx.newPage();
      await ready(rPage);
      assert.equal(await rPage.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Overflow Library ${w}x${h}`);
      if (w === 390) await rPage.screenshot({ path: path.join(OUT, 'after-mobile-library-390.png') });
      await rPage.getByRole('button', { name: 'Review street_001.jpg', exact: true }).click();
      await wait(150);
      assert.equal(await rPage.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Overflow Review ${w}x${h}`);
      if (w === 390) await rPage.screenshot({ path: path.join(OUT, 'after-mobile-review-390.png') });
      await rPage.keyboard.press('Escape');
      await rCtx.close();
    }
    console.log('PASS Journey D (Responsive checks at 320, 390, 768, 1024, 1440)');

    assert.deepEqual(errors, [], `Page errors: ${errors.join('; ')}`);
    console.log('ALL EXPOSURE WORKFLOW TESTS PASSED.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
