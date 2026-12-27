'use client';

import {useEffect,useMemo,useRef,useState} from 'react';
import type {MapStop} from '@/lib/gtfs-public';

type Props={id:string;label:string;kind:'origin'|'destination';value:string;stops:MapStop[];disabled:boolean;error?:string;resetKey:string;onChange:(id:string)=>void};

export function TransitStopCombobox({id,label,kind,value,stops,disabled,error,resetKey,onChange}:Props){
 const [query,setQuery]=useState<string|null>(null);
 const [open,setOpen]=useState(false);
 const [active,setActive]=useState(-1);
 const inputRef=useRef<HTMLInputElement>(null);
 const listRef=useRef<HTMLUListElement>(null);
 const selected=stops.find(stop=>stop.id===value);
 const matches=useMemo(()=>{
  const terms=(query??'').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return stops.filter(stop=>terms.every(term=>(stop.name+' '+stop.id).toLocaleLowerCase().includes(term)));
 },[query,stops]);
 const expanded=open&&!disabled;
 const activeStop=expanded?matches[active]:undefined;
 const listId=`${id}-list`,helpId=`${id}-help`,errorId=`${id}-error`;
 // A committed value may also come from Swap, the map, or the existing location action.
 useEffect(()=>{if(value){setQuery(null);setOpen(false);setActive(-1);}},[value]);
 useEffect(()=>{setQuery(null);setOpen(false);setActive(-1);},[resetKey]);
 useEffect(()=>{if(expanded&&active>=0)listRef.current?.children[active]?.scrollIntoView({block:'nearest',behavior:'instant'});},[active,expanded,matches]);
 function commit(stop:MapStop){onChange(stop.id);setQuery(null);inputRef.current?.focus();setOpen(false);setActive(-1);}
 function show(){setOpen(true);setActive(selected?matches.findIndex(stop=>stop.id===selected.id):-1);}
 return <div className="tf-stop-combobox" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget)){setOpen(false);setActive(-1);}}}>
  <label htmlFor={id}>{label}</label>
  <div className="tf-stop-input-row">
   <input ref={inputRef} id={id} type="text" role="combobox" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-autocomplete="list" aria-expanded={expanded} aria-controls={listId} aria-activedescendant={activeStop?`${id}-option-${active}`:undefined} aria-required="true" aria-invalid={!!error} aria-describedby={`${helpId}${error?` ${errorId}`:''}`} disabled={disabled} value={query??selected?.name??''} placeholder={kind==='origin'?'Search starting stop':'Search destination stop'}
    onFocus={event=>{show();event.currentTarget.select();}}
    onChange={event=>{setQuery(event.target.value);setOpen(true);setActive(-1);if(value)onChange('');}}
    onKeyDown={event=>{
     if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();setOpen(true);const delta=event.key==='ArrowDown'?1:-1;
      setActive(previous=>!expanded?(selected?matches.findIndex(stop=>stop.id===selected.id):delta===1?0:matches.length-1):previous<0?(delta===1?0:matches.length-1):Math.max(0,Math.min(matches.length-1,previous+delta)));
     }else if(event.key==='Tab'){setOpen(false);setActive(-1);}
     else if(event.key==='Enter'&&expanded&&activeStop){event.preventDefault();commit(activeStop);}
     else if(event.key==='Escape'&&expanded){event.preventDefault();event.stopPropagation();setOpen(false);setActive(-1);}
    }}/>
   {(value||query)&&<button type="button" className="tf-stop-clear" aria-label={`Clear ${kind}`} disabled={disabled} onClick={()=>{onChange('');setQuery('');inputRef.current?.focus();setOpen(true);setActive(-1);}}>×</button>}
   <button type="button" className="tf-stop-toggle" aria-label={`Show ${kind} stops`} aria-expanded={expanded} aria-controls={listId} disabled={disabled} onClick={()=>{if(expanded){inputRef.current?.focus();setOpen(false);setActive(-1);}else{inputRef.current?.focus();show();}}}><span aria-hidden="true">⌄</span></button>
  </div>
  <p id={helpId} className="tf-stop-selection" aria-live="polite">{selected?<><strong>{selected.name}</strong><span>Stop ID {selected.id}</span></>:<>Type a stop name or ID, then choose a result.</>}</p>
  {error&&<p id={errorId} className="tf-stop-error">{error}</p>}
  {expanded&&<div className="tf-stop-popup">
   <p className="tf-stop-result-count" role="status">{matches.length?`${matches.length} ${query?.trim()?'matching ':''}stops. Use ↑ ↓ and Enter to select.`:'No matching stops.'}</p>
   <ul id={listId} ref={listRef} role="listbox" aria-label={`${label} stops`}>{matches.map((stop,index)=><li key={stop.id} id={`${id}-option-${index}`} role="option" aria-selected={index===active} className={index===active?'is-active':''} onMouseDown={event=>event.preventDefault()} onClick={()=>commit(stop)}><strong>{stop.name}</strong><span>Stop ID {stop.id}</span></li>)}</ul>
   {!matches.length&&<p className="tf-stop-no-results">No stops match “{query}”. Try a shorter part of the name or a stop ID.</p>}
  </div>}
 </div>;
}
