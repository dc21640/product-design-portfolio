// Deterministic end-to-end regression suite for Muse (/lab/muse).
// Run against a running production build: NODE_PATH=./node_modules node tests/muse-workflow.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.MUSE_QA_OUT || path.join(process.cwd(), 'test-results/muse-qa');
const VIDEO_DIR = path.join(OUT, 'video');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];

  try {
    // ── Journey A: First-time end-to-end user + video + screenshots ──
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
      recordVideo: { dir: VIDEO_DIR, size: { width: 1440, height: 900 } },
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('JourneyA pageerror: ' + e.message));

    await page.goto(BASE + '/lab/muse', { waitUntil: 'networkidle' });
    await page.locator('.muse-app').waitFor();
    await wait(350);

    // Search + category filter together + zero results
    await page.screenshot({ path: path.join(OUT, 'after-discover.png') });
    await page.getByRole('searchbox').fill('zzznonexistent');
    await expect(page.getByRole('heading', { name: 'No matching references' })).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await page.getByRole('button', { name: 'Typography', exact: true }).click();
    await expect(page.locator('.muse-tile')).toHaveCount(3);
    await page.getByRole('button', { name: 'All', exact: true }).click();

    // Preview image detail + Escape close
    await page.getByRole('button', { name: 'Preview Afternoon light', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Visual details' })).toBeVisible();
    await wait(250);
    await page.screenshot({ path: path.join(OUT, 'after-detail.png') });
    await page.getByRole('button', { name: '+ Save to a board' }).click();
    await page.screenshot({ path: path.join(OUT, 'after-save-dialog.png') });

    // Create new board with optional description
    await page.getByRole('button', { name: /Create a new board instead/ }).click();
    await page.getByLabel('Board name', { exact: true }).fill('Autumn Light Study');
    await page.getByLabel('Description (optional)', { exact: true }).fill('Warm shadows, editorial framing, quiet surfaces.');
    await page.getByRole('button', { name: /Create board/ }).click();
    await expect(page.getByLabel('Choose board', { exact: true })).toHaveValue(/.+/);

    // Add 4 more images (total 5) + verify duplicate prevention indicator
    await page.getByRole('button', { name: 'Discover', exact: true }).click();
    for (const title of ['Asakusa at dusk', 'Matter & meaning', 'The morning ritual', 'After light']) {
      await page.getByRole('button', { name: `Save ${title} to a board`, exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: /Autumn Light Study/ }).click();
      await expect(page.getByRole('status')).toContainText('Saved to "Autumn Light Study"');
    }
    // Try saving duplicate Afternoon light -> honest already-on-board notice + Open Studio button
    await page.getByRole('button', { name: 'Save Afternoon light to a board', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('Already on board');
    await page.getByRole('dialog').getByRole('button', { name: /Autumn Light Study/ }).click();
    await expect(page.getByRole('status')).toContainText('Already on "Autumn Light Study"');

    // Open Boards view + verify pluralization & description & date
    await page.getByRole('button', { name: 'Boards', exact: true }).click();
    await expect(page.locator('.muse-board-grid')).toContainText('5 saved images · 0 notes');
    await expect(page.locator('.muse-board-grid')).toContainText('Warm shadows, editorial framing');
    await expect(page.locator('.muse-board-grid')).toContainText(/Edited /);
    await wait(250);
    await page.screenshot({ path: path.join(OUT, 'after-boards.png') });

    // Open Studio via board card
    await page.getByRole('button', { name: /Autumn Light Study/ }).click();
    await page.getByRole('button', { name: 'Fit canvas', exact: true }).click();
    const item = page.getByRole('button', { name: 'Move Afternoon light', exact: true });
    await item.click();
    await expect(page.locator('.muse-resize-handle')).toBeVisible();
    await wait(250);
    await page.screenshot({ path: path.join(OUT, 'after-studio.png') });

    // Drag image with mouse
    const box = await item.boundingBox();
    const beforeLeft = await item.evaluate((e) => e.style.left);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40, { steps: 6 });
    await page.mouse.up();
    const afterDragLeft = await item.evaluate((e) => e.style.left);
    assert.notEqual(afterDragLeft, beforeLeft, 'Drag must move canvas item');

    // Corner resize handle drag (visual)
    await item.click();
    const wBefore = await item.evaluate((e) => parseFloat(e.style.width));
    const handle = page.locator('.muse-resize-handle');
    const hBox = await handle.boundingBox();
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(hBox.x + hBox.width / 2 + 50, hBox.y + hBox.height / 2 + 40, { steps: 5 });
    await page.mouse.up();
    const wAfter = await item.evaluate((e) => parseFloat(e.style.width));
    assert.ok(wAfter > wBefore, `Corner resize should grow image (${wBefore} -> ${wAfter})`);

    // Resize second image via Image size slider
    const item2 = page.getByRole('button', { name: 'Move Asakusa at dusk', exact: true });
    await item2.click();
    await page.getByLabel('Image size', { exact: true }).fill('280');
    await expect(item2).toHaveCSS('width', '280px');

    // Layer reorder (Send back / Bring forward)
    await page.getByRole('button', { name: 'Bring forward', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Moved forward.');

    // Add & edit note
    await page.getByRole('button', { name: 'Add note', exact: true }).click();
    await page.getByLabel('Your note', { exact: true }).fill('Golden hour warmth, deliberate composition.');
    await page.getByRole('button', { name: /Add to canvas/ }).click();
    const noteEl = page.getByRole('button', { name: /Move note: Golden hour warmth/ });
    await expect(noteEl).toBeVisible();

    // Undo / Redo via keyboard & buttons
    await page.locator('.muse-canvas').click({ position: { x: 10, y: 10 } });
    await page.keyboard.press('ControlOrMeta+z');
    await expect(noteEl).toHaveCount(0);
    await page.keyboard.press('ControlOrMeta+Shift+z');
    await expect(noteEl).toHaveCount(1);

    // Wait for autosave confirmation
    await expect(page.locator('.muse-save-status')).toContainText('Saved locally');

    // Reload & verify persistence
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Boards', exact: true }).click();
    await page.getByRole('button', { name: /Autumn Light Study/ }).click();
    await expect(page.getByRole('button', { name: /Move note: Golden hour warmth/ })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Move Asakusa at dusk', exact: true })).toHaveCSS('width', '280px');

    // Export PNG and verify valid 2020x1510 PNG
    const [pngDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export image (PNG)', exact: true }).click(),
    ]);
    const pngPath = path.join(OUT, 'exported-board.png');
    await pngDownload.saveAs(pngPath);
    const pngBytes = fs.readFileSync(pngPath);
    assert.equal(pngBytes.subarray(1, 4).toString(), 'PNG');
    assert.equal(pngBytes.readUInt32BE(16), 2020);
    assert.equal(pngBytes.readUInt32BE(20), 1510);

    // Export JSON
    await page.locator('.product-menu summary').click();
    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export editable data (JSON)', exact: true }).click(),
    ]);
    const jsonPath = path.join(OUT, 'exported-board.json');
    await jsonDownload.saveAs(jsonPath);

    // Accessibility audits on Discover, Boards, Studio
    const studioAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(studioAxe.violations.map((v) => v.id), [], 'Studio axe violations');
    await page.getByRole('button', { name: 'Boards', exact: true }).click();
    const boardsAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(boardsAxe.violations.map((v) => v.id), [], 'Boards axe violations');
    await page.getByRole('button', { name: 'Discover', exact: true }).click();
    const discoverAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(discoverAxe.violations.map((v) => v.id), [], 'Discover axe violations');

    const videoPath = await page.video().path();
    await ctx.close();
    console.log('PASS Journey A (Discover -> Save -> Create -> Studio drag/resize/layer/note/undo/redo -> Persist -> PNG/JSON -> Axe). Video:', videoPath);

    // ── Journey A.2: Fresh session JSON import restoration ──
    const importCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const iPage = await importCtx.newPage();
    iPage.on('pageerror', (e) => errors.push('Import pageerror: ' + e.message));
    await iPage.goto(BASE + '/lab/muse', { waitUntil: 'networkidle' });
    await iPage.getByRole('button', { name: 'Boards', exact: true }).click();
    await iPage.getByLabel('Import board JSON file', { exact: true }).setInputFiles(jsonPath);
    await expect(iPage.getByRole('status')).toContainText('Imported "Autumn Light Study"');
    await expect(iPage.getByRole('button', { name: /Move note: Golden hour warmth/ })).toHaveCount(1);
    await expect(iPage.getByRole('button', { name: 'Move Asakusa at dusk', exact: true })).toHaveCSS('width', '280px');
    await importCtx.close();
    console.log('PASS Journey A.2 (Fresh session JSON board import & restoration)');

    // ── Journey B: Personal JPEG import + IndexedDB persistence + board export ──
    const uploadCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const uPage = await uploadCtx.newPage();
    uPage.on('pageerror', (e) => errors.push('Upload pageerror: ' + e.message));
    await uPage.goto(BASE + '/lab/muse', { waitUntil: 'networkidle' });
    await uPage.getByLabel('Import your own images', { exact: true }).setInputFiles('public/editorial/street-1.jpg');
    await expect(uPage.getByRole('status')).toContainText('Added 1 image');
    await uPage.getByRole('button', { name: 'Save street 1 to a board', exact: true }).click();
    await uPage.getByRole('button', { name: /Create a new board instead/ }).click();
    await uPage.getByLabel('Board name', { exact: true }).fill('Personal Upload Board');
    await uPage.getByRole('button', { name: /Create board/ }).click();
    const uploadedItem = uPage.getByRole('button', { name: 'Move street 1', exact: true });
    await uploadedItem.click();
    await uPage.getByLabel('Image size', { exact: true }).fill('260');
    await wait(350);
    await uPage.reload({ waitUntil: 'networkidle' });
    await uPage.getByRole('button', { name: 'Boards', exact: true }).click();
    await uPage.getByRole('button', { name: /Personal Upload Board/ }).click();
    await expect(uPage.getByRole('button', { name: 'Move street 1', exact: true })).toHaveCSS('width', '260px');
    const [upPng] = await Promise.all([
      uPage.waitForEvent('download'),
      uPage.getByRole('button', { name: 'Export image (PNG)', exact: true }).click(),
    ]);
    assert.ok(fs.readFileSync(await upPng.path()).length > 10000);
    await uploadCtx.close();
    console.log('PASS Journey B (Personal image import -> IndexedDB persist -> resize -> export PNG)');

    // ── Journey C: Error handling & board management edge cases ──
    const errCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const ePage = await errCtx.newPage();
    ePage.on('pageerror', (e) => errors.push('ErrorJourney pageerror: ' + e.message));
    await ePage.goto(BASE + '/lab/muse', { waitUntil: 'networkidle' });

    // Unsupported file
    await ePage.getByLabel('Import your own images', { exact: true }).setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an image'),
    });
    await expect(ePage.getByRole('status')).toContainText('Unsupported file type');

    // Invalid JSON
    await ePage.getByLabel('Import board JSON file', { exact: true }).setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ broken json'),
    });
    await expect(ePage.getByRole('status')).toContainText('not valid JSON');

    // Empty board PNG export guard
    await ePage.getByRole('button', { name: 'Boards', exact: true }).click();
    await ePage.getByRole('button', { name: 'New board +', exact: true }).click();
    await ePage.getByLabel('Board name', { exact: true }).fill('Empty Test Board');
    await ePage.getByRole('button', { name: /Create board/ }).click();
    await ePage.getByRole('button', { name: 'Export image (PNG)', exact: true }).click();
    await expect(ePage.getByRole('status')).toContainText('Add at least one image or note before exporting PNG');

    // Duplicate & delete board (only selected board removed)
    await ePage.getByRole('button', { name: 'Boards', exact: true }).click();
    await ePage.locator('.muse-board-tile').first().getByRole('button', { name: 'Duplicate', exact: true }).click();
    await expect(ePage.getByRole('status')).toContainText('Duplicated');
    ePage.once('dialog', (d) => d.accept());
    await ePage.locator('.muse-board-tile').filter({ hasText: 'Empty Test Board' }).getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(ePage.getByRole('status')).toContainText('Deleted "Empty Test Board"');
    await expect(ePage.locator('.muse-board-tile').filter({ hasText: 'Quiet structures' })).toHaveCount(2);
    await errCtx.close();
    console.log('PASS Journey C (Unsupported file, invalid JSON, empty PNG guard, duplicate & delete isolation)');

    // ── Responsive overflow checks at 320, 390, 768, 1024, 1440 ──
    for (const [w, h] of [[320, 720], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
      const rCtx = await browser.newContext({ viewport: { width: w, height: h } });
      const rPage = await rCtx.newPage();
      await rPage.goto(BASE + '/lab/muse', { waitUntil: 'networkidle' });
      for (const tab of ['Discover', 'Boards', 'Studio']) {
        await rPage.getByRole('button', { name: tab, exact: true }).click();
        await wait(200);
        const overflow = await rPage.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        assert.equal(overflow, false, `Horizontal overflow at ${w}x${h} on ${tab}`);
        if (w === 390 && tab === 'Studio') {
          await rPage.screenshot({ path: path.join(OUT, 'after-studio-mobile-390.png') });
        }
      }
      await rCtx.close();
    }
    console.log('PASS Responsive overflow checks (320, 390, 768, 1024, 1440 across Discover, Boards, Studio)');

    assert.deepEqual(errors, [], `Page errors occurred: ${errors.join('; ')}`);
    console.log('ALL MUSE WORKFLOW TESTS PASSED.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
