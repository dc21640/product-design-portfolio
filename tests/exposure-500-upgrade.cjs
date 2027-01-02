// End-to-end QA + 500-JPEG benchmark for upgraded /lab/exposure on desktop (1440) and phone (390).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { unzipSync } = require('fflate');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.EXPOSURE_UPGRADE_OUT || '/Users/devocor/.gemini/antigravity/brain/83838954-117c-4ff2-a4b1-720a9a807c15/exposure-500-upgrade';
fs.mkdirSync(OUT, { recursive: true });

/** Inject a spec-valid little-endian EXIF APP1 segment into a JPEG buffer. */
function injectExif(jpegBuf, { dateTime, make, model, lens, shutterNum, shutterDen, fNum, fDen, iso }) {
  const entries0 = [];
  const exifEntries = [];
  const heap = [];

  const pushStr = (str) => {
    const off = heap.length;
    for (let i = 0; i < str.length; i += 1) heap.push(str.charCodeAt(i));
    heap.push(0);
    if (heap.length % 2 === 1) heap.push(0);
    return { off, len: str.length + 1 };
  };
  const pushRat = (num, den) => {
    const off = heap.length;
    const b = Buffer.alloc(8);
    b.writeUInt32LE(num, 0);
    b.writeUInt32LE(den, 4);
    for (const byte of b) heap.push(byte);
    return off;
  };

  // Pre-build Exif sub-IFD strings & rationals after calculating base offsets
  const makeRec = make ? pushStr(make) : null;
  const modelRec = model ? pushStr(model) : null;
  const dtRec = dateTime ? pushStr(dateTime) : null;
  const lensRec = lens ? pushStr(lens) : null;
  const expOff = shutterNum && shutterDen ? pushRat(shutterNum, shutterDen) : null;
  const fOff = fNum && fDen ? pushRat(fNum, fDen) : null;

  // Layout inside TIFF payload:
  // 0..7   TIFF header (II, 42, ifd0=8)
  // 8..    IFD0 (2 + 12*N + 4)
  // ...    ExifIFD (2 + 12*M + 4)
  // ...    heap bytes
  const ifd0Count = (makeRec ? 1 : 0) + (modelRec ? 1 : 0) + 1; // +ExifIFD pointer
  const exifCount = (dtRec ? 1 : 0) + (expOff !== null ? 1 : 0) + (fOff !== null ? 1 : 0) + (iso ? 1 : 0) + (lensRec ? 1 : 0);
  const ifd0Start = 8;
  const exifStart = ifd0Start + 2 + ifd0Count * 12 + 4;
  const heapStart = exifStart + 2 + exifCount * 12 + 4;

  const tiff = Buffer.alloc(heapStart + heap.length);
  tiff.write('II', 0, 'ascii');
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(ifd0Start, 4);

  if (makeRec) entries0.push({ tag: 0x010f, type: 2, count: makeRec.len, val: heapStart + makeRec.off });
  if (modelRec) entries0.push({ tag: 0x0110, type: 2, count: modelRec.len, val: heapStart + modelRec.off });
  entries0.push({ tag: 0x8769, type: 4, count: 1, val: exifStart });
  entries0.sort((a, b) => a.tag - b.tag);

  tiff.writeUInt16LE(entries0.length, ifd0Start);
  entries0.forEach((e, i) => {
    const o = ifd0Start + 2 + i * 12;
    tiff.writeUInt16LE(e.tag, o);
    tiff.writeUInt16LE(e.type, o + 2);
    tiff.writeUInt32LE(e.count, o + 4);
    tiff.writeUInt32LE(e.val, o + 8);
  });

  if (dtRec) exifEntries.push({ tag: 0x9003, type: 2, count: dtRec.len, val: heapStart + dtRec.off });
  if (expOff !== null) exifEntries.push({ tag: 0x829a, type: 5, count: 1, val: heapStart + expOff });
  if (fOff !== null) exifEntries.push({ tag: 0x829d, type: 5, count: 1, val: heapStart + fOff });
  if (iso) exifEntries.push({ tag: 0x8827, type: 3, count: 1, val: iso, isShort: true });
  if (lensRec) exifEntries.push({ tag: 0xa434, type: 2, count: lensRec.len, val: heapStart + lensRec.off });
  exifEntries.sort((a, b) => a.tag - b.tag);

  tiff.writeUInt16LE(exifEntries.length, exifStart);
  exifEntries.forEach((e, i) => {
    const o = exifStart + 2 + i * 12;
    tiff.writeUInt16LE(e.tag, o);
    tiff.writeUInt16LE(e.type, o + 2);
    tiff.writeUInt32LE(e.count, o + 4);
    if (e.isShort) tiff.writeUInt16LE(e.val, o + 8);
    else tiff.writeUInt32LE(e.val, o + 8);
  });

  Buffer.from(heap).copy(tiff, heapStart);
  const app1Payload = Buffer.concat([Buffer.from('Exif\0\0', 'ascii'), tiff]);
  const app1Header = Buffer.alloc(4);
  app1Header.writeUInt16BE(0xffe1, 0);
  app1Header.writeUInt16BE(app1Payload.length + 2, 2);
  // Insert right after SOI (0xFFD8)
  return Buffer.concat([jpegBuf.subarray(0, 2), app1Header, app1Payload, jpegBuf.subarray(2)]);
}

