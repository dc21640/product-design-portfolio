import {ProductScreenshot} from './product-screenshot';
import {productScreenshots} from '@/lib/product-screenshots';
import Link from 'next/link';
import {redesigns} from '@/lib/redesigns';
import type {Project} from '@/lib/site';
export function RedesignStory({slug}:{slug:Project['slug']}){
 const titles:Record<Project['slug'],string>={'clarity-ai':'Read the response. Inspect the source.',transitflow:'Keep the trip connected to the map.',muse:'Move from collecting to arranging.',exposure:'Review the whole frame before choosing.'};
 const d=redesigns[slug];return <>
 <section tabIndex={-1} className="case-section" id="redesign"><p className="kicker">The working product</p><h2>{titles[slug]}</h2><p><strong>Intended user:</strong> {d.user}</p><p><strong>Design constraints:</strong> {d.constraint}</p><p>{d.choice}</p><ol className="flow-steps">{d.flow.map(f=><li key={f}>{f}</li>)}</ol>
 <div className="case-comparison">{(['before','after'] as const).map(version=><figure key={version}><ProductScreenshot desktop={version==='after'?productScreenshots[slug].desktop:{src:`/design-review/before/${slug}-1440.png`,width:1440,height:900,alt:`Earlier ${slug} desktop application, preserved historical screenshot`}}/><figcaption>{version==='before'?'Before — captured from the original application':'Current desktop view — captured from the working application'}</figcaption></figure>)}</div>
 </section><section tabIndex={-1} className="case-section" id="decisions"><p className="kicker">Design decisions</p><h2>Decisions and trade-offs</h2><h3>Alternative considered</h3><p>{d.alternative}</p><h3>Trade-off</h3><p>{d.tradeoff}</p>
 </section><section tabIndex={-1} className="case-section" id="iteration"><p className="kicker">Implementation iterations</p><h2>What changed, and why.</h2><div className="iteration-grid">{d.changes.map(c=><article className="iteration-card" key={c.before}><div><small>Before</small><p>{c.before}</p></div><div><small>After</small><p>{c.after}</p></div><footer>{c.why}</footer></article>)}</div>
 <figure className="case-screen"><ProductScreenshot desktop={productScreenshots[slug].mobile} sizes="(max-width: 430px) 90vw, 390px"/><figcaption>Working mobile interface, captured in the browser.</figcaption></figure>
 </section><section tabIndex={-1} className="case-section" id="validation"><p className="kicker">Learning &amp; validation</p><h2>What implementation taught me.</h2><p>{d.learning}</p><h3>Testing and next steps</h3><p>Automated browser checks cover complete task journeys and responsive layouts. This is engineering verification, not evidence from participant usability studies. No user interviews or measured usability gains are claimed.</p><p>{d.next}</p>{(slug==='muse'||slug==='clarity-ai')&&<Link className="inline-link" href={`/study/${slug}`}>Open the usability study kit ↗</Link>}
 </section></>;
}
