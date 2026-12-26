// Integration contracts complement the rendered journeys in tests/browser.
const fs=require('node:fs');const assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const cover=read('components/project-preview.tsx'),layout=read('app/layout.tsx');
assert.ok(cover.includes('/design-review/after/')&&cover.includes('alt='),'Project previews must use captured application images with alternative text');
for(const [slug,stylesheet] of [['exposure','exposure.css'],['muse','muse.css'],['transitflow','transitflow.css'],['clarity-ai','clarity.css']])assert.ok(read(`app/lab/${slug}/page.tsx`).includes(stylesheet),'Missing route-owned product styles: '+stylesheet);
const exposure=read('components/exposure-app.tsx');
assert.ok(exposure.includes("'library'|'review'|'delivery'"),'Three-stage photography workflow missing');
assert.ok(exposure.includes('getPhoto(p.id)')&&exposure.includes('zipSync(files'),'Delivery must package stored originals');
assert.ok(exposure.includes('photos.filter(p=>p.picked)'),'Delivery and client review must contain selected frames only');
assert.ok(read('app/exposure.css').includes('object-fit:contain'),'Full-image photography fit missing');
assert.ok(read('docs/IMAGE-CREDITS.md').includes('Unsplash License'),'Editorial collection attribution missing');
console.log('Product integration checks passed: captured previews, isolated styles, three stages, original-file ZIP, selected-only delivery, image fit, licensed references.');