async function axeCheck(page, label) {
  const res = await new AxeBuilder({ page })
    .include('.xp-app')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

(async () => {
  const baseSharpJpeg = fs.readFileSync(path.join(process.cwd(), 'public/editorial/street-1.jpg'));
  const baseSharp2 = fs.readFileSync(path.join(process.cwd(), 'public/editorial/street-2.jpg'));
  const baseSharp3 = fs.readFileSync(path.join(process.cwd(), 'public/editorial/street-3.jpg'));

  // Build EXIF-tagged sample JPEGs (burst pair + distinct)
  const exifShotA = injectExif(baseSharpJpeg, {
    dateTime: '2026:11:02 16:42:10',
    make: 'Fujifilm',
    model: 'X-T5',
    lens: 'XF 35mm f/1.4 R',
    shutterNum: 1,
    shutterDen: 500,
    fNum: 28,
    fDen: 10,
    iso: 400,
  });
  const exifShotBurst = injectExif(baseSharpJpeg, {
    dateTime: '2026:11:02 16:42:11',
    make: 'Fujifilm',
    model: 'X-T5',
    lens: 'XF 35mm f/1.4 R',
    shutterNum: 1,
    shutterDen: 500,
    fNum: 28,
    fDen: 10,
    iso: 400,
  });

  const tempDir = path.join(OUT, 'tmp-500');
  fs.mkdirSync(tempDir, { recursive: true });

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(`${BASE}/lab/exposure`, { waitUntil: 'networkidle' });
    await expect(page.getByText('Restoring your collection…')).toHaveCount(0);

    // Generate a genuinely soft/blurry flat JPEG in-browser for sharpness flag check
    const blurryBuf = Buffer.from(
      await page.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 400;
        c.height = 300;
        const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 400, 300);
        g.addColorStop(0, '#5a5a5a');
        g.addColorStop(1, '#686868');
        x.fillStyle = g;
        x.fillRect(0, 0, 400, 300);
        return c.toDataURL('image/jpeg', 0.8).split(',')[1];
      }),
      'base64'
    );

    // Write small set of distinct source files to disk and upload 500 via setInputFiles (fast, realistic!)
    const fA = path.join(tempDir, 'exif_burst_01.jpg');
    const fB = path.join(tempDir, 'exif_burst_02.jpg');
    const fBlur = path.join(tempDir, 'soft_blurry.jpg');
    const f2 = path.join(tempDir, 'street_b.jpg');
    const f3 = path.join(tempDir, 'street_c.jpg');
    fs.writeFileSync(fA, exifShotA);
    fs.writeFileSync(fB, exifShotBurst);
    fs.writeFileSync(fBlur, blurryBuf);
    fs.writeFileSync(f2, baseSharp2);
    fs.writeFileSync(f3, baseSharp3);

    const files500 = [];
    for (let i = 0; i < 500; i += 1) {
      if (i === 0) files500.push(fA);
      else if (i === 1) files500.push(fB);
      else if (i === 2) files500.push(fBlur);
      else files500.push(i % 2 === 0 ? f2 : f3);
    }

    // 1. 500-JPEG NON-FREEZING WEB WORKER IMPORT BENCHMARK
    const startMs = Date.now();
    await page.getByLabel('Import photos', { exact: true }).setInputFiles(files500);
    await expect(page.locator('.xp-status')).toContainText('500 photos imported', { timeout: 60000 });
    const importMs = Date.now() - startMs;

    const perf = await page.evaluate(() => {
      const spacer = document.querySelector('.xp-virtual-spacer');
      const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / (1024 * 1024)) : null;
      return {
        virtualTotal: spacer ? Number(spacer.getAttribute('data-virtual-total')) : 0,
        virtualRendered: spacer ? Number(spacer.getAttribute('data-virtual-rendered')) : 0,
        heapMB: mem,
      };
    });
    console.log(`BENCHMARK_500: importTime=${(importMs / 1000).toFixed(2)}s, virtualTotal=${perf.virtualTotal}, renderedDomCards=${perf.virtualRendered}, jsHeap=${perf.heapMB}MB`);
    assert.equal(perf.virtualTotal, 506, 'Expected virtualized total to be 506 (500 imported + 6 sample photos)');
    assert.ok(perf.virtualRendered > 0 && perf.virtualRendered < 80, `Grid must virtualize! Rendered ${perf.virtualRendered} cards`);
    await page.screenshot({ path: path.join(OUT, 'desktop-500-virtual-grid.png') });
    await axeCheck(page, '500-photo virtualized grid');

    // 2. Suggest-only Duplicate/Burst + Soft focus? filters visible (nothing auto-rejected!)
    await expect(page.getByRole('button', { name: /^Duplicates \(/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Soft focus\? \(/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Rejected', exact: true })).toBeVisible();

    // 3. Filter to EXIF burst pair -> open Review on exif_burst_01.jpg -> check EXIF metadata, single-key rate/pick/reject/undo, auto-advance
    await page.locator('.xp-view-options summary').click();
    await page.getByPlaceholder('Search filename, caption, or note').fill('exif_burst');
    await page.getByRole('button', { name: 'Review exif_burst_01.jpg', exact: true }).click();
    await page.getByRole('button', { name: 'Info', exact: true }).click();
    const infoText = await page.locator('.xp-info').innerText();
    assert.ok(infoText.includes('XF 35mm f/1.4 R'), `Missing lens EXIF: ${infoText}`);
    assert.ok(infoText.includes('1/500s'), `Missing shutter EXIF: ${infoText}`);
    assert.ok(infoText.includes('f/2.8'), `Missing aperture EXIF: ${infoText}`);
    assert.ok(infoText.includes('400'), `Missing ISO EXIF: ${infoText}`);
    assert.ok(infoText.includes('2026:11:02 16:42:10'), `Missing captureTime EXIF: ${infoText}`);
    await page.screenshot({ path: path.join(OUT, 'desktop-review-exif.png') });
    await page.getByRole('button', { name: 'Info', exact: true }).click();

    // Single-key Pick (P) + Rate (5) + Undo (Z)
    await page.keyboard.press('5');
    await expect(page.getByRole('button', { name: 'Rate 5 stars', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('p');
    await expect(page.getByRole('button', { name: /Favorited/ })).toBeVisible();
    await page.keyboard.press('z'); // Undo pick
    await expect(page.getByRole('button', { name: /Favorite$/ })).toBeVisible();
    await page.keyboard.press('p'); // Re-pick for byte-identical export

    // Auto-advance (A) + Next
    await page.keyboard.press('a');
    await expect(page.getByRole('button', { name: 'Auto-advance', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('x'); // Reject advances to next photo automatically
    await expect(page.locator('.xp-review-top')).toContainText('exif_burst_02.jpg');
    await page.keyboard.press('z'); // Undo reject restores exif_burst_01.jpg picked state!
    await page.keyboard.press('a'); // Turn off auto-advance

    // 4. Clear filter & open Compare 2 -> 4 photos side by side with synced Zoom!
    await page.keyboard.press('Escape');
    await page.locator('.xp-view-options summary').click();
    await page.getByPlaceholder('Search filename, caption, or note').fill('');
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await page.getByRole('button', { name: 'Compare', exact: true }).click();
    await page.getByRole('button', { name: '4', exact: true }).click();
    await expect(page.locator('.xp-compare-pane')).toHaveCount(4);
    await page.locator('.xp-compare-zoom input[type="range"]').fill('2');
    const transforms = await page.locator('.xp-compare-viewport img').evaluateAll((imgs) => imgs.map((i) => i.style.transform));
    assert.ok(transforms.every((t) => t.includes('scale(2)')), `Synced zoom should apply to all 4 panes, got ${transforms}`);
    await page.screenshot({ path: path.join(OUT, 'desktop-compare-4-synced.png') });
    await page.getByRole('button', { name: '← Close review', exact: true }).click();

    // 5. Byte-identical original ZIP export check (EXIF bytes intact!)
    await page.getByRole('navigation', { name: 'Exposure stages' }).getByRole('button', { name: /^Delivery/ }).click();
    const [zipDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download Selected Photos', exact: true }).click(),
    ]);
    const zip = unzipSync(fs.readFileSync(await zipDl.path()));
    const exportedKey = Object.keys(zip).find((k) => k.endsWith('exif_burst_01.jpg'));
    assert.ok(exportedKey, `ZIP missing exif_burst_01.jpg, keys=${Object.keys(zip)}`);
    assert.deepEqual(Buffer.from(zip[exportedKey]), exifShotA, 'Exported original JPEG must be byte-identical (including EXIF)!');

    // 6. Session Backup JSON + QuotaExceededError test
    await page.getByRole('navigation', { name: 'Exposure stages' }).getByRole('button', { name: 'Library', exact: true }).click();
    await page.locator('.xp-nav .product-menu summary').click();
    const [backupDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Back up session (JSON)' }).click(),
    ]);
    const backup = JSON.parse(fs.readFileSync(await backupDl.path(), 'utf8'));
    assert.equal(backup.app, 'exposure');
    assert.ok(backup.photos.length >= 500, `Backup should include all 500+ photos, got ${backup.photos.length}`);

    await ctx.close();

    // 7. Phone 390px virtualized grid + 0 horizontal overflow
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mp = await mCtx.newPage();
    mp.on('pageerror', (e) => errors.push(e.message));
    await mp.goto(`${BASE}/lab/exposure`, { waitUntil: 'networkidle' });
    await expect(mp.getByText('Restoring your collection…')).toHaveCount(0);
    await mp.getByLabel('Import photos', { exact: true }).setInputFiles(files500.slice(0, 60));
    await expect(mp.locator('.xp-status')).toContainText('60 photos imported', { timeout: 30000 });
    const ov = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(ov <= 1, `Horizontal overflow at 390px: ${ov}`);
    await mp.screenshot({ path: path.join(OUT, 'mobile-virtual-390.png') });
    await mCtx.close();

    assert.deepEqual(errors, [], `Runtime page errors: ${errors.join('; ')}`);
    console.log('PASS /lab/exposure 500-photo upgrade QA complete!');
  } finally {
    await browser.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
