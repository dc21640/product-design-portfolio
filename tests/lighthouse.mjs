import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const base=process.env.PORTFOLIO_BASE_URL||'http://127.0.0.1:3000';
fs.mkdirSync('docs/qa',{recursive:true});
const scores=[];
for(const app of ['exposure','muse','transitflow','clarity-ai']){
 const output=`docs/qa/lighthouse-${app}.json`;
 execFileSync(process.execPath,['node_modules/lighthouse/cli/index.js',`${base}/lab/${app}`,'--quiet','--only-categories=performance,accessibility','--output=json',`--output-path=${output}`,'--chrome-flags=--headless --disable-gpu --no-first-run'],{stdio:'inherit',env:process.env});
 const report=JSON.parse(fs.readFileSync(output,'utf8'));
 const result={app,performance:Math.round(report.categories.performance.score*100),accessibility:Math.round(report.categories.accessibility.score*100),LCP:report.audits['largest-contentful-paint'].displayValue,CLS:report.audits['cumulative-layout-shift'].displayValue};scores.push(result);console.log(JSON.stringify(result));
}
fs.writeFileSync('docs/qa/lighthouse-summary.json',JSON.stringify(scores,null,2)+'\n');
