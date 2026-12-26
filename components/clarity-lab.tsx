'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ResearchSource, Evidence } from '@/lib/clarity-engine';

type Result={mode:'ai'|'evidence';answer:string;evidence:Evidence[];note:string};
type Saved={id:string;question:string;answer:string;mode:string;date:string;result?:Result};
const examples: ResearchSource[]=[
 {id:'S1',title:'Interview field notes · sample',body:'Verification was difficult: a student described switching between three tabs while verifying information for an assignment. They were unsure which sentence in an AI response came from which source. The participant wanted a way to keep the supporting passage visible while reading the answer, with a clear citation. This is a fictional sample prepared solely for an interface demonstration.'},
 {id:'S2',title:'Research principles · sample',body:'Interview recent task behavior rather than hypothetical product preferences. Keep observation and assumption separate. Use evidence directly beside each research claim. When a conclusion is uncertain, label it as a hypothesis. This is illustrative sample content, not a published reference.'},
 {id:'S3',title:'Information architecture · sample',body:'Make it simple to return to the original document without losing the research question. Source previews should preserve the selected citation and keep important passages easy to scan. This is illustrative sample content, not a published reference.'},
];
const suggested=['What made verification difficult?', 'How should a citation work?', 'What should we test with students?'];
function makeId(){return 'S'+Math.random().toString(36).slice(2,9).toUpperCase();}
export function ClarityLab(){
 const [docs,setDocs]=useState<ResearchSource[]>(examples);
 const [question,setQuestion]=useState('What made verification difficult?');
 const [answer,setAnswer]=useState<Result|null>(null);
 const [activeSource,setActiveSource]=useState('S1');
 const [activeEvidenceIndex,setActiveEvidenceIndex]=useState(0);
 const [saved,setSaved]=useState<Saved[]>([]);
 const [view,setView]=useState<'ask'|'saved'>('ask');
 const [adding,setAdding]=useState(false);
 const [sidebar,setSidebar]=useState(false);
 const [evidenceOpen,setEvidenceOpen]=useState(false);
 const [answeredQuestion,setAnsweredQuestion]=useState('');
 const [notice,setNotice]=useState('');
 const questionRef=useRef<HTMLTextAreaElement>(null);
 const [draftTitle,setDraftTitle]=useState('');
 const [draftBody,setDraftBody]=useState('');
 const [search,setSearch]=useState('');
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [loaded,setLoaded]=useState(false);
 const resultRef=useRef<HTMLDivElement>(null);
 const sourcePanelRef=useRef<HTMLElement>(null);
 const sourceInputId=useId();
 useEffect(()=>{
   try{
    const storedDocs=localStorage.getItem('clarity-sources-v1');
    const storedSaved=localStorage.getItem('clarity-saved-v1');
    if(storedDocs){ const value=JSON.parse(storedDocs); if(Array.isArray(value)&&value.length<=8&&value.every(d=>typeof d.id==='string'&&typeof d.body==='string'&&typeof d.title==='string'))setDocs(value); }
    if(storedSaved){const value=JSON.parse(storedSaved);if(Array.isArray(value))setSaved(value.slice(0,30));}
   }catch{/* Keep starter examples if storage is unavailable. */}
   setLoaded(true);
 },[]);
 useEffect(()=>{if(loaded){try{localStorage.setItem('clarity-sources-v1',JSON.stringify(docs));}catch{setError('Browser storage is full. Documents may not persist after refresh.');}}},[docs,loaded]);
 useEffect(()=>{if(loaded){try{localStorage.setItem('clarity-saved-v1',JSON.stringify(saved));}catch{/* Storage may be unavailable. */}}},[saved,loaded]);
 useEffect(()=>{if(answer)resultRef.current?.focus();},[answer]);
 useEffect(()=>{if(sidebar){sourcePanelRef.current?.focus();if(window.innerWidth<=768)sourcePanelRef.current?.scrollIntoView({block:'start',behavior:'instant'});}},[sidebar]);
 const current=docs.find(d=>d.id===activeSource)||docs[0];
 const selectedEvidence=answer?.evidence[activeEvidenceIndex]?.sourceId===activeSource?answer?.evidence[activeEvidenceIndex]:answer?.evidence.find(e=>e.sourceId===activeSource);
 const isExample=(doc:ResearchSource)=>doc.title.endsWith('· sample');
 const shown=docs.filter(d=>(d.title+' '+d.body).toLowerCase().includes(search.toLowerCase()));
 const savedAnswer=!!answer&&saved.some(s=>s.question===answeredQuestion&&s.answer===answer.answer);
 function addSource(){
  setError('');
  if(docs.length>=8) return setError('You can keep up to 8 sources. Remove one to add another.');
  if(!draftTitle.trim()||draftBody.trim().length<30||draftBody.length>30000) return setError('Add a title and 30–30,000 characters of text.');
  const id=makeId();setDocs(prev=>[...prev,{id,title:draftTitle.trim().slice(0,120),body:draftBody.trim()}]);setActiveSource(id);setDraftTitle('');setDraftBody('');setAdding(false);setNotice('Source added. Ask a question to search it.');setAnswer(null);
 }
 async function importFiles(event:ChangeEvent<HTMLInputElement>){
  setError('');const files=Array.from(event.target.files||[]);
  if(files.length+docs.length>8){setError('The maximum is 8 sources. Remove some or choose fewer files.');event.target.value='';return;}
  const newDocs:ResearchSource[]=[];
  for(const file of files){
   if(!/\.(txt|md|csv|json)$/i.test(file.name)){setError('Import TXT, MD, CSV and JSON files. Paste PDF text into a source for now.');continue;}
   if(file.size>30000){setError('Each text file must be under 30 KB each.');continue;}
   const body=await file.text();
   if(body.trim().length>=30){newDocs.push({id:makeId(),title:file.name.slice(0,120),body:body.trim()});}else setError('A selected file was too short.');
  }
  if(newDocs.length){setDocs(prev=>[...prev,...newDocs]);setActiveSource(newDocs[0].id);setAnswer(null);}
  event.target.value='';
 }
 async function ask(event?:FormEvent){event?.preventDefault();setView('ask');setError('');if(!question.trim()||docs.length===0){setError('Enter a question and add at least one source.');return;}
  setLoading(true);setAnswer(null);
  try{
   const response=await fetch('/api/clarity',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question:question.trim(),sources:docs})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Could not answer this question.');
   setAnswer(result);setAnsweredQuestion(question.trim());setActiveEvidenceIndex(0);if(result.evidence?.length)setActiveSource(result.evidence[0].sourceId);
  }catch(err){setError(err instanceof Error?err.message:'Something went wrong. Try again.');}
  finally{setLoading(false);}
 }
 function saveCurrent(){if(!answer)return;setSaved(prev=>prev.some(s=>s.question===answeredQuestion&&s.answer===answer.answer)?prev.filter(s=>!(s.question===answeredQuestion&&s.answer===answer.answer)):[{id:makeId(),question:answeredQuestion,answer:answer.answer,mode:answer.mode,result:answer,date:new Date().toLocaleDateString()},...prev].slice(0,30));}
 function inspectSource(id:string,index?:number){setActiveSource(id);setActiveEvidenceIndex(index??answer?.evidence.findIndex(e=>e.sourceId===id)??0);setSidebar(true);setEvidenceOpen(true);requestAnimationFrame(()=>sourcePanelRef.current?.focus());}
 async function copyAnswer(){if(!answer)return;try{await navigator.clipboard.writeText(answer.answer+'\n\n'+answer.evidence.map(e=>`[${e.sourceId}] ${e.title}\n${e.quote}`).join('\n\n'));setNotice('Answer and citations copied.');}catch{setError('Clipboard unavailable. You can select and copy the answer text.');}}
 function highlight(body:string,quote?:string){if(!quote)return body;const index=body.indexOf(quote);return index<0?body:<>{body.slice(0,index)}<mark>{quote}</mark>{body.slice(index+quote.length)}</>;}
 function answerText(text:string){return text.split(/(\[[A-Za-z0-9_-]+\])/g).map((part,index)=>{const match=part.match(/^\[([A-Za-z0-9_-]+)\]$/);return match&&answer?.evidence.some(e=>e.sourceId===match[1])?<button className="cp-inline-citation" key={index} type="button" onClick={()=>inspectSource(match[1])} aria-label={`Inspect supporting source ${match[1]}`}>{part}</button>:part;});}
 function removeSource(id:string){setDocs(prev=>prev.filter(d=>d.id!==id));if(activeSource===id)setActiveSource(docs.find(d=>d.id!==id)?.id||'');setAnswer(null);}
 return <div className={`clarity-product ${sidebar?'has-sidebar':''}`} aria-label="Clarity AI research workspace">
  <header className="cp-top"><strong>✳ Clarity <span>AI</span></strong><button aria-expanded={sidebar} onClick={()=>setSidebar(!sidebar)}>Research library</button><button className="cp-add" onClick={()=>{setSidebar(true);setAdding(true);}}>Add Sources +</button></header>
  <div className="cp-layout"><section className="cp-work" aria-label="Research answers">
   {view==='ask'?<><div className="cp-question-heading"><h2>What would you like to understand?</h2><p>Explore your notes. Keep the evidence close.</p></div>
    <form className="cp-compose" onSubmit={ask}><label className="sr-only" htmlFor="clarity-question">Your research question</label><textarea ref={questionRef} id="clarity-question" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={1200} rows={3} placeholder="Ask a question about your sources…"/><div className="cp-compose-footer"><span>{docs.length} sources · {docs.some(isExample)?'Includes fictional samples':'Your collection'}</span><button className="cp-primary" disabled={loading||!question.trim()||!docs.length} type="submit">{loading?'Searching…':'Ask question'} ↗</button></div></form>
    {!answer&&<div className="cp-prompt-chips" aria-label="Example questions">{suggested.map(p=><button key={p} onClick={()=>{setQuestion(p);questionRef.current?.focus();}}>{p} ↗</button>)}</div>}
    {error&&<p className="cp-error" role="alert">{error}</p>}
    <div className="cp-results" ref={resultRef} tabIndex={-1} aria-live="polite" aria-busy={loading}>{loading?<p>Finding relevant passages in your sources…</p>:answer&&<><div className="cp-results-header"><h3>{answeredQuestion}</h3><span>{answer.mode==='ai'?'AI synthesis':'Evidence search'}</span></div><p className="cp-answer-copy">{answerText(answer.answer)}</p>{answer.mode==='evidence'&&answer.evidence.map((ev,index)=><p className="cp-quoted-answer" key={index}>“{ev.quote}” <button className="cp-inline-citation" onClick={()=>inspectSource(ev.sourceId,index)} aria-label={`Inspect supporting source ${ev.sourceId}`}>[{ev.sourceId}]</button></p>)}<p className="cp-answer-notice">{answer.note}</p><div className="cp-answer-actions"><button onClick={copyAnswer}>Copy</button><button onClick={saveCurrent} aria-pressed={savedAnswer}>{savedAnswer?'Saved ✓':'Save answer'}</button><button onClick={()=>{setQuestion('');questionRef.current?.focus();setNotice('Ask another question about the same source collection.');}}>Ask Follow-Up</button></div><details className="cp-evidence" open={evidenceOpen} onToggle={e=>setEvidenceOpen(e.currentTarget.open)}><summary>Supporting evidence ({answer.evidence.length})</summary>{answer.evidence.map((ev,index)=><button key={index} onClick={()=>inspectSource(ev.sourceId,index)}><strong>[{ev.sourceId}] {ev.title}</strong><span>{ev.quote.slice(0,150)}…</span></button>)}</details></>}</div>
   </>:<section className="cp-saved-view"><div className="cp-results-header"><h2>Saved research</h2><button onClick={()=>setView('ask')}>Ask a question</button></div>{saved.length?saved.map(s=><article key={s.id}><small>{s.mode==='ai'?'AI synthesis':'Evidence search'} · {s.date}</small><h3>{s.question}</h3><p>{s.answer}</p><button onClick={()=>{setQuestion(s.question);setAnsweredQuestion(s.question);setAnswer(s.result??null);setView('ask');}}>Open research</button><button onClick={()=>setSaved(prev=>prev.filter(x=>x.id!==s.id))}>Remove</button></article>):<div className="product-empty"><h3>No saved answers yet</h3><button onClick={()=>setView('ask')}>Ask your first question</button></div>}</section>}
   {notice&&<p className="cp-status" role="status">{notice}</p>}
  </section>
  {sidebar&&<aside ref={sourcePanelRef} tabIndex={-1} className="cp-source-panel" aria-label="Research library"><div className="cp-library-top"><h2>Research library</h2><button onClick={()=>setSidebar(false)} aria-label="Close research library">×</button></div><nav aria-label="Clarity navigation"><button onClick={()=>setView('ask')} aria-current={view==='ask'?'page':undefined}>Ask</button><button onClick={()=>setView('saved')} aria-current={view==='saved'?'page':undefined}>Saved answers ({saved.length})</button></nav>
  <div className="cp-source-actions"><button onClick={()=>setAdding(!adding)} aria-expanded={adding}>Paste source</button><label className="cp-upload">Import text<input id={sourceInputId} type="file" accept=".txt,.md,.csv,.json,text/plain" multiple onChange={importFiles}/></label></div>
  {adding&&<form className="cp-add-source" onSubmit={e=>{e.preventDefault();addSource();}}><label htmlFor="cp-title">Source title</label><input id="cp-title" value={draftTitle} maxLength={120} onChange={e=>setDraftTitle(e.target.value)} placeholder="Article notes" required/><label htmlFor="cp-body">Source text</label><textarea id="cp-body" value={draftBody} onChange={e=>setDraftBody(e.target.value)} rows={5} minLength={30} maxLength={30000} placeholder="Paste your notes…" required/><button className="cp-primary" type="submit">Add source</button></form>}
  {error&&<p className="cp-error" role="alert">{error}</p>}
  <label className="cp-search-label" htmlFor="cp-search">Find a source</label><input id="cp-search" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search sources…"/><div className="cp-source-list">{shown.map(doc=><div className="cp-source" key={doc.id}><button onClick={()=>setActiveSource(doc.id)} aria-pressed={activeSource===doc.id}><strong>{doc.title}</strong><small>{isExample(doc)?'Fictional sample':'Your document'}</small></button><button aria-label={`Remove ${doc.title}`} onClick={()=>removeSource(doc.id)}>×</button></div>)}{!shown.length&&<p>No sources match. Clear the search or add a source.</p>}</div>
  {current&&<div className="cp-source-excerpt"><h3>{current.title}</h3>{selectedEvidence&&<div className="cp-matched-excerpt"><strong>Supporting passage</strong><blockquote><mark>{selectedEvidence.quote}</mark></blockquote></div>}<details className="cp-full-source" open={!!selectedEvidence}><summary>Read full source text</summary><p>{highlight(current.body,selectedEvidence?.quote)}</p></details></div>}
  <details className="cp-privacy"><summary>Privacy &amp; source limits</summary><p>Up to eight TXT, MD, CSV or JSON documents, 30 KB each. Paste text from PDFs. Sources and saved answers stay in this browser. Questions and sources are sent to this site’s server; when AI synthesis is configured, matching excerpts are sent to Anthropic. Without it, you get quoted evidence search. Sample sources are fictional.</p></details>
  </aside>}
  </div>
 </div>;
}
