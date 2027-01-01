// End-to-end QA for upgraded /lab/muse including 50-image board on desktop (1440) and phone (390).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.MUSE_UPGRADE_OUT || '/Users/devocor/.gemini/antigravity/brain/83838954-117c-4ff2-a4b1-720a9a807c15/muse-canvas-upgrade';
fs.mkdirSync(OUT, { recursive: true });

async function axeCheck(page, label) {
  const res = await new AxeBuilder({ page })
    .include('.muse-app')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

const SAMPLE_IDS = [
  'street-1',
  'street-2',
  'street-3',
  'street-4',
  'street-5',
  'street-6',
  'poster-01',
  'poster-02',
  'poster-03',
  'poster-04',
  'poster-05',
  'poster-06',
  'photo-coffee',
  'photo-brick',
  'photo-grass',
  'photo-camera',
  'photo-color',
];

function build50ImageBoardPayload() {
  const items = Array.from({ length: 50 }, (_, i) => ({
    id: `m50-${i + 1}`,
    kind: 'visual',
    visualId: SAMPLE_IDS[i % SAMPLE_IDS.length],
    x: 20 + (i % 10) * 95,
    y: 20 + Math.floor(i / 10) * 140,
    width: 84,
    rotation: 0,
  }));
  return {
    boardId: 'board-50-stress',
    boards: [
      {
        id: 'board-50-stress',
        name: 'Fifty Frames Study',
        description: '50-image board stress test across desktop and phone.',
        createdAt: Date.UTC(2026, 10, 1),
        updatedAt: Date.UTC(2026, 10, 1),
        items,
      },
    ],
  };
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const errors = [];
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(`${BASE}/lab/muse`, { waitUntil: 'networkidle' });

    // 1. Sample board exists -> open Studio
    await page.getByRole('button', { name: 'Studio', exact: true }).click();
    await expect(page.locator('.muse-canvas-item')).toHaveCount(5);

    // 2. Color palette extracted + one-tap hex copy
    await expect(page.locator('.muse-swatch').first()).toBeVisible({ timeout: 8000 });
    const firstHex = (await page.locator('.muse-swatch').first().innerText()).trim();
    assert.match(firstHex, /^#[0-9A-F]{6}$/, `Expected hex swatch, got ${firstHex}`);
    await page.locator('.muse-swatch').first().click();
    await expect(page.locator('.muse-toast')).toContainText(`Copied ${firstHex}`);

    // 3. Rotation + Undo/Redo + Multi-select + Keyboard rotate
    const firstItem = page.locator('.muse-canvas-item').first();
    await firstItem.click();
    await expect(page.locator('.muse-rotate-handle')).toBeVisible();
    await page.getByRole('button', { name: 'Rotate right 15 degrees' }).click();
    const rotStyle = await firstItem.evaluate((el) => el.style.transform);
    assert.ok(rotStyle.includes('15deg'), `Expected rotate(15deg), got ${rotStyle}`);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    const afterUndoRot = await firstItem.evaluate((el) => el.style.transform);
    assert.ok(!afterUndoRot.includes('15deg'), 'Undo should revert rotation');
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    assert.ok((await firstItem.evaluate((el) => el.style.transform)).includes('15deg'), 'Redo should restore rotation');

    // Shift+click multi-select 2 items + verify multi-select inspector
    await page.locator('.muse-canvas-item').nth(1).click({ modifiers: ['Shift'] });
    await expect(page.locator('.muse-inspector')).toContainText('2 items selected');
    await page.getByRole('button', { name: 'Deselect', exact: true }).click();

    // 4. Three auto-layouts (Grid, Editorial, Collage) + Undo
    const beforeGrid = await firstItem.evaluate((el) => `${el.style.left},${el.style.top}`);
    await page.getByRole('button', { name: 'Grid', exact: true }).click();
    await page.waitForTimeout(100);
    await page.getByRole('button', { name: 'Editorial', exact: true }).click();
    await page.waitForTimeout(100);
    await page.getByRole('button', { name: 'Collage', exact: true }).click();
    await page.waitForTimeout(250);
    const collageTransform = await firstItem.evaluate((el) => el.style.transform);
    assert.ok(collageTransform.includes('rotate('), `Collage should add rotations, got ${collageTransform}`);
    await page.screenshot({ path: path.join(OUT, 'desktop-collage-palette.png') });
    await axeCheck(page, 'Studio Collage + Palette');

    // Undo back 3 steps -> Grid restored!
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    const restored = await firstItem.evaluate((el) => `${el.style.left},${el.style.top}`);
    assert.equal(restored, beforeGrid, 'Undo should restore original pre-layout positions');

    // 5. High-res PNG export of rotated Collage board (2020×1510)
    await page.getByRole('button', { name: 'Collage', exact: true }).click();
    await page.waitForTimeout(150);
    const [pngDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export image (PNG)', exact: true }).click(),
    ]);
    const pngBytes = fs.readFileSync(await pngDl.path());
    assert.equal(pngBytes.subarray(1, 4).toString(), 'PNG');
    assert.equal(pngBytes.readUInt32BE(16), 2020);
    assert.equal(pngBytes.readUInt32BE(20), 1510);

    // 6. Clear errors: unsupported file (.pdf) and QuotaExceededError
    await page.getByLabel('Import your own images', { exact: true }).setInputFiles({
      name: 'notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 fake'),
    });
    await expect(page.locator('.muse-toast-error')).toContainText(/Unsupported file type/i);
    await expect(page.locator('.muse-toast-error')).toContainText(/notes\.pdf/);

    // Simulated paste of a real PNG image directly onto Studio canvas
    const smallPngBase64 = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const x = c.getContext('2d');
      x.fillStyle = '#8a4432';
      x.fillRect(0, 0, 48, 48);
      return c.toDataURL('image/png').split(',')[1];
    });
    await page.evaluate(async (b64) => {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      const file = new File([bytes], 'pasted-swatch.png', { type: 'image/png' });
      const dt = new DataTransfer();
      dt.items.add(file);
      const evt = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
      window.dispatchEvent(evt);
    }, smallPngBase64);
    await expect(page.locator('.muse-canvas-item')).toHaveCount(6, { timeout: 8000 });

    // Simulated localStorage QuotaExceededError
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function () {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      };
      window.__restoreSetItem = () => {
        Storage.prototype.setItem = orig;
      };
    });
    await page.getByRole('button', { name: 'Grid', exact: true }).click();
    await expect(page.locator('.muse-toast-error')).toContainText(/storage is full/i);
    await page.evaluate(() => window.__restoreSetItem());

    // 7. 50-image board stress test on DESKTOP (1440px)
    await page.evaluate((payload) => {
      localStorage.setItem('muse-studio-v1', JSON.stringify(payload));
    }, build50ImageBoardPayload());
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Studio', exact: true }).click();
    await expect(page.locator('.muse-canvas-item')).toHaveCount(50);
    await page.getByRole('button', { name: 'Grid', exact: true }).click();
    await expect(page.locator('.muse-swatch').first()).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, 'desktop-50-images-grid.png') });
    await axeCheck(page, '50-image board desktop');

    // PNG export of all 50 images
    const [png50Dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export image (PNG)', exact: true }).click(),
    ]);
    const png50Bytes = fs.readFileSync(await png50Dl.path());
    assert.equal(png50Bytes.readUInt32BE(16), 2020);
    assert.equal(png50Bytes.readUInt32BE(20), 1510);

    // Editorial layout on 50 images
    await page.getByRole('button', { name: 'Editorial', exact: true }).click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT, 'desktop-50-images-editorial.png') });

    // JSON export check on 50 images
    await page.locator('.product-menu summary').click();
    const [jsonDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export editable data (JSON)' }).click(),
    ]);
    const jsonParsed = JSON.parse(fs.readFileSync(await jsonDl.path(), 'utf8'));
    assert.equal(jsonParsed.board.items.length, 50, 'JSON export must preserve all 50 items');

    await ctx.close();

    // 8. 50-image board test on PHONE (390px)
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mp = await mCtx.newPage();
    mp.on('pageerror', (e) => errors.push(e.message));
    await mp.goto(`${BASE}/lab/muse`, { waitUntil: 'networkidle' });
    await mp.evaluate((payload) => {
      localStorage.setItem('muse-studio-v1', JSON.stringify(payload));
    }, build50ImageBoardPayload());
    await mp.reload({ waitUntil: 'networkidle' });
    await mp.getByRole('button', { name: 'Studio', exact: true }).click();
    await expect(mp.locator('.muse-canvas-item')).toHaveCount(50);
    await mp.getByRole('button', { name: 'Grid', exact: true }).click();
    await mp.getByRole('button', { name: 'Fit canvas', exact: true }).click();
    await mp.waitForTimeout(300);
    const ov = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(ov <= 1, `Horizontal overflow at 390px on 50-image board: ${ov}`);
    await mp.screenshot({ path: path.join(OUT, 'mobile-50-images-390.png') });
    await mCtx.close();

    assert.deepEqual(errors, [], `Runtime page errors: ${errors.join('; ')}`);
    console.log('PASS /lab/muse canvas upgrade QA! (Rotation, multi-select, Undo/Redo, palette+copy, 3 auto-layouts, paste, errors, 50-image board desktop+phone, PNG 2020x1510, JSON 50 items, Axe 0, 390px overflow 0)');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
