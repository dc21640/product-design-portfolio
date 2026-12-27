'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ResearchSource, Evidence } from '@/lib/clarity-engine';
import {exampleSources, exampleQuestions} from '@/lib/clarity-samples';
import {CitationInspector} from '@/components/clarity-citation-inspector';
import {findPassageRange} from '@/lib/clarity-passages';

type Result={mode:'ai'|'evidence';answer:string;evidence:Evidence[];note:string;warning?:string};
type Saved={id:string;question:string;answer:string;mode:string;date:string;result?:Result};
function makeId(){return 'S'+Math.random().toString(36).slice(2,9).toUpperCase();}
export function ClarityLab(){
 const [synthesisAvailable,setSynthesisAvailable]=useState<boolean|null>(null);
 useEffect(()=>{let active=true;fetch('/api/clarity').then(response=>response.ok?response.json():null).then(data=>{if(active)setSynthesisAvailable(data?.synthesisAvailable===true);}).catch(()=>{if(active)setSynthesisAvailable(false);});return()=>{active=false;};},[]);
 const [docs,setDocs]=useState<ResearchSource[]>(exampleSources);
 const [question,setQuestion]=useState('What made verification difficult?');
 const [answer,setAnswer]=useState<Result|null>(null);
 const [activeSource,setActiveSource]=useState('S1');
 const [activeEvidenceIndex,setActiveEvidenceIndex]=useState(0);
 const [inspectionIndex,setInspectionIndex]=useState<number|null>(null);
 const [inspectionRequest,setInspectionRequest]=useState(0);
 const citationTriggerRef=useRef<HTMLButtonElement|null>(null);
 const inspectorId=useId();
 const [saved,setSaved]=useState<Saved[]>([]);
 const [view,setView]=useState<'ask'|'saved'>('ask');
 const [adding,setAdding]=useState(false);
 const [sidebar,setSidebar]=useState(false);
 const [answeredQuestion,setAnsweredQuestion]=useState('');
 const [notice,setNotice]=useState('');
 const questionRef=useRef<HTMLTextAreaElement>(null);
 const libraryButtonRef=useRef<HTMLButtonElement>(null);
 function closeLibrary(){setSidebar(false);requestAnimationFrame(()=>libraryButtonRef.current?.focus());}
 const [draftTitle,setDraftTitle]=useState('');
 const [draftBody,setDraftBody]=useState('');
 const [search,setSearch]=useState('');
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [searchError,setSearchError]=useState('');
 const [loadingMode,setLoadingMode]=useState<'evidence'|'ai'>('evidence');
 const requestRef=useRef<AbortController|null>(null);
 const retryRef=useRef<{question:string;mode:'evidence'|'ai'}|null>(null);
 useEffect(()=>()=>requestRef.current?.abort(),[]);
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
 const isExample=(doc:ResearchSource)=>exampleSources.some(sample=>sample.id===doc.id&&sample.body===doc.body);
 const inspectedEvidence=inspectionIndex!==null?answer?.evidence[inspectionIndex]:undefined;
 const inspectedSource=docs.find(doc=>doc.id===inspectedEvidence?.sourceId);
 const inspectedFictional=inspectedSource?isExample(inspectedSource):!!inspectedEvidence&&exampleSources.some(sample=>sample.id===inspectedEvidence.sourceId&&sample.title===inspectedEvidence.title&&findPassageRange(sample.body,inspectedEvidence.quote));
 const suggested=exampleQuestions.filter(item=>docs.some(doc=>doc.id===item.sourceId&&isExample(doc)));
 const noResults=answer?.mode==='evidence'&&!answer.evidence.length;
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
 async function ask(event?:FormEvent,mode:'evidence'|'ai'='evidence',nextQuestion=question){
  event?.preventDefault();if(loading)return;setView('ask');setSearchError('');setNotice('');retryRef.current=null;
  const query=nextQuestion.trim();
  if(query.length<3){setSearchError(query?'Use at least 3 characters to search your sources.':'Enter a question about the available sources.');questionRef.current?.focus();return;}
  if(!docs.length){setSearchError('Add a text source or load the fictional samples before searching.');return;}
  if(mode==='ai'&&!synthesisAvailable)return;
  setInspectionIndex(null);setQuestion(nextQuestion);setLoading(true);setLoadingMode(mode);setAnswer(null);
  retryRef.current={question:nextQuestion,mode};
  const controller=new AbortController();requestRef.current=controller;
  const timeout=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch('/api/clarity',{method:'POST',signal:controller.signal,headers:{'content-type':'application/json'},body:JSON.stringify({question:query,sources:docs,mode})});
   if(!response.ok){const failure=await response.json().catch(()=>null);throw Error(failure?.error||'Search is temporarily unavailable. Please try again.');}
   const result:Result=await response.json();
   if(!['evidence','ai'].includes(result.mode)||typeof result.answer!=='string'||!Array.isArray(result.evidence))throw Error('The search response could not be read. Please try again.');
   setAnswer(result);setAnsweredQuestion(query);setActiveEvidenceIndex(0);if(result.evidence.length)setActiveSource(result.evidence[0].sourceId);
  }catch(err){setSearchError(controller.signal.aborted?'Search timed out. Your documents are still here; please try again.':err instanceof Error&&err.message!=='Failed to fetch'?err.message:'Could not reach the search service. Check your connection and try again.');}
  finally{clearTimeout(timeout);requestRef.current=null;setLoading(false);}
 }
 function loadSamples(){
  const missing=exampleSources.filter(sample=>!docs.some(doc=>doc.id===sample.id));
  if(docs.length+missing.length>8){setError('Make room in the library before adding the fictional samples. Your existing sources have been kept.');return;}
  setDocs(prev=>[...prev,...missing]);setAnswer(null);setSearchError('');setQuestion(exampleQuestions[0].question);setNotice('Fictional sample documents loaded. Choose an example question to search.');
 }
 function saveCurrent(){if(!answer)return;setSaved(prev=>prev.some(s=>s.question===answeredQuestion&&s.answer===answer.answer)?prev.filter(s=>!(s.question===answeredQuestion&&s.answer===answer.answer)):[{id:makeId(),question:answeredQuestion,answer:answer.answer,mode:answer.mode,result:answer,date:new Date().toLocaleDateString()},...prev].slice(0,30));}
 function inspectSource(id:string,trigger:HTMLButtonElement,index?:number){
  const targetIndex=index??answer?.evidence.findIndex(evidence=>evidence.sourceId===id)??-1;
  if(!answer?.evidence[targetIndex]||answer.evidence[targetIndex].sourceId!==id)return;
  citationTriggerRef.current=trigger;setActiveSource(id);setActiveEvidenceIndex(targetIndex);setSidebar(false);setInspectionIndex(targetIndex);setInspectionRequest(value=>value+1);
 }
 function closeInspection(){
  setInspectionIndex(null);
  requestAnimationFrame(()=>{
   const trigger=citationTriggerRef.current;
   if(trigger?.isConnected){trigger.focus({preventScroll:true});trigger.scrollIntoView({block:'nearest',behavior:'instant'});}
   else resultRef.current?.focus();
  });
 }
 async function copyAnswer(){if(!answer)return;try{await navigator.clipboard.writeText(answer.answer+'\n\n'+answer.evidence.map(e=>`[${e.sourceId}] ${e.title}\n${e.quote}`).join('\n\n'));setNotice('Answer and citations copied.');}catch{setError('Clipboard unavailable. You can select and copy the answer text.');}}
 function highlight(body:string,quote?:string){if(!quote)return body;const range=findPassageRange(body,quote);return !range?body:<>{body.slice(0,range.start)}<mark>{body.slice(range.start,range.end)}</mark>{body.slice(range.end)}</>;}
 function answerText(text:string){return text.split(/(\[[A-Za-z0-9_-]+\])/g).map((part,index)=>{const match=part.match(/^\[([A-Za-z0-9_-]+)\]$/);return match&&answer?.evidence.some(e=>e.sourceId===match[1])?<button className="cp-inline-citation" key={index} type="button" onClick={event=>inspectSource(match[1],event.currentTarget)} aria-controls={inspectorId} aria-expanded={!!inspectedEvidence&&inspectedEvidence.sourceId===match[1]} aria-label={`Inspect supporting source ${match[1]}`}>{part}</button>:part;});}
 function removeSource(id:string){setDocs(prev=>prev.filter(d=>d.id!==id));if(activeSource===id)setActiveSource(docs.find(d=>d.id!==id)?.id||'');setAnswer(null);}
 return <div className={`clarity-product ${sidebar?'has-sidebar':''}`} aria-label="Clarity AI research workspace">
  <header className="cp-top"><strong>✳ Clarity <span>AI</span></strong><button ref={libraryButtonRef} aria-expanded={sidebar} onClick={()=>{setInspectionIndex(null);setSidebar(!sidebar);}}>Research library</button><button className="cp-add" onClick={()=>{setInspectionIndex(null);setSidebar(true);setAdding(true);}}>Add Sources +</button></header>
  <div className="cp-layout"><section className={`cp-work ${inspectedEvidence?'cp-work-inspecting':''}`} aria-label="Research answers">
   {view==='ask'?<><div className="cp-question-heading"><p className="cp-eyebrow">SOURCE-FIRST RESEARCH</p><h2>Find the passage behind the answer.</h2><p>Search the text in your notes and documents. Read matching passages, follow their citations, and save what matters.</p></div>
    <div className="cp-mode-note"><strong>Evidence retrieval comes first.</strong><p>{synthesisAvailable===null?'Checking optional synthesis availability. Evidence search works without an AI model.':synthesisAvailable?'Search returns source excerpts without an AI model. Optional AI synthesis is a separate action after you find evidence.':'AI synthesis is unavailable in this demo environment. Search returns source excerpts; it does not generate an answer.'}</p></div>
    <form className="cp-compose" onSubmit={e=>void ask(e)}><label className="cp-compose-label" htmlFor="clarity-question">Your research question</label><textarea ref={questionRef} id="clarity-question" value={question} onChange={e=>{setQuestion(e.target.value);setSearchError('');}} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();void ask();}}} aria-describedby="cp-search-help" aria-invalid={!!searchError} maxLength={1200} rows={3} placeholder="Ask a question about your sources…"/><div className="cp-compose-footer"><span>{docs.length} sources · {docs.some(isExample)?'Includes fictional samples':'Your collection'}</span><button className="cp-primary" disabled={loading} type="submit">{loading?'Searching…':'Search sources'} ↗</button></div></form>
    <p id="cp-search-help" className="cp-search-help">Search up to 8 text sources · Ctrl/⌘ + Enter to search. Text is sent to this site’s server.</p>
    {!!suggested.length&&<div className="cp-prompt-chips" aria-label="Example questions"><p>Try a question from the fictional samples</p>{suggested.map(item=><button key={item.question} disabled={loading} onClick={()=>void ask(undefined,'evidence',item.question)}>{item.question} <span aria-hidden="true">↗</span></button>)}</div>}
    {!answer&&!loading&&(!searchError||!docs.length)&&<section className="cp-initial" aria-label="Available source collection"><h3>{docs.some(isExample)?'Start with the fictional collection':'Your source collection'}</h3><p>{docs.some(isExample)?'These documents demonstrate the interface. They are invented examples, not interviews, research findings, or published references.':'Search your imported text. Only passages in this collection can be retrieved.'}</p><div className="cp-initial-sources">{docs.map(doc=><button key={doc.id} onClick={()=>{setActiveSource(doc.id);setSidebar(true);}}><strong>[{doc.id}] {doc.title}</strong><span>{isExample(doc)?'Fictional sample document':'Your document'} · Read source ↗</span></button>)}</div>{!docs.length&&<button onClick={loadSamples}>Load fictional samples</button>}</section>}
    {searchError&&<div className="cp-error" role="alert"><p>{searchError}</p>{retryRef.current&&<button disabled={loading} onClick={()=>{const retry=retryRef.current;if(retry)void ask(undefined,retry.mode,retry.question);}}>Try search again</button>}</div>}
    {error&&<p className="cp-error" role="alert">{error}</p>}
    <div className={`cp-inspection-layout ${inspectedEvidence?'is-inspecting':''}`} onKeyDown={event=>{if(event.key==='Escape'&&inspectedEvidence){event.preventDefault();event.stopPropagation();closeInspection();}}}><div className="cp-results" ref={resultRef} tabIndex={-1} aria-live="polite" aria-busy={loading}>{loading?<div className="cp-loading" role="status"><strong>{loadingMode==='ai'?'Generating an AI synthesis…':'Searching your sources…'}</strong><p>{loadingMode==='ai'?'Only matching excerpts are sent to the model. Generated claims still need source verification.':'Looking for matching passages. No AI model is involved in evidence search.'}</p></div>:answer&&<>
     <section className="cp-response" aria-labelledby="cp-response-title"><div className="cp-results-header"><div><p className="cp-eyebrow">{answer.mode==='ai'?'AI-GENERATED SYNTHESIS':'EVIDENCE SEARCH RESPONSE'}</p><h3 id="cp-response-title">{noResults?'No matching evidence found':answeredQuestion}</h3></div></div>
     <p className="cp-answer-notice">{answer.mode==='evidence'?'Evidence search only — no AI model was used for this response.':answer.note}</p>
     {answer.warning&&<p className="cp-error" role="status">{answer.warning}</p>}
     <p className="cp-answer-copy">{answerText(answer.answer)}</p>
     {noResults?<div className="cp-empty-actions"><p>Try words used in a source, choose an example question, or add a relevant document. Nothing has been inferred beyond the collection.</p><button onClick={()=>questionRef.current?.focus()}>Edit question</button><button onClick={()=>setSidebar(true)}>Review sources</button></div>:<div className="cp-answer-actions"><button onClick={copyAnswer}>Copy</button><button onClick={saveCurrent} aria-pressed={savedAnswer}>{savedAnswer?'Saved ✓':'Save answer'}</button><button onClick={()=>{setQuestion('');questionRef.current?.focus();setNotice('Ask another question about the same source collection.');}}>Ask Follow-Up</button>{synthesisAvailable&&answer.mode==='evidence'&&<button onClick={()=>void ask(undefined,'ai',answeredQuestion)}>Generate AI synthesis</button>}</div>}
     {synthesisAvailable&&!noResults&&answer.mode==='evidence'&&<p className="cp-search-help">Optional synthesis sends matching excerpts to Anthropic and generates a response. Verify its claims against the sources.</p>}</section>
     {!!answer.evidence.length&&<section className="cp-evidence-section" aria-labelledby="cp-evidence-title"><h3 id="cp-evidence-title">Supporting evidence <span>({answer.evidence.length} {answer.evidence.length===1?'passage':'passages'})</span></h3><p>Quoted directly from your collection. Open a citation to inspect the passage in its original document.</p>{answer.evidence.map((ev,index)=><article className="cp-evidence-card" key={`${ev.sourceId}-${index}`}><div><strong>{ev.title}</strong><span>{docs.some(doc=>doc.id===ev.sourceId&&isExample(doc))?'Fictional sample':'Your document'}</span></div><blockquote className="cp-quoted-answer">“{ev.quote}”</blockquote><button className="cp-inline-citation" onClick={event=>inspectSource(ev.sourceId,event.currentTarget,index)} aria-controls={inspectorId} aria-expanded={inspectionIndex===index&&!!inspectedEvidence} aria-label={`Inspect supporting source ${ev.sourceId}`}>[{ev.sourceId}] Read original source ↗</button></article>)}</section>}
    </>}</div>
    {inspectedEvidence&&answer&&inspectionIndex!==null&&<CitationInspector focusRequest={inspectionRequest} id={inspectorId} evidence={inspectedEvidence} source={inspectedSource} fictional={inspectedFictional} question={answeredQuestion} mode={answer.mode} index={inspectionIndex} total={answer.evidence.length} onClose={closeInspection} onNavigate={setInspectionIndex}/>}
    </div>
   </>:<section className="cp-saved-view"><div className="cp-results-header"><h2>Saved research</h2><button onClick={()=>setView('ask')}>Ask a question</button></div>{saved.length?saved.map(s=><article key={s.id}><small>{s.mode==='ai'?'AI synthesis':'Evidence search'} · {s.date}</small><h3>{s.question}</h3><p>{s.answer}</p><button onClick={()=>{setQuestion(s.question);setAnsweredQuestion(s.question);setAnswer(s.result??null);setView('ask');}}>Open research</button><button onClick={()=>setSaved(prev=>prev.filter(x=>x.id!==s.id))}>Remove</button></article>):<div className="product-empty"><h3>No saved answers yet</h3><button onClick={()=>setView('ask')}>Ask your first question</button></div>}</section>}
   {notice&&<p className="cp-status" role="status">{notice}</p>}
  </section>
  {sidebar&&<aside ref={sourcePanelRef} tabIndex={-1} className="cp-source-panel" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();closeLibrary();}}} aria-label="Research library"><div className="cp-library-top"><h2>Research library</h2><button onClick={closeLibrary} aria-label="Close research library">×</button></div><nav aria-label="Clarity navigation"><button onClick={()=>setView('ask')} aria-current={view==='ask'?'page':undefined}>Ask</button><button onClick={()=>setView('saved')} aria-current={view==='saved'?'page':undefined}>Saved answers ({saved.length})</button></nav>
  <div className="cp-source-actions"><button onClick={()=>setAdding(!adding)} aria-expanded={adding}>Paste source</button><label className="cp-upload">Import text<input id={sourceInputId} type="file" accept=".txt,.md,.csv,.json,text/plain" multiple disabled={loading} onChange={importFiles}/></label></div>
  {adding&&<form className="cp-add-source" onSubmit={e=>{e.preventDefault();addSource();}}><label htmlFor="cp-title">Source title</label><input id="cp-title" value={draftTitle} maxLength={120} onChange={e=>setDraftTitle(e.target.value)} placeholder="Article notes" required/><label htmlFor="cp-body">Source text</label><textarea id="cp-body" value={draftBody} onChange={e=>setDraftBody(e.target.value)} rows={5} minLength={30} maxLength={30000} placeholder="Paste your notes…" required/><button className="cp-primary" disabled={loading} type="submit">Add source</button></form>}
  {error&&<p className="cp-error" role="alert">{error}</p>}
  <label className="cp-search-label" htmlFor="cp-search">Find a source</label><input id="cp-search" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search sources…"/><div className="cp-source-list">{shown.map(doc=><div className="cp-source" key={doc.id}><button onClick={()=>setActiveSource(doc.id)} aria-pressed={activeSource===doc.id}><strong>{doc.title}</strong><small>{isExample(doc)?'Fictional sample':'Your document'}</small></button><button aria-label={`Remove ${doc.title}`} disabled={loading} onClick={()=>removeSource(doc.id)}>×</button></div>)}{!shown.length&&<p>No sources match. Clear the search or add a source.</p>}</div>
  {current&&<div className="cp-source-excerpt"><h3>{current.title}</h3><p className="cp-source-kind">{isExample(current)?'Fictional sample document — not actual research.':'Your document'}</p>{selectedEvidence&&<div className="cp-matched-excerpt"><strong>Supporting passage</strong><blockquote><mark>{selectedEvidence.quote}</mark></blockquote></div>}<details className="cp-full-source" open={!!selectedEvidence}><summary>Read full source text</summary><p>{highlight(current.body,selectedEvidence?.quote)}</p></details></div>}
  <details className="cp-privacy"><summary>Privacy &amp; source limits</summary><p>Up to eight TXT, MD, CSV or JSON documents, 30 KB each. Paste text from PDFs. Sources and saved answers stay in this browser. Questions and sources are sent to this site’s server for text retrieval. Matching excerpts are sent to Anthropic only when you explicitly choose AI synthesis, if it is available. Evidence search does not use a model. Sample sources are fictional.</p></details>
  </aside>}
  </div>
 </div>;
}
