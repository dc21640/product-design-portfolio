'use client';

import {useCallback,useEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import type * as Leaflet from 'leaflet';
import {TransitStopCombobox} from '@/components/transit-stop-combobox';
import type {MapRoute,MapStop,NetworkResponse,PlanResponse,TripOption} from '@/lib/gtfs-public';

const BLACKSBURG_CODES=new Set(['BMR','CAS','CRB','CRC','HDG','HWA','HWB','HWC','HXP','HXS','NMG','PHB','PHD','PRG','SMA','SME','SMS','TCP','TCR','UCB']);
const MAP_CENTER:[number,number]=[37.2296,-80.4139];
const BT_SCHEDULES='https://ridebt.org/schedules';
const short=(name:string)=>name.replace(/\s+(Eastbound|Westbound|Northbound|Southbound)\b/gi,' $1');

function easternNow(){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const by=(name:string)=>parts.find(x=>x.type===name)?.value||'00';
  return {date:`${by('year')}-${by('month')}-${by('day')}`,time:`${by('hour')}:${by('minute')}`};
}
function distanceKm(a:{lat:number;lon:number},b:{lat:number;lon:number}){
  const r=6371,rad=Math.PI/180,dLat=(a.lat-b.lat)*rad,dLon=(a.lon-b.lon)*rad;
  const x=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLon/2)**2;
  return r*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}
function esc(s:string){return s.replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]||c));}
function RouteLine({route}:{route:MapRoute}){return <span className="tf-line-symbol" style={{background:route.color,color:route.textColor}}>{route.shortName}</span>;}
function ClockIcon(){return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/></svg>;}
function PinIcon(){return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;}

