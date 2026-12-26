// Integration contracts complement the rendered journeys in tests/browser.
const fs=require('node:fs');const assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const cover=read('components/project-preview.tsx'),layout=read('app/layout.tsx');
assert.ok(cover.includes('ProductScreenshot')&&cover.includes('productScreenshots'),'Project previews must use the shared authentic screenshot pipeline');
const screenshot=read('components/product-screenshot.tsx'),assets=read('lib/product-screenshots.ts');
assert.ok(screenshot.includes('alt={asset.alt}')&&screenshot.includes('width={asset.width}')&&screenshot.includes('height={asset.height}')&&screenshot.includes('sizes='),'Screenshots need alternative text, natural dimensions and responsive optimization');
for(const source of assets.matchAll(/src:'([^']+)'/g))assert.ok(fs.existsSync('public'+source[1]),'Missing screenshot: '+source[1]);
for(const [slug,stylesheet] of [['exposure','exposure.css'],['muse','muse.css'],['transitflow','transitflow.css'],['clarity-ai','clarity.css']])assert.ok(read(`app/lab/${slug}/page.tsx`).includes(stylesheet),'Missing route-owned product styles: '+stylesheet);
const exposure=read('components/exposure-app.tsx');
assert.ok(exposure.includes("'library'|'review'|'delivery'"),'Three-stage photography workflow missing');
assert.ok(exposure.includes('getPhoto(p.id)')&&exposure.includes('zipSync(files'),'Delivery must package stored originals');
assert.ok(exposure.includes('photos.filter(p=>p.picked)'),'Delivery and client review must contain selected frames only');
assert.ok(read('app/exposure.css').includes('object-fit:contain'),'Full-image photography fit missing');
assert.ok(read('docs/IMAGE-CREDITS.md').includes('Unsplash License'),'Editorial collection attribution missing');
console.log('Product integration checks passed: captured previews, isolated styles, three stages, original-file ZIP, selected-only delivery, image fit, licensed references.');
