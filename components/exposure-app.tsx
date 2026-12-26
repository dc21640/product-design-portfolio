'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { zipSync, strToU8 } from 'fflate';
import { Photo, seedPhotos } from '@/lib/creative-data';
import { deletePhoto, getPhoto, putPhoto } from '@/lib/photo-vault';

type Mode='library'|'review'|'delivery';
type Filter='all'|'picked'|'unrated'|'approved'|'changes';
const KEY='exposure-studio-v1';
const id=()=>crypto.randomUUID?.()??`${Date.now()}-${Math.random()}`;
const escapeCsv=(v:string|number)=>`"${String(v).replace(/"/g,'""')}"`;
const download=(content:Blob,name:string)=>{
 const url=URL.createObjectURL(content);const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};

export function ExposureApp(){
 const [photos,setPhotos]=useState<Photo[]>(seedPhotos);
 const [mode,setMode]=useState<Mode>('library');
 const [filter,setFilter]=useState<Filter>('all');
 const [thumbSize,setThumbSize]=useState(360);
 const [fit,setFit]=useState<'contain'|'cover'>('contain');
 const [zoom,setZoom]=useState(1);
 const [reviewSelected,setReviewSelected]=useState(false);
 const [proofing,setProofing]=useState(false);
 const [info,setInfo]=useState(false);
 const touchX=useRef(0);
 const reviewRef=useRef<HTMLElement>(null);
 const [sort,setSort]=useState<'original'|'rating'|'name'>('original');
 const [search,setSearch]=useState('');
 const [activeId,setActiveId]=useState(seedPhotos[0].id);
 const [notice,setNotice]=useState('');
 const [ready,setReady]=useState(false);
 const [working,setWorking]=useState(false);
 const uploader=useRef<HTMLInputElement>(null);
 const blobUrls=useRef<string[]>([]);
 const active=mode==='review'&&reviewSelected?(photos.find(p=>p.id===activeId&&p.picked)??photos.find(p=>p.picked)):(photos.find(p=>p.id===activeId)??photos[0]);
 const counts=useMemo(()=>({total:photos.length,picks:photos.filter(p=>p.picked).length,reviewed:photos.filter(p=>p.rating>0).length,approved:photos.filter(p=>p.review==='approved').length}),[photos]);
 const visible=useMemo(()=>photos.filter(p=>{
  if(filter==='picked'&&!p.picked)return false;
  if(filter==='unrated'&&p.rating!==0)return false;
  if(filter==='approved'&&p.review!=='approved')return false;
  if(filter==='changes'&&p.review!=='revisions')return false;
  return `${p.name} ${p.caption}`.toLowerCase().includes(search.toLowerCase().trim());
 }).sort((a,b)=>sort==='rating'?b.rating-a.rating:sort==='name'?a.name.localeCompare(b.name):0),[photos,filter,search,sort]);
 const focusPhotos=reviewSelected?photos.filter(p=>p.picked):(visible.length?visible:photos);

 useEffect(()=>{
  let canceled=false;
  (async()=>{
   let restored:Photo[]=seedPhotos;
   try{const saved=localStorage.getItem(KEY);if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed)&&parsed.length){restored=parsed as Photo[];}}}catch{}
   const oldSamples=restored.some(p=>p.source==='demo'&&!p.src.startsWith('/editorial/'));
   if(oldSamples){restored=[...restored.filter(p=>p.source==='upload'),...seedPhotos];if(!canceled)setNotice('Sample collection refreshed. Your original uploads are unchanged.');}
   const results=await Promise.all(restored.map(async p=>{
     if(p.source==='demo')return p;
     try{const blob=await getPhoto(p.id);if(blob){const url=URL.createObjectURL(blob);blobUrls.current.push(url);return {...p,src:url};}}catch{}
     return null;
   }));
   if(!canceled){const available=results.filter((p):p is Photo=>!!p);setPhotos(available);setReady(true);}
  })();
  return()=>{canceled=true;blobUrls.current.forEach(u=>URL.revokeObjectURL(u));blobUrls.current=[];};
 },[]);
 useEffect(()=>{
  if(!ready)return;
  try{localStorage.setItem(KEY,JSON.stringify(photos.map(p=>p.source==='upload'?{...p,src:''}:p)));}catch{setNotice('Your browser could not save image metadata. Export your selection to keep a record.');}
 },[photos,ready]);
 useEffect(()=>{if(!photos.some(p=>p.id===activeId)&&photos[0])setActiveId(photos[0].id);},[photos,activeId]);
 const mutate=useCallback((pId:string,changes:Partial<Photo>)=>setPhotos(prev=>prev.map(p=>p.id===pId?{...p,...changes}:p)),[]);
 const shift=(step:number)=>{const arr=focusPhotos;if(!arr.length)return;const i=arr.findIndex(p=>p.id===active?.id);setActiveId(arr[(i+step+arr.length)%arr.length]?.id??activeId);};
 useEffect(()=>{
  if(mode!=='review')return;
  const key=(e:KeyboardEvent)=>{
   const el=e.target as HTMLElement|null;
   if(el&&['INPUT','TEXTAREA','SELECT'].includes(el.tagName))return;
   if(e.key==='Escape'){setMode('library');setZoom(1);}
   if(e.key==='ArrowRight'){e.preventDefault();shift(1);}
   if(e.key==='ArrowLeft'){e.preventDefault();shift(-1);}
   if(mode==='review'&&active){
    if(/^[1-5]$/.test(e.key)){e.preventDefault();mutate(active.id,{rating:Number(e.key)});}
    if(['p','f'].includes(e.key.toLowerCase())){e.preventDefault();mutate(active.id,{picked:!active.picked});}
   }
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[mode,activeId,active?.rating,active?.picked,photos,filter,search,sort]);
 useEffect(()=>{
  if(mode!=='review')return;
  const previous=document.activeElement as HTMLElement|null;const scroll=document.body.style.overflow;document.body.style.overflow='hidden';
  const controls=()=>Array.from(reviewRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),textarea')??[]).filter(e=>e.getClientRects().length);
  controls()[0]?.focus();const trap=(e:KeyboardEvent)=>{if(e.key!=='Tab')return;const items=controls(),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}};
  window.addEventListener('keydown',trap);return()=>{document.body.style.overflow=scroll;window.removeEventListener('keydown',trap);previous?.focus();};
 },[mode]);
 const startReview=(selectedOnly=false)=>{const list=selectedOnly?photos.filter(p=>p.picked):visible;if(!list.length)return;setReviewSelected(selectedOnly);setActiveId(list[0].id);setZoom(1);setMode('review');};
 const doImport=async(files:FileList|null)=>{
  if(!files?.length)return;
  const allowed=Array.from(files).filter(f=>f.type.startsWith('image/')).slice(0,40);
  if(!allowed.length){setNotice('Choose JPG, PNG, WebP, AVIF or GIF photographs.');return;}
  if(allowed.some(f=>f.size>24*1024*1024)){setNotice('Import JPG, PNG or WebP images under 24 MB each.');return;}
  setWorking(true);
  const imported:Photo[]=[];
  try{
   for(const file of allowed){const bitmap=await createImageBitmap(file);const width=bitmap.width,height=bitmap.height;bitmap.close();const pId=id();await putPhoto(pId,file);const url=URL.createObjectURL(file);blobUrls.current.push(url);
    imported.push({id:pId,name:file.name,src:url,source:'upload',width,height,rating:0,picked:false,review:'pending',caption:file.name.replace(/\.[^.]+$/,'').replace(/[-_]/g,' '),comment:''});
   }
   setPhotos(prev=>[...imported,...prev]);setActiveId(imported[0]?.id??activeId);setFilter('all');setSearch('');setMode('library');setNotice(`${imported.length} photo${imported.length===1?'':'s'} imported into your local workspace.`);
  }catch{setNotice('The browser could not store all those images. Try fewer or smaller files.');}
  finally{setWorking(false);if(uploader.current)uploader.current.value='';}
 };
 const removeImported=async()=>{
  if(!active||active.source!=='upload')return;
  if(!window.confirm(`Remove ${active.name} from this browser workspace?`))return;
  setWorking(true);
  try{await deletePhoto(active.id);blobUrls.current=blobUrls.current.filter(url=>url!==active.src);URL.revokeObjectURL(active.src);setPhotos(prev=>prev.filter(p=>p.id!==active.id));setNotice('Imported photo removed from local storage.');}
  catch{setNotice('Could not remove this image from browser storage.');}
  finally{setWorking(false);}
 };
 const resetSession=async()=>{
  if(!window.confirm('Reset ratings, selections and uploaded images to the demo state? This cannot be undone.'))return;
  setWorking(true);try{await Promise.all(photos.filter(p=>p.source==='upload').map(p=>deletePhoto(p.id)));localStorage.removeItem(KEY);setPhotos(seedPhotos);setActiveId(seedPhotos[0].id);setFilter('all');setSearch('');setMode('library');setNotice('Demo workspace restored.');}catch{setNotice('Could not fully reset local image storage.');}finally{setWorking(false);}
 };
 const manifest=()=>[
  ['file','caption','rating','selected','client_decision','client_note'].map(escapeCsv).join(','),
  ...photos.map(p=>[p.name,p.caption,p.rating,p.picked?'yes':'no',p.review,p.comment].map(escapeCsv).join(','))
 ].join('\r\n');
 const exportCsv=()=>download(new Blob([manifest()],{type:'text/csv;charset=utf-8'}),'exposure-review-manifest.csv');
 const exportPicks=async()=>{
  const picks=photos.filter(p=>p.picked);if(!picks.length)return;
  setWorking(true);setNotice('Preparing selected images…');
  try{
   const files:Record<string,Uint8Array>={'manifest.csv':strToU8(manifest()),'READ_ME.txt':strToU8('EXPOSURE — LOCAL DELIVERY PACKAGE\nSelected image files and the full local review manifest. Demo sample imagery is not client work. Uploaded images remain private to this browser until you export them.\n')};
   for(let i=0;i<picks.length;i++){
    const p=picks[i];const blob=p.source==='upload'?await getPhoto(p.id):await fetch(p.src).then(r=>{if(!r.ok)throw new Error('Could not load demo asset.');return r.blob();});
    if(!blob)throw new Error(`Missing local file for ${p.name}`);
    const ext=p.name.split('.').pop()?.replace(/[^a-z0-9]/gi,'').toLowerCase()||'jpg';
    const fileName=`selected/${String(i+1).padStart(2,'0')}-${p.name.replace(/[^a-zA-Z0-9_.-]/g,'_')}`;
    files[fileName.endsWith(`.${ext}`)?fileName:`${fileName}.${ext}`]=new Uint8Array(await blob.arrayBuffer());
   }
   const zip=zipSync(files,{level:2});download(new Blob([new Uint8Array(zip)],{type:'application/zip'}),'exposure-selected-photos.zip');setNotice(`${picks.length} selected image${picks.length===1?'':'s'} packaged for download.`);
  }catch(e){setNotice(e instanceof Error?e.message:'Export failed. Please try again.');}
  finally{setWorking(false);}
 };
 return <div className="xp-app" aria-label="Exposure photography workspace" aria-busy={working}>
  <header className="xp-header"><strong className="xp-wordmark">exposure<span>.</span></strong><span className="xp-collection">Street studies <small>Sample collection</small></span><span className="xp-count">{counts.picks} selected</span><button className="xp-primary" onClick={()=>uploader.current?.click()} disabled={working}>{working?'Working…':'Import Photos'}</button></header>
  <input className="sr-only" type="file" ref={uploader} accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple aria-label="Import photos" onChange={e=>void doImport(e.target.files)}/>
  <nav className="xp-nav" aria-label="Exposure stages">{(['library','review','delivery'] as const).map(stage=><button key={stage} aria-current={mode===stage?'page':undefined} onClick={()=>{if(stage==='review')startReview();else setMode(stage);}}>{stage[0].toUpperCase()+stage.slice(1)}{stage==='delivery'&&counts.picks>0?` (${counts.picks})`:''}</button>)}<details className="product-menu"><summary>More</summary><div><button onClick={exportCsv}>Download review notes (CSV)</button><button onClick={()=>void resetSession()} disabled={working}>Restore sample collection</button><p>Original uploads stay in this browser. Client approvals are a private preview, without sharing or accounts. Sample street photography by Shimon Aoki and ayumi kubo on Unsplash; not Daven’s work.</p><a href="/docs/image-credits.txt" target="_blank" rel="noopener noreferrer">Image credits ↗</a></div></details></nav>
  {notice&&<div className="xp-status" role="status"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Dismiss message">×</button></div>}
  {!ready&&<p className="xp-status" role="status">Restoring your collection…</p>}
  {mode==='library'&&<>
   <div className="xp-toolbar"><div className="xp-filters" role="group" aria-label="Filter photographs">{([['all','All Photos'],['picked','Favorites'],['approved','Approved']] as const).map(([value,label])=><button key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div><button className="xp-primary" onClick={()=>startReview(true)} disabled={!counts.picks}>Review Selected</button></div>
   <details className="xp-view-options"><summary>View options · {visible.length} photos</summary><div className="xp-view-controls"><label className="xp-search"><span className="sr-only">Search photos</span><input type="search" placeholder="Search photos" value={search} onChange={e=>setSearch(e.target.value)}/></label><label>Thumbnail size <input type="range" min="160" max="360" step="40" value={thumbSize} onChange={e=>setThumbSize(Number(e.target.value))}/></label><label>Display <select aria-label="Photo display" value={fit} onChange={e=>setFit(e.target.value as typeof fit)}><option value="contain">Fit</option><option value="cover">Fill</option></select></label><label>Filter <select aria-label="Advanced photo filter" value={filter} onChange={e=>setFilter(e.target.value as Filter)}><option value="all">All Photos</option><option value="picked">Favorites</option><option value="unrated">Not rated</option><option value="approved">Approved</option><option value="changes">Needs changes</option></select></label><label>Sort <select value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="original">Import order</option><option value="rating">Rating</option><option value="name">Name</option></select></label><button onClick={()=>{const ids=new Set(visible.map(p=>p.id));setPhotos(prev=>prev.map(p=>ids.has(p.id)?{...p,picked:!visible.every(v=>v.picked)}:p));}} disabled={!visible.length}>{visible.length&&visible.every(p=>p.picked)?'Deselect visible':'Select visible'}</button></div></details>
   {visible.length?<div className="xp-grid" style={{'--thumb-size':`${thumbSize}px`} as React.CSSProperties}>{visible.map((p,i)=><article className={`xp-photo ${p.picked?'is-selected':''}`} key={p.id}><button className="xp-photo-open" onClick={()=>{setReviewSelected(false);setActiveId(p.id);setZoom(1);setMode('review');}} aria-label={`Review ${p.name}`}><Image src={p.src} width={p.width??1400} height={p.height??933} alt={p.caption||p.name} sizes="(max-width: 1199px) 50vw, 33vw" priority={i<2} style={{objectFit:fit}}/></button><div className="xp-photo-caption"><span>{p.name}<small>{p.rating?'★'.repeat(p.rating):p.review==='approved'?'Approved':''}</small></span><button className="xp-favorite" aria-label={`Favorite ${p.name}`} aria-pressed={p.picked} onClick={()=>mutate(p.id,{picked:!p.picked})}>{p.picked?'♥':'♡'}</button></div></article>)}</div>:<div className="product-empty"><h2>No matching photos</h2><p>Change your filters or bring in a new collection.</p><button onClick={()=>{setFilter('all');setSearch('');}}>Show all photos</button></div>}
  </>}
  {mode==='delivery'&&<section className="xp-delivery"><div className="xp-delivery-title"><div><h2>Your final selection</h2><p>{counts.picks} selected photograph{counts.picks===1?'':'s'} · original image files</p></div><button className="xp-primary" onClick={()=>void exportPicks()} disabled={!counts.picks||working}>{working?'Preparing download…':'Download Selected Photos'}</button></div>
   {counts.picks?<><div className="xp-grid">{photos.filter(p=>p.picked).map(p=><article className="xp-photo" key={p.id}><img src={p.src} width={p.width} height={p.height} alt={p.caption} loading="lazy"/><div className="xp-photo-caption"><span>{p.name}</span><button onClick={()=>mutate(p.id,{picked:false})} aria-label={`Remove ${p.name} from delivery`}>Remove</button></div></article>)}</div><details className="xp-proof" open={proofing} onToggle={e=>setProofing(e.currentTarget.open)}><summary>Client review preview</summary><p>Approvals and feedback stay in this browser. No link is shared and no client is notified.</p>{photos.filter(p=>p.picked).map(p=><article className="xp-proof-row" key={p.id}><img src={p.src} width={p.width} height={p.height} alt={p.caption}/><div><strong>{p.name}</strong><div className="xp-proof-actions"><button aria-pressed={p.review==='approved'} onClick={()=>mutate(p.id,{review:'approved'})}>Approve</button><button aria-pressed={p.review==='revisions'} onClick={()=>mutate(p.id,{review:'revisions'})}>Request changes</button><button onClick={()=>mutate(p.id,{review:'pending'})}>Clear decision</button></div><label>Feedback for {p.name}<textarea rows={2} value={p.comment} onChange={e=>mutate(p.id,{comment:e.target.value.slice(0,1000)})}/></label></div></article>)}</details></>:<div className="product-empty"><h3>No favorites yet</h3><p>Choose the heart on a photograph to add it to your delivery.</p><button onClick={()=>setMode('library')}>Back to Library</button></div>}
  </section>}
  {mode==='review'&&!active&&<div className="product-empty"><h2>No selected photos</h2><button onClick={()=>setMode('library')}>Back to Library</button></div>}
  {mode==='review'&&active&&<section ref={reviewRef} className="xp-review" role="dialog" aria-modal="true" aria-label="Full image review">
    <div className="xp-review-top"><button onClick={()=>{setMode('library');setZoom(1);}}>← Close review</button><span>{active.name} · {Math.max(0,focusPhotos.findIndex(p=>p.id===active.id))+1} of {focusPhotos.length}</span><button aria-pressed={info} onClick={()=>setInfo(!info)}>Info</button></div>
    <div className="xp-review-image" onTouchStart={e=>{touchX.current=e.touches[0].clientX;}} onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-touchX.current;if(Math.abs(dx)>60){shift(dx<0?1:-1);setZoom(1);}}}><div className="xp-zoom-surface"><img src={active.src} alt={active.caption||active.name} style={{transform:`scale(${zoom})`}}/></div><button className="xp-prev" aria-label="Previous photo" onClick={()=>{shift(-1);setZoom(1);}}>←</button><button className="xp-next" aria-label="Next photo" onClick={()=>{shift(1);setZoom(1);}}>→</button></div>
    <div className="xp-review-controls"><button aria-pressed={active.picked} onClick={()=>mutate(active.id,{picked:!active.picked})}>{active.picked?'♥ Favorited':'♡ Favorite'}</button><div className="xp-stars" role="group" aria-label="Photo rating">{[1,2,3,4,5].map(n=><button key={n} aria-label={`Rate ${n} stars`} aria-pressed={active.rating===n} onClick={()=>mutate(active.id,{rating:active.rating===n?0:n})}>{n<=active.rating?'★':'☆'}</button>)}</div><button onClick={()=>setZoom(1)} aria-pressed={zoom===1}>Fit</button><button onClick={()=>setZoom(z=>z===1?2:1)} aria-pressed={zoom>1}>Zoom {zoom}×</button><button className="xp-primary" onClick={()=>setMode('delivery')}>Delivery ({counts.picks})</button></div>
    <details className="xp-film"><summary>Filmstrip</summary><div>{focusPhotos.map(p=><button aria-label={`View ${p.name}`} aria-current={p.id===active.id?'true':undefined} key={p.id} onClick={()=>{setActiveId(p.id);setZoom(1);}}><img src={p.src} width={p.width} height={p.height} alt=""/></button>)}</div></details>
    {info&&<div className="xp-info"><label>Caption<textarea value={active.caption} onChange={e=>mutate(active.id,{caption:e.target.value.slice(0,240)})}/></label><p>{active.credit??'Your original upload · stored on this device'}</p><p>← → navigate · 1–5 rate · F favorite · Esc close</p>{active.source==='upload'&&<button disabled={working} onClick={()=>void removeImported()}>Remove original from this browser</button>}</div>}
  </section>}
 </div>;
}