export function TransitMap(){
  const div=useRef<HTMLDivElement|null>(null);
  const map=useRef<Leaflet.Map|null>(null);
  const leaflet=useRef<typeof import('leaflet')|null>(null);
  const networkLayers=useRef<Leaflet.LayerGroup|null>(null);
  const itineraryLayers=useRef<Leaflet.LayerGroup|null>(null);
  const locationLayer=useRef<Leaflet.LayerGroup|null>(null);
  const [data,setData]=useState<NetworkResponse|null>(null);
  const [loading,setLoading]=useState(true);
  const [mapReady,setMapReady]=useState(false);
  const [tileError,setTileError]=useState(false);
  const [problem,setProblem]=useState('');
  const [routeId,setRouteId]=useState('all');
  const [stopQuery,setStopQuery]=useState('');
  const [selectedStop,setSelectedStop]=useState<string|null>(null);
  const [from,setFrom]=useState('');const [to,setTo]=useState('');
  const [selectionAttempted,setSelectionAttempted]=useState(false);
  const [selectionRevision,setSelectionRevision]=useState(0);
  const [selectionNotice,setSelectionNotice]=useState('');
  const [date,setDate]=useState('');const [time,setTime]=useState('');
  const [planning,setPlanning]=useState(false);
  const [plan,setPlan]=useState<PlanResponse|null>(null);
  const [planError,setPlanError]=useState('');
  const [selectedOption,setSelectedOption]=useState(0);
  const [locating,setLocating]=useState(false);
  const [locationError,setLocationError]=useState('');
  const [sample,setSample]=useState(false);
  const [expanded,setExpanded]=useState(true);
  const sheetRef=useRef<HTMLDivElement>(null);
  const requestId=useRef(0);
  const networkRequest=useRef(0);

  const reload=useCallback(async()=>{
    setLoading(true);setProblem('');setSelectionNotice('');setSelectionAttempted(false);const request=++networkRequest.current;
    try{
      const result=await fetch('/api/transit/network',{cache:'no-store',signal:AbortSignal.timeout(12000)});
      const body=await result.json();if(!result.ok)throw Error(body.error||'Schedule feed unavailable');
      if(!body.routes?.length||!body.stops?.length)throw Error('The BT feed did not return usable routes and stops.');
      if(request!==networkRequest.current)return;setData(body as NetworkResponse);setSample(false);
    }catch(err){if(request===networkRequest.current)setProblem(err instanceof Error?err.message:'Could not load bus network.');}
    finally{if(request===networkRequest.current)setLoading(false);}
  },[]);
  useEffect(()=>{const now=easternNow();setDate(now.date);setTime(now.time);void reload();},[reload]);

  const routes=useMemo(()=>data?.routes.filter(r=>BLACKSBURG_CODES.has(r.shortName.toUpperCase())).sort((a,b)=>a.shortName.localeCompare(b.shortName))||[],[data]);
  const relevantRouteIds=useMemo(()=>new Set(routes.map(r=>r.id)),[routes]);
  const stops=useMemo(()=>data?.stops.filter(s=>s.routeIds.some(id=>relevantRouteIds.has(id)))||[],[data,relevantRouteIds]);
  const stopIndex=useMemo(()=>new Map(stops.map(s=>[s.id,s])),[stops]);
  const fromError=selectionAttempted&&!stopIndex.has(from)?'Choose an origin from the stop list.':'';
  const toError=selectionAttempted&&!stopIndex.has(to)?'Choose a destination from the stop list.':from&&from===to?'Origin and destination must be different stops.':'';
  const selectionResetKey=`${selectionRevision}:${data?.feedUpdatedAt??''}`;
  const routeIndex=useMemo(()=>new Map(routes.map(r=>[r.id,r])),[routes]);
  const activeRoute=routeIndex.get(routeId);
  const shownStops=useMemo(()=>routeId==='all'?stops:stops.filter(s=>s.routeIds.includes(routeId)),[stops,routeId]);
  const selected=selectedStop?stopIndex.get(selectedStop):null;
  const stopResults=useMemo(()=>{
    const q=stopQuery.trim().toLowerCase();if(!q)return [];
    return stops.filter(s=>s.name.toLowerCase().includes(q)||s.id.toLowerCase().includes(q)).slice(0,8);
  },[stopQuery,stops]);
  const chosen=plan?.options[selectedOption];
  const fastest=plan?.options.length?Math.min(...plan.options.map(o=>o.durationMin)):0;
  async function loadSample(){setSelectionNotice('');setSelectionAttempted(false);networkRequest.current++;setLoading(true);setProblem('');requestId.current++;setPlan(null);try{const res=await fetch('/api/transit/network?sample=1');if(!res.ok)throw Error('Sample unavailable');setData(await res.json());setSample(true);setFrom('A');setTo('D');setDate('2026-11-12');setTime('08:55');setRouteId('all');setExpanded(true);requestAnimationFrame(()=>{if(sheetRef.current){sheetRef.current.scrollTop=0;const details=sheetRef.current.querySelector('details');if(details)details.open=false;}});}catch{setProblem('The sample could not load. Please retry.');}finally{setLoading(false);}}

  useEffect(()=>{
    if(!div.current||map.current)return;
    let mounted=true;
    void import('leaflet').then(L=>{
      if(!mounted||!div.current)return;
      leaflet.current=L;
      const m=L.map(div.current,{zoomControl:false,scrollWheelZoom:false,fadeAnimation:false,zoomAnimation:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,keyboard:true,preferCanvas:true}).setView(MAP_CENTER,13);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
        maxZoom:19,subdomains:[],
      }).on('tileerror',(event)=>{setTileError(true);event.tile.style.display='none';}).addTo(m);
      L.control.zoom({position:'bottomright'}).addTo(m);
      networkLayers.current=L.layerGroup().addTo(m);
      itineraryLayers.current=L.layerGroup().addTo(m);
      locationLayer.current=L.layerGroup().addTo(m);
      map.current=m;setMapReady(true);
      window.requestAnimationFrame(()=>m.invalidateSize());
    });
    return ()=>{mounted=false;if(map.current){map.current.remove();map.current=null;}leaflet.current=null;};
  },[]);

  useEffect(()=>{
    const L=leaflet.current,m=map.current,layer=networkLayers.current;
    if(!L||!m||!layer||!data)return;
    layer.clearLayers();
    // Each published GTFS shape is a representative trip pattern, not a straight-line guess.
    const drawn=routeId==='all'?routes:[activeRoute].filter((r):r is MapRoute=>Boolean(r));
    for(const route of drawn){
      if(route.shape.length>=2){
        L.polyline(route.shape,{color:route.color,weight:routeId==='all'?2.6:5,opacity:routeId==='all'?.58:.9,interactive:true})
          .bindTooltip(esc(`${route.shortName} · ${route.name}`),{sticky:true}).on('click',()=>setRouteId(route.id)).addTo(layer);
      }
    }
    for(const s of shownStops){
      const isSelected=s.id===selectedStop;
      const marker=L.circleMarker([s.lat,s.lon],{
        radius:isSelected?8:routeId==='all'?3.3:5,weight:isSelected?3:1.5,
        color:isSelected?'#1d2944':'#ffffff',fillColor:isSelected?'#ffbf5d':'#234c71',fillOpacity:1,
      }).bindTooltip(esc(s.name),{direction:'top',offset:[0,-5]});
      marker.on('click',()=>setSelectedStop(s.id));marker.addTo(layer);
    }
  },[data,routes,shownStops,routeId,activeRoute,selectedStop,mapReady]);

  // Fit the route when selected, but do not fight a user's ordinary map panning.
  useEffect(()=>{
    const L=leaflet.current,m=map.current;
    if(!L||!m||!data)return;
    if(routeId==='all'){m.setView(MAP_CENTER,13,{animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches});return;}
    const r=routeIndex.get(routeId);if(!r)return;
    const pts=r.shape.length?r.shape:r.stopIds.map(id=>stopIndex.get(id)).filter((x):x is MapStop=>!!x).map(s=>[s.lat,s.lon] as [number,number]);
    if(pts.length)m.fitBounds(L.latLngBounds(pts),{padding:[40,40],maxZoom:14,animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches});
  },[routeId,data,routeIndex,stopIndex,mapReady]);

  useEffect(()=>{
    const L=leaflet.current,m=map.current,layer=itineraryLayers.current;
    if(!L||!m||!layer)return;
    layer.clearLayers();if(!chosen)return;
    for(const leg of chosen.legs){
      if(leg.shape.length>=2)L.polyline(leg.shape,{color:leg.color,weight:7,opacity:.92}).addTo(layer);
      for(const [id,label,color] of [[leg.fromStopId,`Board · ${leg.fromName}`,'#16806d'],[leg.toStopId,`Alight · ${leg.toName}`,'#bc5753']] as const){
        const stop=stopIndex.get(id);if(stop)L.circleMarker([stop.lat,stop.lon],{radius:9,color:'#fff',weight:3,fillColor:color,fillOpacity:1}).bindTooltip(esc(label)).addTo(layer);
      }
    }
    const p=chosen.legs.flatMap(x=>x.shape);
    if(p.length)m.fitBounds(L.latLngBounds(p),{paddingTopLeft:window.innerWidth>768?[400,40]:[24,24],paddingBottomRight:window.innerWidth>768?[40,40]:[24,Math.min(400,window.innerHeight*.4)],maxZoom:14,animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches});
  },[chosen,stopIndex,mapReady]);

  function focusStop(stop:MapStop){setSelectedStop(stop.id);map.current?.setView([stop.lat,stop.lon],16,{animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches});}
  function chooseStop(id:string,which:'from'|'to'){setSelectionAttempted(false);setSelectionNotice('');if(which==='from')setFrom(id);else setTo(id);setPlan(null);setPlanError('');requestId.current++;}
  async function searchTrip(e:FormEvent){e.preventDefault();setPlanError('');setPlan(null);setSelectionAttempted(true);
    if(!stopIndex.has(from)||!stopIndex.has(to)){setPlanError('Choose both an origin and a destination from the stop list.');document.getElementById(!stopIndex.has(from)?'tf-from':'tf-to')?.focus();return;}
    if(!from||!to||!date||!time){setPlanError('Select a start, destination, date and time.');return;}
    if(from===to){setPlanError('Choose two different stops.');document.getElementById('tf-to')?.focus();return;}
    setPlanning(true);const request=++requestId.current;
    try{
      const q=new URLSearchParams({from,to,date,time,...(sample?{sample:'1'}:{})});const res=await fetch(`/api/transit/plan?${q.toString()}`,{cache:'no-store'});
      const result=await res.json();if(!res.ok)throw Error(result.error||'Trip planner unavailable');
      if(request!==requestId.current)return;setPlan(result as PlanResponse);setSelectedOption(0);setExpanded(true);requestAnimationFrame(()=>sheetRef.current?.querySelector('.tf-results')?.scrollIntoView({block:'nearest',behavior:'instant'}));
    }catch(err){if(request===requestId.current)setPlanError(err instanceof Error?err.message:'Could not plan this trip.');}
    finally{setPlanning(false);}
  }
  function locate(){if(!navigator.geolocation){setLocationError('Location sharing is unavailable in this browser.');return;}
    setLocating(true);setLocationError('');
    navigator.geolocation.getCurrentPosition(pos=>{
      const here={lat:pos.coords.latitude,lon:pos.coords.longitude};setLocating(false);
      // Limit the feature to the requested Blacksburg service area.
      if(distanceKm(here,{lat:MAP_CENTER[0],lon:MAP_CENTER[1]})>18){setLocationError('You appear to be outside the Blacksburg map area.');return;}
      const L=leaflet.current,layer=locationLayer.current;layer?.clearLayers();
      if(L&&layer)L.circleMarker([here.lat,here.lon],{radius:8,color:'#fff',weight:3,fillColor:'#315dbe',fillOpacity:1}).bindTooltip('Your approximate position').addTo(layer);
      map.current?.setView([here.lat,here.lon],15,{animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches});
      const nearest=[...stops].sort((a,b)=>distanceKm(here,a)-distanceKm(here,b))[0];
      if(nearest){setSelectedStop(nearest.id);chooseStop(nearest.id,'from');}
    },()=>{setLocating(false);setLocationError('Location permission was not granted. You can still search stops manually.');},{enableHighAccuracy:false,timeout:10000,maximumAge:30000});
  }
  return <section className="tf-app" aria-label="Interactive Blacksburg bus map">
    <header className="tf-head"><strong>transitflow<span>.</span></strong><span>Blacksburg, Virginia</span><small role="status">{loading?'Loading routes…':sample?'Sample scenario · not for travel':problem?'Schedule unavailable':'Published schedules · not live'}</small></header>
    <div className="tf-layout">
      <div className="tf-geographic-map" ref={div} role="region" aria-label="Blacksburg map. Choose stops with the From and To controls for keyboard access."/>
      {tileError&&<p className="tf-tile-error" role="status">Map background unavailable. Route lines and stop selectors still work.</p>}
      <button className="tf-reset" onClick={()=>{setRouteId('all');setSelectedStop(null);map.current?.setView(MAP_CENTER,13);}}>Reset map</button>
      <aside className={`tf-side ${expanded?'is-expanded':''}`} aria-label="Trip planner"><button className="tf-sheet-toggle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Collapse directions ↓':'Plan your trip ↑'}</button>
       <div ref={sheetRef} className="tf-sheet-content"><h2>Where are you heading?</h2>
       <form onSubmit={searchTrip} className="tf-trip-form"><TransitStopCombobox id="tf-from" label="From" kind="origin" value={from} stops={stops} onChange={id=>chooseStop(id,'from')} disabled={loading||!stops.length} error={fromError} resetKey={selectionResetKey}/>
       <div className="tf-location-actions"><button type="button" onClick={locate} disabled={locating||!data}>{locating?'Locating…':'Use My Location'}</button><button type="button" onClick={()=>{requestId.current++;setFrom(to);setTo(from);setPlan(null);setPlanError('');setSelectionAttempted(false);setSelectionRevision(value=>value+1);setSelectionNotice(`Swapped. Origin: ${stopIndex.get(to)?.name??'not selected'}. Destination: ${stopIndex.get(from)?.name??'not selected'}.`);}} disabled={!from&&!to} aria-label="Swap locations">⇅ Swap</button></div>
       <TransitStopCombobox id="tf-to" label="To" kind="destination" value={to} stops={stops} onChange={id=>chooseStop(id,'to')} disabled={loading||!stops.length} error={toError} resetKey={selectionResetKey}/>
       {selectionNotice&&<p className="tf-selection-notice" role="status">{selectionNotice}</p>}
       <div className="tf-date-grid"><label>Travel date<input id="tf-date" type="date" value={date} onChange={e=>{requestId.current++;setDate(e.target.value);setPlan(null);}} required/></label><label>Leave after · ET<input id="tf-time" type="time" value={time} onChange={e=>{requestId.current++;setTime(e.target.value);setPlan(null);}} required/></label></div><button className="tf-primary" type="submit" disabled={planning||!data}>{planning?'Finding routes…':'Find Routes'}</button></form>
       {locationError&&<p className="tf-alert" role="status">{locationError}</p>}{planError&&<p className="tf-alert" role="alert">{planError}</p>}
       {sample&&<p className="tf-sample">Sample scenario · synthetic timetable and stops, not valid for travel. Try Sample origin → Sample north stop at 08:55.</p>}
       {problem&&<div className="tf-alert" role="status"><p>{problem}</p><button onClick={()=>void reload()}>Retry published schedules</button><button onClick={()=>void loadSample()}>Explore sample scenario</button></div>}
       {!problem&&<details className="tf-network"><summary>Network &amp; schedule details</summary><label htmlFor="tf-stop-search">Find a stop</label><input id="tf-stop-search" type="search" value={stopQuery} onChange={e=>setStopQuery(e.target.value)} placeholder="Stop name or number" disabled={!data}/>{stopQuery&&<div className="tf-suggestions">{stopResults.length?stopResults.map(s=><button key={s.id} onClick={()=>{focusStop(s);setStopQuery('');}}>{s.name}</button>):<p>No matching stops.</p>}</div>}<label>Show route<select value={routeId} onChange={e=>setRouteId(e.target.value)}><option value="all">All routes</option>{routes.map(r=><option value={r.id} key={r.id}>{r.shortName} · {r.name}</option>)}</select></label><p>{data?.notice??'Loading the published timetable.'}</p><a href={BT_SCHEDULES} target="_blank" rel="noopener noreferrer">Official BT schedules ↗</a><button onClick={()=>void loadSample()}>Explore sample scenario</button>{sample&&<button onClick={()=>void reload()}>Use published schedules</button>}</details>}
       {selected&&<div className="tf-stop-focus"><strong>{selected.name}</strong><p>Boarding accessibility: {selected.wheelchair==='unknown'?'Not specified':selected.wheelchair==='yes'?'Listed accessible':'Listed inaccessible'}</p><div><button onClick={()=>chooseStop(selected.id,'from')}>Start here</button><button onClick={()=>chooseStop(selected.id,'to')}>Go here</button></div></div>}
       {plan&&<section className="tf-results" aria-live="polite"><h3>{plan.options.length?`${plan.options.length} scheduled routes`:'No routes found'}</h3>{!plan.options.length&&<p>{plan.message}</p>}{plan.options.map((opt,i)=><button key={i} className="tf-trip-option" aria-pressed={selectedOption===i} onClick={()=>setSelectedOption(i)}><span className="tf-option-title">{opt.legs.map(l=>l.routeName.split(' · ')[0]).join(' → ')}{opt.durationMin===fastest&&<small>Fastest ride</small>}</span><strong>{opt.departure} → {opt.arrival}</strong><span>{opt.durationMin} min · {opt.transfers?`${opt.transfers} transfer`:'Direct'} · scheduled</span></button>)}{chosen&&<ol className="tf-directions">{chosen.legs.map((leg,i)=><li key={i}><strong>{leg.routeName}</strong><p>Board at {leg.fromName}, {leg.departure}. Get off at {leg.toName}, {leg.arrival}.</p>{i<chosen.legs.length-1&&<small>Transfer at this same stop.</small>}</li>)}</ol>}</section>}
       </div>
      </aside>
    </div>
  </section>;
}
