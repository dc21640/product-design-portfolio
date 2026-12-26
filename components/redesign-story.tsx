import Image from 'next/image';
import Link from 'next/link';
import {redesigns} from '@/lib/redesigns';
import type {Project} from '@/lib/site';
export function RedesignStory({slug}:{slug:Project['slug']}){
 const d=redesigns[slug];return <>
 <section className="case-section" id="redesign"><p className="kicker">THE PRODUCT REDESIGN</p><h2>Less setup. A clearer next step.</h2><p><strong>Intended user:</strong> {d.user}</p><p><strong>Design constraints:</strong> {d.constraint}</p><p>{d.choice}</p><ol className="flow-steps">{d.flow.map(f=><li key={f}>{f}</li>)}</ol>
 <div className="case-comparison">{(['before','after'] as const).map(version=><figure key={version}><Image src={`/design-review/${version}/${slug}-1440.png`} width={1440} height={900} sizes="(max-width: 800px) 90vw, 40vw" alt={`${version==='before'?'Earlier':'Redesigned'} ${slug} desktop application`}/><figcaption>{version==='before'?'Before — captured from the original application':'After — captured from the redesigned application'}</figcaption></figure>)}</div>
 </section><section className="case-section" id="decisions"><p className="kicker">DESIGN DECISIONS</p><h2>Make each control earn its place.</h2><h3>Alternative considered</h3><p>{d.alternative}</p><h3>Trade-off</h3><p>{d.tradeoff}</p>
 </section><section className="case-section" id="iteration"><p className="kicker">IMPLEMENTATION ITERATIONS</p><h2>What changed, and why.</h2><div className="iteration-grid">{d.changes.map(c=><article className="iteration-card" key={c.before}><div><small>BEFORE</small><p>{c.before}</p></div><div><small>AFTER</small><p>{c.after}</p></div><footer>{c.why}</footer></article>)}</div>
 <figure className="case-screen"><Image src={`/design-review/after/${slug}-390.png`} width={390} height={844} sizes="390px" style={{maxWidth:390}} alt={`Redesigned ${slug} at a 390-pixel mobile viewport`}/><figcaption>Working mobile interface, captured in the browser.</figcaption></figure>
 </section><section className="case-section" id="validation"><p className="kicker">LEARNING &amp; VALIDATION</p><h2>What implementation taught me.</h2><p>{d.learning}</p><h3>Testing and next steps</h3><p>Automated browser checks cover complete task journeys and responsive layouts. This is engineering verification, not evidence from participant usability studies. No user interviews or measured usability gains are claimed.</p><p>{d.next}</p>{(slug==='muse'||slug==='clarity-ai')&&<Link className="inline-link" href={`/study/${slug}`}>Open the usability study kit ↗</Link>}
 </section></>;
}
