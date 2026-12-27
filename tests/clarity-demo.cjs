// Run after `npm run build`. Hydrates the real build and calls its real API handler.
// All requests are intercepted from disk: no localhost server or external navigation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,expect}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;
const {GET,POST}=require('../.next/server/app/api/clarity/route.js').routeModule.userland;
const root=path.resolve(__dirname,'..'),notice='Evidence search only — no AI model was used for this response.';
const loadSamples=()=>{const Module=require('node:module'),ts=require('typescript'),m=new Module(__filename);m._compile(ts.transpile(fs.readFileSync(path.join(root,'lib/clarity-samples.ts'),'utf8'),{module:ts.ModuleKind.CommonJS}),__filename);return m.exports;};
const {exampleSources,exampleQuestions}=loadSamples();
const request=(question,mode)=>POST(new Request('https://clarity-review.invalid/api/clarity',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question,sources:exampleSources,...(mode?{mode}:{})})}));
async function apiChecks(){
 const oldKey=process.env.ANTHROPIC_API_KEY,oldModel=process.env.ANTHROPIC_MODEL,originalFetch=global.fetch;let calls=0;
 try{delete process.env.ANTHROPIC_API_KEY;delete process.env.ANTHROPIC_MODEL;assert.equal((await (await GET()).json()).synthesisAvailable,false);
 for(const example of exampleQuestions){const result=await (await request(example.question)).json();assert.equal(result.mode,'evidence');assert.equal(result.note,notice);assert.ok(result.evidence.some(ev=>ev.sourceId===example.sourceId));for(const ev of result.evidence)assert.ok(exampleSources.find(s=>s.id===ev.sourceId)?.body.includes(ev.quote));}
 let result=await (await request('What is the orbital velocity of Neptune?')).json();assert.deepEqual(result.evidence,[]);assert.equal(result.mode,'evidence');
 assert.equal((await request('')).status,400);assert.equal((await request('test','invalid')).status,400);
 result=await (await request(exampleQuestions[0].question,'ai')).json();assert.equal(result.mode,'evidence');assert.equal(result.note,notice);assert.match(result.warning,/not configured/);
 process.env.ANTHROPIC_API_KEY='test-placeholder';process.env.ANTHROPIC_MODEL='test-model';
 assert.equal((await (await GET()).json()).synthesisAvailable,true);
 global.fetch=async()=>{calls++;return Response.json({content:[{type:'text',text:'Verification was difficult [S1].'}]})};
 result=await (await request(exampleQuestions[0].question)).json();assert.equal(result.mode,'evidence');assert.equal(calls,0,'Default search must never invoke a model');
 result=await (await request(exampleQuestions[0].question,'ai')).json();assert.equal(result.mode,'ai');assert.equal(calls,1);
 global.fetch=async()=>Response.json({content:[{type:'text',text:'Unverifiable [MISSING].'}]});result=await (await request(exampleQuestions[0].question,'ai')).json();assert.equal(result.mode,'evidence');assert.equal(result.note,notice);assert.match(result.warning,/citation/);
 global.fetch=async()=>{throw Error('Offline fixture')};result=await (await request(exampleQuestions[0].question,'ai')).json();assert.equal(result.mode,'evidence');assert.equal(result.note,notice);assert.match(result.warning,/unavailable/);
 console.log('PASS Clarity API: grounded examples, no-results, validation, explicit synthesis, configuration and citation/service fallbacks');
 }finally{global.fetch=originalFetch;for(const [key,value] of [['ANTHROPIC_API_KEY',oldKey],['ANTHROPIC_MODEL',oldModel]]){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
}
(async()=>{await apiChecks();const browser=await chromium.launch({channel:'chrome',headless:true});try{for(const width of [375,768,1440]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});let fault='',release;const errors=[];
 await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='clarity-review.invalid')return route.abort();
 if(u.pathname==='/api/clarity'){
  if(route.request().method()==='POST'&&fault==='wait')await new Promise(resolve=>release=resolve);
  if(route.request().method()==='POST'&&fault==='error')return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Search is temporarily unavailable. Your documents are safe; try again.'})});
  const response=route.request().method()==='GET'?await GET():await POST(new Request(u,{method:'POST',headers:{'content-type':'application/json'},body:route.request().postData()}));return route.fulfill({status:response.status,body:await response.text(),contentType:'application/json'});
 }
 let file=u.pathname==='/lab/clarity-ai'?path.join(root,'.next/server/app/lab/clarity-ai.html'):u.pathname.startsWith('/_next/static/')?path.join(root,'.next',u.pathname.replace('/_next/','')):path.join(root,'public',u.pathname);
 if(!fs.existsSync(file)||fs.statSync(file).isDirectory())return route.abort();await route.fulfill({body:fs.readFileSync(file),contentType:file.endsWith('.html')?'text/html':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'application/octet-stream'});
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));const dir=path.resolve(root,process.env.CLARITY_QA_OUTPUT||'docs/qa/clarity-demo/after');fs.mkdirSync(dir,{recursive:true});
 const capture=async state=>{await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(dir,`${state}-${width}.png`),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${state} overflow at ${width}`)};
 await page.goto('https://clarity-review.invalid/lab/clarity-ai');await expect(page.locator('.cp-mode-note')).toContainText('AI synthesis is unavailable');await expect(page.getByRole('button',{name:'Generate AI synthesis'})).toHaveCount(0);await capture('initial');
 const input=page.getByLabel('Your research question',{exact:true}),submit=page.getByRole('button',{name:/^Search sources/});await input.fill('');await submit.click();await expect(page.locator('.cp-work [role=alert]')).toContainText('Enter a question');await expect(input).toBeFocused();await capture('empty-query');
 fault='wait';await page.getByRole('button',{name:/^What made verification difficult/}).click();await expect(page.locator('.cp-loading')).toBeVisible();await expect(page.getByRole('button',{name:/^Searching/})).toBeDisabled();await capture('loading');fault='';release();
 await expect(page.locator('.cp-answer-notice')).toHaveText(notice);await expect(page.locator('.cp-quoted-answer').first()).toContainText('Verification was difficult');await expect(page.locator('.cp-results')).toBeFocused();await capture('response');
 await page.locator('.cp-inline-citation').first().focus();await page.keyboard.press('Enter');await expect(page.locator('.cp-matched-excerpt mark')).toContainText('Verification was difficult');await page.locator('.cp-citation-inspector .cp-full-source summary').click();await expect(page.locator('.cp-citation-inspector .cp-full-source mark')).toBeVisible();await capture('citation');await page.keyboard.press('Escape');await expect(page.locator('.cp-inline-citation').first()).toBeFocused();
 await page.getByRole('button',{name:'Save answer',exact:true}).click();await page.getByRole('button',{name:'Research library',exact:true}).click();await page.getByRole('button',{name:/Saved answers/}).click();await expect(page.locator('.cp-saved-view')).toContainText(exampleQuestions[0].question);await page.getByRole('button',{name:'Open research',exact:true}).click();await page.getByRole('button',{name:'Close research library'}).click();
 await input.fill('What is the orbital velocity of Neptune?');await input.press('Control+Enter');await expect(page.getByRole('heading',{name:'No matching evidence found'})).toBeVisible();await expect(page.locator('.cp-quoted-answer')).toHaveCount(0);await expect(page.locator('.cp-inline-citation')).toHaveCount(0);await expect(page.locator('.cp-answer-notice')).toHaveText(notice);await capture('no-results');
 fault='error';await input.fill(exampleQuestions[0].question);await submit.click();await expect(page.locator('.cp-work [role=alert]')).toContainText('temporarily unavailable');await capture('recoverable-error');fault='';await page.getByRole('button',{name:'Try search again'}).click();await expect(page.locator('.cp-answer-notice')).toHaveText(notice);await expect(page.locator('.cp-work [role=alert]')).toHaveCount(0);
 for(const example of exampleQuestions.slice(1)){await page.getByRole('button',{name:new RegExp('^'+example.question.replace('?','\\?'))}).click();await expect(page.locator('.cp-evidence-card').first()).toContainText(exampleSources.find(s=>s.id===example.sourceId).title);}
 await page.getByRole('button',{name:'Add Sources +',exact:true}).click();await page.getByLabel('Source title',{exact:true}).fill('Personal notes');await page.getByLabel('Source text',{exact:true}).fill('Zinnia flowers bloom in summer and need regular watering. These are personal sample notes for an automated test.');await page.getByRole('button',{name:'Add source',exact:true}).click();await page.getByRole('button',{name:'Close research library'}).click();await input.fill('When do zinnia flowers bloom?');await input.press('Control+Enter');await expect(page.locator('.cp-evidence-card').first()).toContainText('Personal notes');await expect(page.locator('.cp-evidence-card').first()).toContainText('Your document');
 const axe=await new AxeBuilder({page}).include('.clarity-product').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);assert.deepEqual(errors,[]);
 await page.reload();await page.getByRole('button',{name:'Research library',exact:true}).click();await expect(page.locator('.cp-source-list')).toContainText('Personal notes');
 await page.evaluate(()=>localStorage.setItem('clarity-sources-v1','[]'));await page.reload();await expect(page.getByRole('button',{name:'Load fictional samples'})).toBeVisible();await page.getByRole('button',{name:/^Search sources/}).click();await expect(page.locator('.cp-work [role=alert]')).toContainText('Add a text source');await capture('empty-collection');await page.getByRole('button',{name:'Load fictional samples'}).click();await page.getByRole('button',{name:/^What made verification difficult/}).click();await expect(page.locator('.cp-answer-notice')).toHaveText(notice);
 console.log(`PASS ${width}px Clarity: immediate examples, keyboard, empty/loading/no-results/error recovery, citations, saving, custom sources, persistence, overflow and accessibility`);await context.close();
 } }finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
