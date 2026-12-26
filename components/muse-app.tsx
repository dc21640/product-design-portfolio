'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BoardItem, MuseBoard, seedBoards, seedVisuals, archivedVisuals, Visual } from '@/lib/creative-data';
import { makeBoardPng } from '@/lib/muse-export';

type View = 'discover'|'boards'|'studio';
type Dialog = {type:'save';visualId:string}|{type:'visual';visualId:string}|{type:'new-board';visualId?:string}|{type:'new-note'}|{type:'rename-board'}|null;
const KEY='muse-studio-v1';
const categories=['All','Photography','Typography','Textures','Form'] as const;
const token=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const toFile=(text:string,name:string,type:string)=>{
  const blob=new Blob([text],{type});const url=URL.createObjectURL(blob);
  const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
function optimizedDataURL(file:File):Promise<string>{
 return new Promise((resolve,reject)=>{
  const blobUrl=URL.createObjectURL(file);const img=new window.Image();
  img.onload=()=>{try{
    const scale=Math.min(1,1000/Math.max(img.width,img.height));const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing unavailable');
    ctx.drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.72));
  }catch(e){reject(e);}finally{URL.revokeObjectURL(blobUrl);}};
  img.onerror=()=>{URL.revokeObjectURL(blobUrl);reject(Error('The selected image could not be read.'));};img.src=blobUrl;
 });
}

