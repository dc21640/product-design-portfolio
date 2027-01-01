// Deterministic end-to-end regression suite for Clarity AI (/lab/clarity-ai).
// Run against a running production build: NODE_PATH=./node_modules node tests/clarity-workflow.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const BASE = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.CLARITY_QA_OUT || path.join(process.cwd(), 'test-results/clarity-qa');
const VIDEO_DIR = path.join(OUT, 'video');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

async function axeCheck(page, label) {
  const res = await new AxeBuilder({ page })
    .include('.clarity-product')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  assert.deepEqual(
    res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })),
    [],
    `Axe violations in ${label}`
  );
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];

  try {
    // ── JOURNEY A: Evidence-only research, scope, citations, persist, Markdown export ──
    const ctxA = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
      recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
    });
    const page = await ctxA.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${BASE}/lab/clarity-ai`);
    await page.evaluate(() => localStorage.setItem('clarity-sources-v1', '[]'));
    await page.reload();

    // Add 3 factual sources through Sources workspace
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Sources/ }).click();
    const sources = [
      {
        title: 'Solar Microgrid Report',
        body: 'Solar microgrids reduced outage recovery time by 42 percent across three coastal towns in 2025. Battery reserves maintained clinic lighting overnight during severe storms.',
      },
      {
        title: 'Grid Storage Memo',
        body: 'Coastal towns deploying solar microgrids and lithium iron phosphate batteries reported outage recovery under 42 minutes and stable clinic lighting during storms.',
      },
      {
        title: 'Wind Turbine Brief',
        body: 'Offshore wind turbines increased winter electricity generation by 18 percent, though transmission delays limited immediate coastal deployment.',
      },
    ];
    for (const s of sources) {
      await page.getByRole('button', { name: 'Paste source', exact: true }).click();
      await page.getByLabel('Source title', { exact: true }).fill(s.title);
      await page.getByLabel('Source text', { exact: true }).fill(s.body);
      await page.getByRole('button', { name: 'Add source', exact: true }).click();
    }
    await expect(page.locator('.cp-source-card')).toHaveCount(3);
    // Exclude 3rd source (Wind Turbine Brief)
    const windCard = page.locator('.cp-source-card').filter({ hasText: 'Wind Turbine Brief' });
    await windCard.getByRole('checkbox', { name: 'Include in search' }).click();
    await expect(page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: 'Sources (2/3)' })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT, 'after-sources.png') });
    await axeCheck(page, 'Sources workspace');

    // Back to Research and verify excluded source does NOT appear in retrieval
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: 'Research', exact: true }).click();
    const qInput = page.getByLabel('Your research question', { exact: true });
    await qInput.fill('What happened with wind turbines in winter?');
    await page.getByRole('button', { name: /^Search sources/ }).click();
    await expect(page.getByRole('heading', { name: 'No matching evidence found' })).toBeVisible();

    // Query requiring both included sources
    await qInput.fill('How did solar microgrids affect clinic lighting during storms?');
    await page.getByRole('button', { name: /^Search sources/ }).click();
    await expect(page.locator('.cp-evidence-card')).toHaveCount(2);
    await expect(page.locator('.cp-evidence-quality')).toContainText('2 supporting passages');
    await expect(page.locator('.cp-evidence-quality')).toContainText('2 distinct sources');
    await page.locator('.cp-response').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(OUT, 'after-research.png') });
    await axeCheck(page, 'Research results');

    // Open citation inspector & expand full source text
    await page.locator('.cp-evidence-card .cp-inline-citation').first().click();
    const panel = page.locator('.cp-citation-inspector');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.cp-matched-excerpt mark')).toContainText('microgrids');
    await panel.locator('.cp-full-source summary').click();
    await expect(panel.locator('.cp-full-source mark')).toBeVisible();
    await page.screenshot({ path: path.join(OUT, 'after-citation.png') });
    await axeCheck(page, 'Citation inspector');
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);

    // Save finding, verify persistence across reload, rename, export Markdown
    await page.getByRole('button', { name: 'Save answer', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Saved ✓', exact: true })).toBeVisible();
    const [mdDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export Markdown', exact: true }).click(),
    ]);
    const mdText = fs.readFileSync(await mdDownload.path(), 'utf8');
    assert.ok(mdText.includes('Solar Microgrid Report'), 'Markdown missing Solar Microgrid Report');
    assert.ok(mdText.includes('Evidence search only — no AI model was used'), 'Markdown missing mode disclosure');
    assert.ok(mdText.includes('> '), 'Markdown missing verbatim blockquote');

    await page.reload();
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: 'Saved (1)' }).click();
    await expect(page.locator('.cp-saved-view')).toContainText('clinic lighting');
    await page.getByRole('button', { name: 'Rename', exact: true }).click();
    await page.getByLabel('Rename saved finding', { exact: true }).fill('Coastal microgrid resilience');
    await page.getByRole('button', { name: 'Save title', exact: true }).click();
    await expect(page.locator('.cp-saved-view h3').first()).toHaveText('Coastal microgrid resilience');
    await page.screenshot({ path: path.join(OUT, 'after-saved.png') });
    await axeCheck(page, 'Saved research');

    // ── JOURNEY B: Side-by-side Source Comparison ──
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: 'Research', exact: true }).click();
    await qInput.fill('solar microgrids outage recovery clinic lighting');
    await page.getByRole('button', { name: 'Compare sources', exact: true }).click();
    await expect(page.locator('.cp-comparison')).toBeVisible();
    await expect(page.locator('.cp-compare-col')).toHaveCount(2);
    await expect(page.locator('.cp-compare-summary')).toContainText('microgrids');
    await page.locator('.cp-comparison').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(OUT, 'after-compare.png') });
    await axeCheck(page, 'Source comparison');
    await page.getByRole('button', { name: 'Save answer', exact: true }).click();

    // ── JOURNEY C: Edit source, stale ref marking, delete confirmation, JSON backup round-trip ──
    const [backupDownload] = await Promise.all([
      page.waitForEvent('download'),
      (async () => {
        await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Saved/ }).click();
        await page.getByRole('button', { name: 'Export backup JSON', exact: true }).click();
      })(),
    ]);
    const backupJson = fs.readFileSync(await backupDownload.path(), 'utf8');
    const parsedBackup = JSON.parse(backupJson);
    assert.equal(parsedBackup.app, 'clarity-ai');
    assert.equal(parsedBackup.sources.length, 3);
    assert.equal(parsedBackup.saved.length, 2);

    // Invalid JSON backup rejected safely
    await page.locator('input[accept=".json,application/json"]').setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{not valid json'),
    });
    await expect(page.locator('.cp-error')).toContainText('not valid JSON');

    // Edit Solar Microgrid Report & remove Grid Storage Memo (referenced by saved findings)
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Sources/ }).click();
    const solarCard = page.locator('.cp-source-card').filter({ hasText: 'Solar Microgrid Report' });
    await solarCard.getByRole('button', { name: 'Edit source', exact: true }).click();
    const editForm = page.locator('.cp-edit-form');
    await editForm.getByLabel('Title', { exact: true }).fill('Solar Microgrid Report (Revised)');
    await editForm.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(page.locator('.cp-source-card').first()).toContainText('Solar Microgrid Report (Revised)');

    const memoCard = page.locator('.cp-source-card').filter({ hasText: 'Grid Storage Memo' });
    await memoCard.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(memoCard.getByRole('button', { name: 'Confirm remove', exact: true })).toBeVisible();
    await memoCard.getByRole('button', { name: 'Confirm remove', exact: true }).click();
    await expect(page.locator('.cp-source-card')).toHaveCount(2);

    // Unsupported file upload rejected safely
    await page.locator('.cp-sources-view input[type="file"]').setInputFiles({
      name: 'notes.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('PK fake docx'),
    });
    await expect(page.locator('.cp-error')).toContainText('PDF (text-based), TXT, MD, CSV, or JSON');

    // Saved research preserved with stale badges
    await page.getByRole('navigation', { name: 'Clarity workspace areas' }).getByRole('button', { name: /^Saved/ }).click();
    await expect(page.locator('.cp-stale-pill').first()).toContainText('Source changed/removed');

    // Restore valid backup JSON
    await page.locator('input[accept=".json,application/json"]').setInputFiles({
      name: 'clarity-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(backupJson),
    });
    await expect(page.getByRole('status')).toContainText('Restored 3 sources and 2 saved findings');

    const videoPath = await page.video().path();
    await ctxA.close();
    console.log('PASS Journey A/B/C (Sources, scope, retrieval, citations, compare, stale refs, backup, MD export, axe). Video:', videoPath);

    // ── JOURNEY D: Mocked optional AI synthesis warning/fallback + timeout safety ──
    const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageD = await ctxD.newPage();
    pageD.on('pageerror', (e) => errors.push(e.message));
    await pageD.route('**/api/clarity', async (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ synthesisAvailable: true }) });
      }
      const body = JSON.parse(route.request().postData() || '{}');
      if (body.mode === 'ai') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            mode: 'evidence',
            answer: 'These are the most relevant passages I found in your documents.',
            evidence: [{ sourceId: 'S1', title: 'Interview field notes · sample', quote: 'Verification was difficult.', score: 18 }],
            note: 'Evidence search only — no AI model was used for this response.',
            warning: 'The generated response did not meet citation checks. Showing source excerpts instead.',
          }),
        });
      }
      return route.continue();
    });
    await pageD.goto(`${BASE}/lab/clarity-ai`);
    await pageD.getByRole('button', { name: /^Search sources/ }).click();
    await expect(pageD.getByRole('button', { name: 'Generate AI synthesis', exact: true })).toBeVisible();
    await pageD.getByRole('button', { name: 'Generate AI synthesis', exact: true }).click();
    await expect(pageD.locator('.cp-ai-consent')).toContainText('Anthropic');
    await pageD.getByRole('button', { name: 'Send excerpts & synthesize', exact: true }).click();
    await expect(pageD.locator('.cp-response')).toContainText('did not meet citation checks');
    await ctxD.close();
    console.log('PASS Journey D (Optional AI citation-check fallback verified with mocked provider)');

    // ── JOURNEY E: Responsive checks (320, 390, 768, 1024, 1440) + mobile captures ──
    const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageE = await ctxE.newPage();
    pageE.on('pageerror', (e) => errors.push(e.message));
    for (const width of [320, 390, 768, 1024, 1440]) {
      await pageE.setViewportSize({ width, height: 844 });
      await pageE.goto(`${BASE}/lab/clarity-ai`);
      await pageE.getByRole('button', { name: /^Search sources/ }).click();
      await expect(pageE.locator('.cp-evidence-card').first()).toBeVisible();
      const overflow = await pageE.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(overflow, false, `Horizontal overflow at ${width}px on Research`);
      if (width === 390) {
        await pageE.locator('.cp-response').scrollIntoViewIfNeeded();
        await pageE.screenshot({ path: path.join(OUT, 'after-mobile-research-390.png') });
        await pageE.getByRole('button', { name: 'Compare sources', exact: true }).click();
        await expect(pageE.locator('.cp-comparison')).toBeVisible();
        await pageE.locator('.cp-comparison').scrollIntoViewIfNeeded();
        await pageE.screenshot({ path: path.join(OUT, 'after-mobile-compare-390.png') });
      }
      const compOverflow = await pageE.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(compOverflow, false, `Horizontal overflow at ${width}px on Comparison`);
    }
    await ctxE.close();
    console.log('PASS Journey E (Responsive checks at 320, 390, 768, 1024, 1440)');

    assert.deepEqual(errors, [], `Page errors: ${errors.join('; ')}`);
    console.log('ALL CLARITY AI WORKFLOW TESTS PASSED.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
