// End-to-end QA for upgraded /lab/clarity-ai with REAL multi-page PDFs on desktop (1440) and phone (390).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.CLARITY_PDF_OUT || '/Users/devocor/.gemini/antigravity/brain/83838954-117c-4ff2-a4b1-720a9a807c15/clarity-pdf-upgrade';
fs.mkdirSync(OUT, { recursive: true });

function pdfEscape(str) {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/** Build a minimal, spec-valid multi-page PDF 1.4 buffer with real selectable Helvetica text. */
function buildPdfBuffer(pageLines) {
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };
  const catalogId = addObj(''); // placeholder 1
  const pagesId = addObj(''); // placeholder 2
  const fontId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

  const pageIds = [];
  for (const lines of pageLines) {
    let stream = '';
    if (lines.length > 0) {
      stream = 'BT\n/F1 12 Tf\n50 740 Td\n18 TL\n';
      for (const line of lines) {
        stream += `(${pdfEscape(line)}) Tj T*\n`;
      }
      stream += 'ET\n';
    }
    const contentId = addObj(`<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

async function axeCheck(page, label) {
  const res = await new AxeBuilder({ page })
    .include('.clarity-product')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

(async () => {
  const multiPagePdf = buildPdfBuffer([
    [
      'Field Study Introduction - Overview',
      'This multi-page field report summarizes pilot accessibility findings across community libraries.',
      'Researchers observed reading desks, kiosk screens, and quiet study rooms over two weeks.',
    ],
    [
      'Page Two - Wayfinding and Signage',
      'Library visitors relied on floor-level color markers when locating the reference desk.',
      'Wayfinding signage mounted above eye level was frequently missed by wheelchair users.',
    ],
    [
      'Page Three - Audio Cues and Checkout',
      'Self-checkout kiosks with tactile confirmation beeps reduced transaction abandonment by half.',
      'Participants requested adjustable speech volume and a single clear retry button after card errors.',
    ],
  ]);

  const scannedBlankPdf = buildPdfBuffer([[], []]); // Real PDF with 2 empty/image-only pages (0 text)

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(`${BASE}/lab/clarity-ai`, { waitUntil: 'networkidle' });
    // Confirm fictional samples are explicitly labeled on load
    await expect(page.locator('.cp-initial')).toContainText(/fictional/i);

    // Pre-seed legacy saved note to verify backward compatibility with existing localStorage data
    await page.evaluate(() => {
      localStorage.setItem(
        'clarity-saved-v1',
        JSON.stringify([
          {
            id: 'LEGACY1',
            question: 'Legacy saved question?',
            answer: 'Existing saved note preserved cleanly.',
            mode: 'evidence',
            date: '12/01/2026',
          },
        ])
      );
    });
    await page.reload({ waitUntil: 'networkidle' });

    // Open Sources workspace
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Sources/ }).click();
    await expect(page.locator('.cp-dropzone')).toBeVisible();

    // 1. Upload real 3-page PDF + Markdown file + TXT file
    const fileInput = page.locator('.cp-sources-view input[type="file"]');
    await fileInput.setInputFiles([
      { name: 'library-field-report.pdf', mimeType: 'application/pdf', buffer: multiPagePdf },
      {
        name: 'accessibility-notes.md',
        mimeType: 'text/markdown',
        buffer: Buffer.from(
          '# Kiosk Notes\n\nSelf-checkout kiosks improved visitor confidence when tactile confirmation beeps paired with high-contrast text.\n'
        ),
      },
      {
        name: 'signage-memo.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(
          'Internal memo: directional signage near the elevator lobby needs lower eye-level contrast panels for wheelchair users.\n'
        ),
      },
    ]);

    await expect(page.locator('.cp-source-card').filter({ hasText: 'library-field-report' })).toContainText('PDF · 3 pages');
    await expect(page.locator('.cp-source-card').filter({ hasText: 'accessibility-notes.md' })).toBeVisible();
    await expect(page.locator('.cp-source-card').filter({ hasText: 'signage-memo.txt' })).toBeVisible();

    // 2. Test clear errors: scanned PDF (no text), unsupported file, oversized PDF (>10MB)
    await fileInput.setInputFiles({ name: 'scanned-notes.pdf', mimeType: 'application/pdf', buffer: scannedBlankPdf });
    await expect(page.locator('.cp-error')).toContainText(/scanned or image-only PDF/i);

    await fileInput.setInputFiles({
      name: 'slides.pptx',
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      buffer: Buffer.from('PK fake pptx'),
    });
    await expect(page.locator('.cp-error')).toContainText(/unsupported/i);

    const oversized = Buffer.alloc(10 * 1024 * 1024 + 50, 0x20);
    Buffer.from('%PDF-1.4\n').copy(oversized);
    await fileInput.setInputFiles({ name: 'huge-manual.pdf', mimeType: 'application/pdf', buffer: oversized });
    await expect(page.locator('.cp-error')).toContainText(/10 MB PDF limit/i);

    await page.screenshot({ path: path.join(OUT, 'desktop-sources-pdf.png') });
    await axeCheck(page, 'Sources with PDF');

    // 3. Reload and confirm IndexedDB PDF persistence + legacy saved note intact
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Saved/ }).click();
    await expect(page.locator('.cp-saved-view')).toContainText('Legacy saved question?');

    // 4. Search multi-page PDF -> verify citation hits EXACT page 3 ("tactile confirmation beeps")
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: 'Research', exact: true }).click();
    const qInput = page.getByLabel('Your research question', { exact: true });
    await qInput.fill('tactile confirmation beeps self-checkout kiosks');
    await page.getByRole('button', { name: /^Search sources/ }).click();
    const pdfCard = page.locator('.cp-evidence-card').filter({ hasText: 'library-field-report' });
    await expect(pdfCard).toContainText('Page 3');

    // Click citation -> opens inspector right on Page 3 with <mark> highlight!
    await pdfCard.locator('.cp-inline-citation').click();
    const inspector = page.locator('.cp-citation-inspector');
    await expect(inspector).toBeVisible();
    await expect(inspector.locator('.cp-pdf-page-bar')).toContainText('Page 3 of 3');
    await expect(inspector.locator('.cp-pdf-page-text mark')).toContainText('tactile confirmation beeps');
    await page.screenshot({ path: path.join(OUT, 'desktop-pdf-citation-page3.png') });
    await axeCheck(page, 'PDF Citation Inspector');

    // Navigate to Page 2 and jump back to Page 3
    await inspector.getByRole('button', { name: 'Prev page' }).click();
    await expect(inspector.locator('.cp-pdf-page-bar')).toContainText('Page 2 of 3');
    await expect(inspector.locator('.cp-pdf-page-text')).toContainText('wheelchair users');
    await inspector.getByRole('button', { name: 'Jump to p. 3' }).click();
    await expect(inspector.locator('.cp-pdf-page-text mark')).toBeVisible();
    await page.keyboard.press('Escape');

    // 5. Export Markdown -> confirm page citation (p. 3) included
    const [mdDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export Markdown', exact: true }).click(),
    ]);
    const mdContent = fs.readFileSync(await mdDl.path(), 'utf8');
    assert.ok(mdContent.includes('(p. 3)'), 'Markdown export missing (p. 3) citation');
    assert.ok(mdContent.includes('Evidence search only'), 'Markdown export missing mode disclosure');

    // 6. Ask unsupported question -> plain "No matching evidence found", zero invented citations
    await qInput.fill('quantum superconducting orbital thruster telemetry');
    await page.getByRole('button', { name: /^Search sources/ }).click();
    await expect(page.getByRole('heading', { name: 'No matching evidence found' })).toBeVisible();
    await expect(page.locator('.cp-evidence-card')).toHaveCount(0);

    // 7. Two-source side-by-side comparison with Source A / Source B pickers
    await qInput.fill('tactile confirmation beeps self-checkout kiosks');
    await page.getByRole('button', { name: 'Compare sources', exact: true }).click();
    await expect(page.locator('.cp-compare-pickers')).toBeVisible();
    await expect(page.locator('.cp-compare-col')).toHaveCount(2);
    const selects = page.locator('.cp-compare-pickers select');
    const pdfVal = await selects.first().locator('option', { hasText: 'library-field-report' }).getAttribute('value');
    const mdVal = await selects.nth(1).locator('option', { hasText: 'accessibility-notes.md' }).getAttribute('value');
    await selects.first().selectOption(pdfVal);
    await selects.nth(1).selectOption(mdVal);
    await expect(page.locator('.cp-compare-col').first()).toContainText('p. 3');
    await expect(page.locator('.cp-compare-col').nth(1)).toContainText('high-contrast text');
    await page.locator('.cp-comparison').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(OUT, 'desktop-compare-two.png') });
    await axeCheck(page, 'Two-source comparison');

    // 8. Check localStorage QuotaExceededError handling cleanly
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function () {
        const err = new DOMException('Quota exceeded', 'QuotaExceededError');
        throw err;
      };
      window.__restoreSetItem = () => {
        Storage.prototype.setItem = orig;
      };
    });
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Sources/ }).click();
    await page.locator('.cp-source-card').first().getByRole('checkbox', { name: 'Include in search' }).click();
    await expect(page.locator('.cp-error')).toContainText(/storage is full/i);
    await page.evaluate(() => window.__restoreSetItem());

    await ctx.close();

    // 9. Phone 390px multi-page PDF upload + citation page highlight + 0 overflow
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mp = await mCtx.newPage();
    mp.on('pageerror', (e) => errors.push(e.message));
    await mp.goto(`${BASE}/lab/clarity-ai`, { waitUntil: 'networkidle' });
    await mp.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Sources/ }).click();
    await mp.locator('.cp-sources-view input[type="file"]').setInputFiles({
      name: 'library-field-report.pdf',
      mimeType: 'application/pdf',
      buffer: multiPagePdf,
    });
    await expect(mp.locator('.cp-source-card').filter({ hasText: 'library-field-report' })).toContainText('PDF · 3 pages');
    await mp.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: 'Research', exact: true }).click();
    await mp.getByLabel('Your research question', { exact: true }).fill('wheelchair users signage');
    await mp.getByRole('button', { name: /^Search sources/ }).click();
    const mobilePdfCard = mp.locator('.cp-evidence-card').filter({ hasText: 'library-field-report' });
    await expect(mobilePdfCard).toContainText('Page 2');
    await mobilePdfCard.locator('.cp-inline-citation').click();
    await expect(mp.locator('.cp-pdf-page-bar')).toContainText('Page 2 of 3');
    await expect(mp.locator('.cp-pdf-page-text mark')).toContainText('wheelchair users');
    const ov = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(ov <= 1, `Horizontal overflow at 390px: ${ov}`);
    await mp.screenshot({ path: path.join(OUT, 'mobile-pdf-citation-390.png') });
    await mCtx.close();

    assert.deepEqual(errors, [], `Runtime page errors: ${errors.join('; ')}`);
    console.log('PASS /lab/clarity-ai PDF upgrade QA! (Multi-page PDF, p.2/p.3 highlight, scanned PDF error, unsupported/oversized/quota errors, two-source compare, MD export, Axe 0, 390px overflow 0)');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