export function MuseApp(){
 const [view,setView]=useState<View>('discover');
 const [visuals,setVisuals]=useState<Visual[]>(seedVisuals);
 const [boards,rawSetBoards]=useState<MuseBoard[]>(seedBoards);
 const [history,setHistory]=useState<{past:MuseBoard[][];future:MuseBoard[][]}>({past:[],future:[]});
 const [zoom,setZoom]=useState(1);
 const [panning,setPanning]=useState(false);
 const panStart=useRef<{x:number;y:number;left:number;top:number}|null>(null);
 const scroller=useRef<HTMLDivElement>(null);
 const boardsRef=useRef(boards);boardsRef.current=boards;
 const setBoards=(change:React.SetStateAction<MuseBoard[]>)=>{
  const prev=boardsRef.current;const next=typeof change==='function'?change(prev):change;
  setHistory(h=>({past:[...h.past.slice(-39),prev],future:[]}));boardsRef.current=next;rawSetBoards(next);
 };
 const undo=()=>{const prev=history.past.at(-1);if(!prev)return;setHistory(h=>({past:h.past.slice(0,-1),future:[boards,...h.future]}));rawSetBoards(prev);setSelected(null);};
 const redo=()=>{const next=history.future[0];if(!next)return;setHistory(h=>({past:[...h.past,boards],future:h.future.slice(1)}));rawSetBoards(next);setSelected(null);};
 const fitCanvas=()=>{const width=scroller.current?.clientWidth??1010;setZoom(Math.min(1,(width-32)/1010));scroller.current?.scrollTo({left:0,top:0});};
 const [boardId,setBoardId]=useState(seedBoards[0].id);
 const [selected,setSelected]=useState<string|null>(null);
 const [category,setCategory]=useState<string>('All');
 const [search,setSearch]=useState('');
 const [dialog,setDialog]=useState<Dialog>(null);
 const [boardName,setBoardName]=useState('');
 const [noteText,setNoteText]=useState('');
 const [noteColor,setNoteColor]=useState<'yellow'|'pink'|'blue'>('yellow');
 const [notice,setNotice]=useState('');
 const [importing,setImporting]=useState(false);
 const [exporting,setExporting]=useState(false);
 const [ready,setReady]=useState(false);
 const [dragging,setDragging]=useState<{id:string,x:number,y:number,originX:number,originY:number}|null>(null);
 const uploadRef=useRef<HTMLInputElement>(null);
 const workspaceRef=useRef<HTMLDivElement>(null);
 const dialogRef=useRef<HTMLDivElement>(null);
 const board=boards.find(b=>b.id===boardId)??boards[0];
 const selectedItem=board?.items.find(i=>i.id===selected);
 const chosenVisual=selectedItem?.kind==='visual'?visuals.find(p=>p.id===selectedItem.visualId):null;
 const inspectedVisual=dialog?.type==='visual'?visuals.find(p=>p.id===dialog.visualId):null;

 useEffect(()=>{
  try{const saved=localStorage.getItem(KEY);if(saved){const v=JSON.parse(saved);
    if(Array.isArray(v.visuals))setVisuals([...v.visuals,...seedVisuals.filter(p=>!v.visuals.some((q:Visual)=>q.id===p.id)),...archivedVisuals.filter(p=>!v.visuals.some((q:Visual)=>q.id===p.id)&&!seedVisuals.some(q=>q.id===p.id))]);
    if(Array.isArray(v.boards)&&v.boards.length)rawSetBoards(v.boards.map((b:MuseBoard)=>({...b,items:b.items.map(it=>({...it,x:clamp(it.x,16,994-(it.width??220)),y:clamp(it.y,16,739-(it.kind==='note'?180:(it.width??220)*1.2))}))})));
    if(typeof v.boardId==='string')setBoardId(v.boardId);
  }}catch{setNotice('Stored boards could not be restored. Sample boards are available.');}
  setReady(true);
 },[]);
 useEffect(()=>{
  if(!ready)return;
  try{localStorage.setItem(KEY,JSON.stringify({visuals,boards,boardId}));}
  catch{setNotice('Browser storage is full. Export your board data to preserve your changes.');}
 },[visuals,boards,boardId,ready]);
 useEffect(()=>{
  if(!dialog)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const container=dialogRef.current;
  const focusables=()=>Array.from(container?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled])')??[]);
  focusables()[0]?.focus();
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();setDialog(null);return;}
   if(e.key!=='Tab')return;
   const items=focusables();if(!items.length)return;
   const first=items[0],last=items[items.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  };
  window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('keydown',key);previous?.focus();};
 },[dialog]);

 const displayed=useMemo(()=>visuals.filter(v=>!['photo-astronaut','photo-rocket','photo-cat','photo-hubble'].includes(v.id)&&(category==='All'||v.category===category)&&`${v.title} ${v.tags.join(' ')} ${v.category}`.toLowerCase().includes(search.toLowerCase().trim())),[visuals,category,search]);
 const go=(next:View)=>{setView(next);setSelected(null);};
 const newBoard=(visualId?:string)=>{
  const name=boardName.trim();if(!name){setNotice('Name your board first.');return;}
  const id=token();const item:BoardItem[] = visualId?[{id:token(),kind:'visual',visualId,x:75,y:86}]:[];
  setBoards(prev=>[...prev,{id,name,description:'A visual direction in progress',createdAt:Date.now(),items:item}]);
  setBoardId(id);setBoardName('');setDialog(null);go('studio');setNotice('Board created. Arrange it however you like.');
 };
 const saveVisual=(visualId:string,targetId:string)=>{
  setBoards(prev=>prev.map(b=>{
    if(b.id!==targetId)return b;
    if(b.items.some(it=>it.kind==='visual'&&it.visualId===visualId))return b;
    const position=b.items.length;return {...b,items:[...b.items,{id:token(),kind:'visual' as const,visualId,x:55+(position%3)*270,y:65+(Math.floor(position/3)%2)*312}]};
  }));setBoardId(targetId);setDialog(null);setNotice('Saved to board. Open Studio to arrange it.');
 };
 const moveItem=(id:string,x:number,y:number,record=true)=>{const change=(prev:MuseBoard[])=>prev.map(b=>b.id!==boardId?b:{...b,items:b.items.map(it=>it.id===id?{...it,x:clamp(x,16,994-(it.width??220)),y:clamp(y,16,739-(it.kind==='note'?180:(it.width??220)*1.2))}:it)});if(record)setBoards(change);else rawSetBoards(change);};
 const resizeItem=(width:number)=>{if(!selectedItem)return;setBoards(prev=>prev.map(b=>b.id!==boardId?b:{...b,items:b.items.map(it=>it.id===selected?{...it,width,x:clamp(it.x,16,994-width),y:clamp(it.y,16,739-width*1.2)}:it)}));};
 const moveToBoard=(target:string)=>{if(!selectedItem||target===boardId)return;setBoards(prev=>prev.map(b=>b.id===boardId?{...b,items:b.items.filter(i=>i.id!==selectedItem.id)}:b.id===target?{...b,items:[...b.items,{...selectedItem,x:32,y:32}]}:b));setSelected(null);setNotice('Moved to board.');};
 const updateNote=(text:string)=>{if(!selected)return;setBoards(prev=>prev.map(b=>b.id===boardId?{...b,items:b.items.map(it=>it.id===selected&&it.kind==='note'?{...it,text:text.slice(0,240)}:it)}:b));};
 const renameBoard=()=>{if(!boardName.trim())return;setBoards(prev=>prev.map(b=>b.id===boardId?{...b,name:boardName.trim()}:b));setBoardName('');setDialog(null);setNotice('Board renamed.');};
 const deleteBoard=()=>{if(!window.confirm(`Delete the board "${board.name}"? This removes its layout and notes.`))return;const remaining=boards.filter(b=>b.id!==boardId);const next=remaining[0]??{id:token(),name:'Untitled board',description:'',createdAt:Date.now(),items:[]};setBoards(remaining.length?remaining:[next]);setBoardId(next.id);setSelected(null);setNotice('Board deleted.');};
 const removeItem=()=>{if(!selected)return;setBoards(prev=>prev.map(b=>b.id===boardId?{...b,items:b.items.filter(i=>i.id!==selected)}:b));setSelected(null);setNotice('Removed from this board.');};
 const addNote=()=>{if(!noteText.trim())return;setBoards(prev=>prev.map(b=>b.id===boardId?{...b,items:[...b.items,{id:token(),kind:'note' as const,text:noteText.trim().slice(0,240),color:noteColor,x:310,y:260}]}:b));setNoteText('');setDialog(null);setNotice('Note added to canvas.');};
 const exportBoardData=()=>toFile(JSON.stringify({product:'Muse',exportedAt:new Date().toISOString(),board,visuals:visuals.filter(v=>board.items.some(i=>i.kind==='visual'&&i.visualId===v.id))},null,2),`${board.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-muse.json`,'application/json');
 const exportBoardImage=async()=>{
  if(exporting)return;setExporting(true);
  try{const png=await makeBoardPng(board,visuals);const url=URL.createObjectURL(png);const a=document.createElement('a');a.href=url;a.download=`${board.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-muse.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);setNotice('Board image exported as a PNG.');}
  catch{setNotice('Could not export this image. Try exporting the board data instead.');}
  finally{setExporting(false);}
 };
 const onImageUpload=async(files:FileList|null)=>{
  if(!files?.length)return;
  const selectedFiles=Array.from(files).filter(f=>f.type.startsWith('image/')).slice(0,6);
  if(!selectedFiles.length){setNotice('Choose an image file to add to your library.');return;}
  if(selectedFiles.some(f=>f.size>12*1024*1024)){setNotice('Please choose images smaller than 12 MB each.');return;}
  try{
   setImporting(true);const items=await Promise.all(selectedFiles.map(async file=>({id:token(),title:file.name.replace(/\.[^.]+$/,'').replace(/[-_]/g,' ').slice(0,55),src:await optimizedDataURL(file),category:'Photography' as const,tags:['my upload'],origin:'upload' as const,credit:'Personal import · stored locally'})));
   setVisuals(prev=>[...items,...prev]);setCategory('All');setSearch('');go('discover');setNotice(`${items.length} visual${items.length>1?'s':''} added to your private library.`);
  }catch{setNotice('Those images could not be processed. Try another JPG or PNG.');}finally{setImporting(false);}
  if(uploadRef.current)uploadRef.current.value='';
 };
 const scrollToStudio=(id:string)=>{setBoardId(id);go('studio');};
 const handlePointerDown=(e:React.PointerEvent<HTMLDivElement>,it:BoardItem)=>{
  if(e.button!==0)return;
  if(panning)return;setHistory(h=>({past:[...h.past.slice(-39),boardsRef.current],future:[]}));setSelected(it.id);e.currentTarget.setPointerCapture(e.pointerId);
  setDragging({id:it.id,x:e.clientX,y:e.clientY,originX:it.x,originY:it.y});
 };
 const handlePointerMove=(e:React.PointerEvent<HTMLDivElement>)=>{
  if(!dragging)return;
  const scale=zoom;
  moveItem(dragging.id,dragging.originX+(e.clientX-dragging.x)/scale,dragging.originY+(e.clientY-dragging.y)/scale,false);
 };
 const keyNudge=(e:React.KeyboardEvent<HTMLDivElement>,it:BoardItem)=>{
  const dx=e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0;
  const dy=e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0;
  if(dx||dy){e.preventDefault();setSelected(it.id);moveItem(it.id,it.x+dx,it.y+dy);}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(it.id);}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();setBoards(prev=>prev.map(b=>b.id===boardId?{...b,items:b.items.filter(item=>item.id!==it.id)}:b));setSelected(null);}
 };

 return <div className="muse-app" aria-label="Muse moodboard application">
   <header className="muse-top"><strong className="muse-wordmark">muse<span>.</span></strong><nav aria-label="Muse views">{(['discover','boards','studio'] as const).map(v=><button aria-current={view===v?'page':undefined} key={v} onClick={()=>go(v)}>{v==='discover'?'Discover':v==='boards'?'Boards':'Canvas'}</button>)}</nav><button disabled={importing} onClick={()=>uploadRef.current?.click()}>{importing?'Adding images…':'Add images'}</button></header>
   <input ref={uploadRef} type="file" multiple accept="image/*" className="sr-only" aria-label="Import your own images" onChange={e=>void onImageUpload(e.target.files)}/>
   {notice&&<div className="muse-toast" role="status"><span>{notice}</span><button aria-label="Dismiss notification" onClick={()=>setNotice('')}>×</button></div>}
   <div className="muse-main">
    {view==='discover'&&<section><div className="muse-discovery-title"><h2>A place for your next idea.</h2><p>Collect references. Find a direction.</p></div><div className="muse-controls"><label className="muse-search"><span className="sr-only">Search visuals and tags</span><input type="search" placeholder="Search images, colors, ideas…" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button onClick={()=>setSearch('')} aria-label="Clear search">×</button>}</label><div className="muse-filter" role="group" aria-label="Filter visuals">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>
    {displayed.length?<div className="muse-gallery">{displayed.map((p,i)=><article className="muse-tile" key={p.id}><button className="muse-visual-open" onClick={()=>setDialog({type:'visual',visualId:p.id})} aria-label={`Preview ${p.title}`}><Image src={p.src} width={p.width??1000} height={p.height??750} alt={p.title} sizes="(max-width: 620px) 50vw, (max-width: 1024px) 33vw, 25vw" priority={i<2}/></button><div className="muse-tile-meta"><strong>{p.title}</strong><button className="muse-save" aria-label={`Save ${p.title} to a board`} onClick={()=>setDialog({type:'save',visualId:p.id})}>Save +</button></div></article>)}</div>:<div className="product-empty"><h3>No matching references</h3><button onClick={()=>{setSearch('');setCategory('All');}}>Clear filters</button></div>}<p className="muse-credit">Sample references, not Daven’s photography. Credits appear in each image preview. Imports and boards stay on this device.</p></section>}
    {view==='boards'&&<section><div className="muse-view-heading"><h2>Your boards</h2><button className="muse-primary" onClick={()=>setDialog({type:'new-board'})}>New board +</button></div><div className="muse-board-grid">{boards.map(b=>{const covers=b.items.filter(i=>i.kind==='visual').map(i=>visuals.find(v=>i.kind==='visual'&&v.id===i.visualId)).filter((v):v is Visual=>!!v).slice(0,3);return <button className="muse-board-card" key={b.id} onClick={()=>scrollToStudio(b.id)}><div className="muse-board-covers">{covers.length?covers.map(v=><img src={v.src} alt="" key={v.id}/>):<span>＋</span>}</div><strong>{b.name}</strong><small>{b.items.filter(i=>i.kind==='visual').length} saved images · {b.items.filter(i=>i.kind==='note').length} notes</small></button>;})}<button className="muse-board-new" onClick={()=>setDialog({type:'new-board'})}>＋ Create a board</button></div></section>}
    {view==='studio'&&board&&<section className="muse-studio"><div className="muse-studio-head"><label><span className="sr-only">Choose board</span><select aria-label="Choose board" value={boardId} onChange={e=>{setBoardId(e.target.value);setSelected(null);}}>{boards.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><button onClick={()=>setDialog({type:'new-note'})}>Add note</button><button onClick={()=>go('discover')}>Add image</button><button disabled={!history.past.length} onClick={undo}>Undo</button><button disabled={!history.future.length} onClick={redo}>Redo</button><button className="muse-primary" onClick={()=>void exportBoardImage()} disabled={exporting}>{exporting?'Exporting…':'Export image (PNG)'}</button><details className="product-menu"><summary>Board options</summary><div><button onClick={()=>{setBoardName(board.name);setDialog({type:'rename-board'});}}>Rename board</button><button onClick={exportBoardData}>Export editable data (JSON)</button><button onClick={deleteBoard}>Delete board</button></div></details></div>
    <div className="muse-canvas-tools"><button onClick={()=>setZoom(z=>Math.max(.2,z-.1))} disabled={zoom<=.2} aria-label="Zoom out">−</button><span>{Math.round(zoom*100)}%</span><button onClick={()=>setZoom(z=>Math.min(2,z+.1))} disabled={zoom>=2} aria-label="Zoom in">+</button><button onClick={fitCanvas}>Fit canvas</button><button aria-pressed={panning} onClick={()=>setPanning(!panning)}>Pan</button><span className="muse-canvas-hint">Arrow keys move selected items</span></div>
    <div className={`muse-workspace-scroll ${panning?'is-panning':''}`} ref={scroller} tabIndex={0} aria-label="Scrollable canvas. Use arrow keys to pan." onPointerDown={e=>{if(!panning)return;panStart.current={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const p=panStart.current;if(!p)return;e.currentTarget.scrollLeft=p.left-(e.clientX-p.x);e.currentTarget.scrollTop=p.top-(e.clientY-p.y);}} onPointerUp={()=>{panStart.current=null;}} onPointerCancel={()=>{panStart.current=null;}}><div style={{width:1010*zoom,height:755*zoom,position:'relative'}}><div ref={workspaceRef} className="muse-canvas" style={{transform:`scale(${zoom})`,transformOrigin:'top left'}} aria-label="Spatial board editor" onClick={()=>setSelected(null)}>{board.items.map(it=>{const v=it.kind==='visual'?visuals.find(p=>p.id===it.visualId):null;const w=it.width??220;return <div key={it.id} role="button" tabIndex={0} aria-label={v?`Move ${v.title}`:`Move note: ${it.kind==='note'?it.text:''}`} aria-pressed={selected===it.id} className={`muse-canvas-item ${it.kind==='note'?`muse-note muse-note-${it.color}`:''} ${selected===it.id?'selected':''}`} style={{left:it.x,top:it.y,width:w,height:it.kind==='note'?180:w*1.2,touchAction:panning?'auto':'none'}} onPointerDown={e=>handlePointerDown(e,it)} onPointerMove={handlePointerMove} onPointerUp={()=>setDragging(null)} onPointerCancel={()=>setDragging(null)} onKeyDown={e=>keyNudge(e,it)} onClick={e=>{e.stopPropagation();setSelected(it.id);}}>{it.kind==='visual'&&v?<><img src={v.src} alt={v.title} draggable={false}/><span>{v.title}</span></>:it.kind==='note'?<p>{it.text}</p>:<span>Unavailable image</span>}</div>;})}{!board.items.length&&<div className="muse-blank"><h3>Your next direction starts here.</h3><button onClick={()=>go('discover')}>Find an image</button></div>}</div></div></div>
    {selectedItem&&<div className="muse-inspector"><strong>{chosenVisual?.title??'Note'}</strong>{selectedItem.kind==='note'?<label>Edit note<textarea value={selectedItem.text} maxLength={240} onChange={e=>updateNote(e.target.value)}/></label>:<label>Image size<input type="range" min="120" max="320" step="20" value={selectedItem.width??220} onChange={e=>resizeItem(Number(e.target.value))}/></label>}<div className="muse-nudge" role="group" aria-label="Move selected item">{[[0,-16,'↑'],[-16,0,'←'],[16,0,'→'],[0,16,'↓']].map(([x,y,label])=><button key={label} aria-label={`Move ${label}`} onClick={()=>moveItem(selectedItem.id,selectedItem.x+Number(x),selectedItem.y+Number(y))}>{label}</button>)}</div><label>Move to board<select aria-label="Move to board" value="" onChange={e=>moveToBoard(e.target.value)}><option value="">Choose board</option>{boards.filter(b=>b.id!==boardId).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><button onClick={removeItem}>Remove item</button></div>}
    </section>}
   </div>
   {dialog&&<div className="muse-dialog-cover" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setDialog(null);}}><div className="muse-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-label={dialog.type==='visual'?'Visual details':dialog.type==='save'?'Save visual to board':dialog.type==='new-board'?'Create a board':dialog.type==='rename-board'?'Rename board':'Create a note'}><div className="muse-dialog-top"><span className="muse-eyebrow">{dialog.type==='visual'?'DISCOVER / IMAGE DETAILS':dialog.type==='save'?'COLLECT AN IDEA':dialog.type==='new-board'?'A NEW DIRECTION':dialog.type==='rename-board'?'BOARD SETTINGS':'ADD YOUR THOUGHT'}</span><button aria-label="Close dialog" onClick={()=>setDialog(null)}>×</button></div>{dialog.type==='visual'&&inspectedVisual?<div className="muse-visual-detail"><div className="muse-visual-detail-image"><img src={inspectedVisual.src} alt={inspectedVisual.title}/></div><div className="muse-visual-detail-info"><h3>{inspectedVisual.title}</h3><p>Part of your visual inspiration library. Explore the image, then save it to a board when it fits your direction.</p><dl><div><dt>CATEGORY</dt><dd>{inspectedVisual.category}</dd></div><div><dt>VISUAL TAGS</dt><dd>{inspectedVisual.tags.join(' · ')}</dd></div><div><dt>SOURCE</dt><dd>{inspectedVisual.credit}</dd></div></dl><button type="button" onClick={()=>setDialog({type:'save',visualId:inspectedVisual.id})}>+ Save to a board</button></div></div>:dialog.type==='save'?<><h3>Save to a board</h3><p>Choose a direction for this visual, or start something new.</p><div className="muse-dialog-boards">{boards.map(b=><button key={b.id} onClick={()=>saveVisual(dialog.visualId,b.id)}><span>▦</span><strong>{b.name}</strong><small>{b.items.length} items</small><b>+</b></button>)}</div><button className="muse-dialog-link" onClick={()=>{setDialog({type:'new-board',visualId:dialog.visualId});}}>+ Create a new board instead</button></>:dialog.type==='new-board'?<form onSubmit={e=>{e.preventDefault();newBoard(dialog.type==='new-board'?dialog.visualId:undefined);}}><h3>Give it a name.</h3><p>A board for a project, a feeling, or an idea you can&apos;t quite explain yet.</p><label>Board name<input autoFocus maxLength={48} placeholder="e.g. Summer campaign direction" value={boardName} onChange={e=>setBoardName(e.target.value)}/></label><button className="muse-dialog-submit" disabled={!boardName.trim()} type="submit">Create board ↗</button></form>:dialog.type==='rename-board'?<form onSubmit={e=>{e.preventDefault();renameBoard();}}><h3>Rename this board.</h3><p>Give this direction a name you'll recognize.</p><label>Board name<input autoFocus maxLength={48} value={boardName} onChange={e=>setBoardName(e.target.value)}/></label><button className="muse-dialog-submit" disabled={!boardName.trim()} type="submit">Save name ↗</button></form>:<form onSubmit={e=>{e.preventDefault();addNote();}}><h3>Make a note.</h3><p>Pin a thought beside your references.</p><label>Your note<textarea autoFocus maxLength={240} rows={4} value={noteText} placeholder="What's the idea here?" onChange={e=>setNoteText(e.target.value)}/></label><div className="muse-color-options" role="group" aria-label="Note color">{(['yellow','pink','blue'] as const).map(c=><button type="button" key={c} aria-label={`${c} note`} aria-pressed={noteColor===c} onClick={()=>setNoteColor(c)} className={`muse-color-${c} ${noteColor===c?'chosen':''}`}/>)}</div><button className="muse-dialog-submit" disabled={!noteText.trim()} type="submit">Add to canvas ↗</button></form>}</div></div>}
 </div>;
}
