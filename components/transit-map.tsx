'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type * as Leaflet from 'leaflet';
import { TransitStopCombobox } from '@/components/transit-stop-combobox';
import {
  estimateWalkLeg,
  findNearestStops,
  shiftClockLabel,
  type WalkPin,
} from '@/lib/transit-walk';
import { loadNetworkSnapshot, saveNetworkSnapshot } from '@/lib/transit-offline';
import type {
  DeparturesResponse,
  MapRoute,
  MapStop,
  NetworkResponse,
  PlanMode,
  PlanResponse,
  TripOption,
} from '@/lib/gtfs-public';

const MAP_CENTER: [number, number] = [37.2296, -80.4139];
const BT_SCHEDULES = 'https://ridebt.org/schedules';
const SAVED_TRIPS_KEY = 'transitflow-saved-trips-v1';

type SortKey = 'arrival' | 'fastest' | 'transfers';
type SavedTrip = {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  date: string;
  time: string;
  mode: PlanMode;
  summary: string;
  option?: TripOption;
  sample: boolean;
  savedAt: string;
};

function easternNow() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const by = (name: string) => parts.find((x) => x.type === name)?.value || '00';
  return { date: `${by('year')}-${by('month')}-${by('day')}`, time: `${by('hour')}:${by('minute')}` };
}

function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = 6371,
    rad = Math.PI / 180,
    dLat = (a.lat - b.lat) * rad,
    dLon = (a.lon - b.lon) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return r * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);
}

/** Ensure readable badge text even for pale/dark GTFS route colors. */
function badgeTextColor(hex: string, fallback = '#FFFFFF'): string {
  const m = hex.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return fallback;
  const [r, g, b] = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#111214' : '#FFFFFF';
}

function RouteBadge({ shortName, color }: { shortName: string; color: string }) {
  return (
    <span className="tf-line-symbol" style={{ background: color, color: badgeTextColor(color) }}>
      {shortName}
    </span>
  );
}

function loadSavedTrips(): SavedTrip[] {
  try {
    const raw = localStorage.getItem(SAVED_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedTrip =>
          !!item &&
          typeof item.id === 'string' &&
          typeof item.fromId === 'string' &&
          typeof item.toId === 'string' &&
          typeof item.date === 'string' &&
          typeof item.time === 'string'
      )
      .slice(0, 15);
  } catch {
    return [];
  }
}

export function TransitMap() {
  const div = useRef<HTMLDivElement | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const leaflet = useRef<typeof import('leaflet') | null>(null);
  const networkLayers = useRef<Leaflet.LayerGroup | null>(null);
  const itineraryLayers = useRef<Leaflet.LayerGroup | null>(null);
  const locationLayer = useRef<Leaflet.LayerGroup | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);
  const networkRequest = useRef(0);
  const depRequest = useRef(0);
  const urlApplied = useRef(false);

  const [data, setData] = useState<NetworkResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [problem, setProblem] = useState('');
  const [routeId, setRouteId] = useState('all');
  const [stopQuery, setStopQuery] = useState('');
  const [selectedStop, setSelectedStop] = useState<string | null>(null);
  const [departures, setDepartures] = useState<DeparturesResponse | null>(null);
  const [depLoading, setDepLoading] = useState(false);

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectionAttempted, setSelectionAttempted] = useState(false);
  const [selectionRevision, setSelectionRevision] = useState(0);
  const [selectionNotice, setSelectionNotice] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [planMode, setPlanMode] = useState<PlanMode>('depart');
  const [sortBy, setSortBy] = useState<SortKey>('arrival');
  const [planning, setPlanning] = useState(false);
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [planError, setPlanError] = useState('');
  const [selectedOption, setSelectedOption] = useState(0);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [pinMode, setPinMode] = useState<'none' | 'origin' | 'destination'>('none');
  const [originPin, setOriginPin] = useState<WalkPin | null>(null);
  const [destPin, setDestPin] = useState<WalkPin | null>(null);
  const pinModeRef = useRef<'none' | 'origin' | 'destination'>('none');
  const stopsRef = useRef<MapStop[]>([]);
  const [sample, setSample] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [panelTab, setPanelTab] = useState<'plan' | 'saved' | 'text'>('plan');
  const [textFilter, setTextFilter] = useState('');
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [shareNotice, setShareNotice] = useState('');
  const [isOffline, setIsOffline] = useState(false);
  const [usingCachedSchedule, setUsingCachedSchedule] = useState(false);
  const [liveStatus, setLiveStatus] = useState<{ source: 'scheduled' | 'live'; ageSeconds: number | null; message: string } | null>(null);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    fetch('/api/transit/live', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (body && body.source) setLiveStatus({ source: body.source, ageSeconds: body.ageSeconds ?? null, message: body.message || '' });
      })
      .catch(() => {
        setLiveStatus({ source: 'scheduled', ageSeconds: null, message: 'Live feed check failed — using scheduled timetable.' });
      });
  }, []);

  useEffect(() => {
    setSavedTrips(loadSavedTrips());
  }, []);

  useEffect(() => {
    pinModeRef.current = pinMode;
  }, [pinMode]);

  function persistSaved(next: SavedTrip[]) {
    setSavedTrips(next);
    try {
      localStorage.setItem(SAVED_TRIPS_KEY, JSON.stringify(next));
    } catch {
      setShareNotice('Unable to save trip locally (browser storage full or blocked).');
    }
  }

  const reload = useCallback(async (wantSample = false) => {
    setLoading(true);
    setProblem('');
    setSelectionNotice('');
    setSelectionAttempted(false);
    setLocationNote('');
    const request = ++networkRequest.current;
    try {
      const url = wantSample ? '/api/transit/network?sample=1' : '/api/transit/network';
      const result = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
      const body = await result.json();
      if (!result.ok) throw Error(body.error || 'Schedule feed unavailable');
      if (!body.routes?.length || !body.stops?.length) throw Error('The BT feed did not return usable routes and stops.');
      if (request !== networkRequest.current) return;
      setData(body as NetworkResponse);
      setSample(wantSample);
      setUsingCachedSchedule(false);
      if (!wantSample) void saveNetworkSnapshot(body as NetworkResponse);
    } catch (err) {
      if (request === networkRequest.current) {
        if (!wantSample) {
          const cached = await loadNetworkSnapshot();
          if (cached?.routes?.length && cached?.stops?.length) {
            setData(cached);
            setSample(false);
            setUsingCachedSchedule(true);
            setProblem('');
            return;
          }
        }
        setProblem(err instanceof Error ? err.message : 'Could not load bus network.');
      }
    } finally {
      if (request === networkRequest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const now = easternNow();
    const params = new URLSearchParams(window.location.search);
    const qSample = params.get('sample') === '1';
    setDate(params.get('date') && /^\d{4}-\d{2}-\d{2}$/.test(params.get('date')!) ? params.get('date')! : now.date);
    setTime(params.get('time') && /^\d{2}:\d{2}$/.test(params.get('time')!) ? params.get('time')! : now.time);
    if (params.get('mode') === 'arrive') setPlanMode('arrive');
    void reload(qSample);
  }, [reload]);

  const routes = useMemo(
    () => (data?.routes ? [...data.routes].sort((a, b) => a.shortName.localeCompare(b.shortName)) : []),
    [data]
  );
  const relevantRouteIds = useMemo(() => new Set(routes.map((r) => r.id)), [routes]);
  const stops = useMemo(
    () => data?.stops.filter((s) => s.routeIds.some((id) => relevantRouteIds.has(id))) || [],
    [data, relevantRouteIds]
  );
  const stopIndex = useMemo(() => new Map(stops.map((s) => [s.id, s])), [stops]);
  useEffect(() => {
    stopsRef.current = stops;
  }, [stops]);
  const routeIndex = useMemo(() => new Map(routes.map((r) => [r.id, r])), [routes]);
  const activeRoute = routeIndex.get(routeId);
  const shownStops = useMemo(
    () => (routeId === 'all' ? stops : stops.filter((s) => s.routeIds.includes(routeId))),
    [stops, routeId]
  );
  const selected = selectedStop ? stopIndex.get(selectedStop) : null;

  const fromError = selectionAttempted && !stopIndex.has(from) ? 'Choose an origin from the stop list.' : '';
  const toError =
    selectionAttempted && !stopIndex.has(to)
      ? 'Choose a destination from the stop list.'
      : from && from === to
        ? 'Origin and destination must be different stops.'
        : '';
  const selectionResetKey = `${selectionRevision}:${data?.feedUpdatedAt ?? ''}`;

  const stopResults = useMemo(() => {
    const q = stopQuery.trim().toLowerCase();
    if (!q) return [];
    return stops.filter((s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)).slice(0, 8);
  }, [stopQuery, stops]);

  const sortedOptions = useMemo(() => {
    if (!plan?.options.length) return [];
    const list = [...plan.options];
    if (sortBy === 'fastest') {
      list.sort((a, b) => a.durationMin - b.durationMin || a.transfers - b.transfers);
    } else if (sortBy === 'transfers') {
      list.sort(
        (a, b) =>
          a.transfers - b.transfers ||
          a.durationMin - b.durationMin ||
          a.legs.at(-1)!.arrivalMinutes - b.legs.at(-1)!.arrivalMinutes
      );
    } else if (plan.mode === 'arrive') {
      list.sort(
        (a, b) =>
          b.legs.at(-1)!.arrivalMinutes - a.legs.at(-1)!.arrivalMinutes ||
          a.durationMin - b.durationMin
      );
    }
    return list;
  }, [plan, sortBy]);

  const chosen: TripOption | undefined = sortedOptions[selectedOption] ?? sortedOptions[0];
  const fastest = sortedOptions.length ? Math.min(...sortedOptions.map((o) => o.durationMin)) : 0;

  // Apply URL query parameters once stops load (shareable links).
  useEffect(() => {
    if (urlApplied.current || !data || !stops.length) return;
    urlApplied.current = true;
    const params = new URLSearchParams(window.location.search);
    const qFrom = params.get('from');
    const qTo = params.get('to');
    if (qFrom && stopIndex.has(qFrom)) setFrom(qFrom);
    if (qTo && stopIndex.has(qTo)) setTo(qTo);
  }, [data, stops, stopIndex]);

  // Fetch upcoming scheduled departures when a stop is selected.
  useEffect(() => {
    if (!selectedStop || !data || !date || !time) {
      setDepartures(null);
      return;
    }
    const req = ++depRequest.current;
    setDepLoading(true);
    const q = new URLSearchParams({ stop: selectedStop, date, time, ...(sample ? { sample: '1' } : {}) });
    fetch(`/api/transit/departures?${q.toString()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (req === depRequest.current && body) setDepartures(body as DeparturesResponse);
      })
      .catch(() => {
        if (req === depRequest.current) setDepartures(null);
      })
      .finally(() => {
        if (req === depRequest.current) setDepLoading(false);
      });
  }, [selectedStop, data, date, time, sample]);

  const pendingSamplePlanRef = useRef(false);

  async function loadSample(autoPlan = false) {
    setSelectionNotice('');
    setSelectionAttempted(false);
    setLocationNote('');
    setShareNotice('');
    networkRequest.current++;
    setLoading(true);
    setProblem('');
    requestId.current++;
    setPlan(null);
    setSelectedStop(null);
    setPanelTab('plan');
    try {
      const res = await fetch('/api/transit/network?sample=1');
      if (!res.ok) throw Error('Sample unavailable');
      const nextData = await res.json();
      if (autoPlan) pendingSamplePlanRef.current = true;
      setData(nextData);
      setSample(true);
      setFrom('A');
      setTo('D');
      setDate('2026-11-12');
      setTime('08:55');
      setPlanMode('depart');
      setRouteId('all');
      setExpanded(true);
      requestAnimationFrame(() => {
        if (sheetRef.current) {
          sheetRef.current.scrollTop = 0;
          const details = sheetRef.current.querySelector('.tf-network');
          if (details) (details as HTMLDetailsElement).open = false;
        }
      });
    } catch {
      pendingSamplePlanRef.current = false;
      setProblem('The sample could not load. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!pendingSamplePlanRef.current || !sample || !data) return;
    if (from !== 'A' || to !== 'D' || !stopIndex.has('A') || !stopIndex.has('D')) return;
    pendingSamplePlanRef.current = false;
    void executePlan('A', 'D', '2026-11-12', '08:55', 'depart');
  }, [sample, data, from, to, stopIndex]);

  const trySampleRef = useRef<() => void>(() => {});
  trySampleRef.current = () => {
    void loadSample(true);
  };
  useEffect(() => {
    const handler = (event: Event) => {
      const slug = (event as CustomEvent<{ slug?: string }>).detail?.slug;
      if (slug === 'transitflow') trySampleRef.current();
    };
    window.addEventListener('portfolio:try-sample', handler);
    return () => window.removeEventListener('portfolio:try-sample', handler);
  }, []);

  // Initialize Leaflet map
  useEffect(() => {
    if (!div.current || map.current) return;
    let mounted = true;
    void import('leaflet').then((L) => {
      if (!mounted || !div.current) return;
      leaflet.current = L;
      const m = L.map(div.current, {
        zoomControl: false,
        scrollWheelZoom: false,
        fadeAnimation: false,
        zoomAnimation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        keyboard: true,
        preferCanvas: true,
      }).setView(MAP_CENTER, 13);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
        maxZoom: 19,
        subdomains: [],
      })
        .on('tileerror', (event) => {
          setTileError(true);
          event.tile.style.display = 'none';
        })
        .addTo(m);
      L.control.zoom({ position: 'bottomright' }).addTo(m);
      networkLayers.current = L.layerGroup().addTo(m);
      itineraryLayers.current = L.layerGroup().addTo(m);
      locationLayer.current = L.layerGroup().addTo(m);
      m.on('click', (ev: Leaflet.LeafletMouseEvent) => {
        const mode = pinModeRef.current;
        if (mode === 'none') return;
        const here = { lat: ev.latlng.lat, lon: ev.latlng.lng };
        const nearest = findNearestStops(here, stopsRef.current, 1)[0];
        if (!nearest) return;
        const pin: WalkPin = {
          lat: here.lat,
          lon: here.lon,
          label: mode === 'origin' ? 'Start pin' : 'Destination pin',
          source: 'pin',
        };
        if (mode === 'origin') {
          setOriginPin(pin);
          chooseStop(nearest.stop.id, 'from');
          setLocationNote(`Start pin set near ${nearest.stop.name} (~${nearest.meters} m straight-line, walk time estimated).`);
        } else {
          setDestPin(pin);
          chooseStop(nearest.stop.id, 'to');
          setLocationNote(`Destination pin set near ${nearest.stop.name} (~${nearest.meters} m straight-line, walk time estimated).`);
        }
        setPinMode('none');
      });
      map.current = m;
      setMapReady(true);
      window.requestAnimationFrame(() => m.invalidateSize());
    });
    return () => {
      mounted = false;
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
      leaflet.current = null;
    };
  }, []);

  // Draw network routes & stops
  useEffect(() => {
    const L = leaflet.current,
      m = map.current,
      layer = networkLayers.current;
    if (!L || !m || !layer || !data) return;
    layer.clearLayers();
    const drawn = routeId === 'all' ? routes : [activeRoute].filter((r): r is MapRoute => Boolean(r));
    for (const route of drawn) {
      if (route.shape.length >= 2) {
        L.polyline(route.shape, {
          color: route.color,
          weight: routeId === 'all' ? 2.8 : 5.5,
          opacity: chosen ? 0.28 : routeId === 'all' ? 0.65 : 0.94,
          interactive: true,
        })
          .bindTooltip(esc(`${route.shortName} · ${route.name}`), { sticky: true })
          .on('click', () => setRouteId(route.id))
          .addTo(layer);
      }
    }
    for (const s of shownStops) {
      const isSelected = s.id === selectedStop;
      const marker = L.circleMarker([s.lat, s.lon], {
        radius: isSelected ? 8.5 : routeId === 'all' ? 3.5 : 5.5,
        weight: isSelected ? 3 : 1.5,
        color: isSelected ? '#111214' : '#f7f7f5',
        fillColor: isSelected ? '#e8c594' : '#2d3748',
        fillOpacity: 1,
      }).bindTooltip(esc(`${s.name} (ID ${s.id})`), { direction: 'top', offset: [0, -6] });
      marker.on('click', () => setSelectedStop(s.id));
      marker.addTo(layer);
    }
  }, [data, routes, shownStops, routeId, activeRoute, selectedStop, chosen, mapReady]);

  // Fit active route cleanly
  useEffect(() => {
    const L = leaflet.current,
      m = map.current;
    if (!L || !m || !data || chosen) return;
    if (routeId === 'all') {
      m.setView(MAP_CENTER, 13, { animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches });
      return;
    }
    const r = routeIndex.get(routeId);
    if (!r) return;
    const pts = r.shape.length
      ? r.shape
      : r.stopIds
          .map((id) => stopIndex.get(id))
          .filter((x): x is MapStop => !!x)
          .map((s) => [s.lat, s.lon] as [number, number]);
    if (pts.length) {
      m.fitBounds(L.latLngBounds(pts), {
        padding: [40, 40],
        maxZoom: 14,
        animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      });
    }
  }, [routeId, data, routeIndex, stopIndex, chosen, mapReady]);

  // Highlight selected itinerary with clipped legs & distinct origin / transfer / destination markers
  useEffect(() => {
    const L = leaflet.current,
      m = map.current,
      layer = itineraryLayers.current;
    if (!L || !m || !layer) return;
    layer.clearLayers();
    if (!chosen) return;
    for (const leg of chosen.legs) {
      if (leg.shape.length >= 2) {
        // High-contrast dark casing underneath route color
        L.polyline(leg.shape, { color: '#111214', weight: 11, opacity: 0.85 }).addTo(layer);
        L.polyline(leg.shape, { color: leg.color, weight: 6.5, opacity: 0.98 }).addTo(layer);
      }
    }
    const firstLeg = chosen.legs[0];
    const lastLeg = chosen.legs.at(-1)!;
    const originStop = stopIndex.get(firstLeg.fromStopId);
    if (originStop) {
      L.circleMarker([originStop.lat, originStop.lon], {
        radius: 9.5,
        color: '#f7f7f5',
        weight: 3,
        fillColor: '#2ea085',
        fillOpacity: 1,
      })
        .bindTooltip(esc(`Origin · ${originStop.name}`))
        .addTo(layer);
    }
    for (let i = 0; i < chosen.legs.length - 1; i++) {
      const txStop = stopIndex.get(chosen.legs[i].toStopId);
      if (txStop) {
        L.circleMarker([txStop.lat, txStop.lon], {
          radius: 10.5,
          color: '#111214',
          weight: 3,
          fillColor: '#f2c14e',
          fillOpacity: 1,
        })
          .bindTooltip(esc(`Transfer · ${txStop.name}`))
          .addTo(layer);
      }
    }
    const destStop = stopIndex.get(lastLeg.toStopId);
    if (destStop) {
      L.circleMarker([destStop.lat, destStop.lon], {
        radius: 9.5,
        color: '#f7f7f5',
        weight: 3,
        fillColor: '#d96b62',
        fillOpacity: 1,
      })
        .bindTooltip(esc(`Destination · ${destStop.name}`))
        .addTo(layer);
    }

    const pts = chosen.legs.flatMap((x) => x.shape);
    if (pts.length) {
      m.fitBounds(L.latLngBounds(pts), {
        paddingTopLeft: window.innerWidth > 768 ? [430, 48] : [28, 28],
        paddingBottomRight: window.innerWidth > 768 ? [48, 48] : [28, Math.min(400, window.innerHeight * 0.42)],
        maxZoom: 15,
        animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      });
    }
  }, [chosen, stopIndex, mapReady]);

  // Draw dashed estimated walking legs & pins on map
  useEffect(() => {
    const L = leaflet.current,
      layer = locationLayer.current;
    if (!L || !layer) return;
    layer.clearLayers();
    if (originPin) {
      L.circleMarker([originPin.lat, originPin.lon], {
        radius: 8,
        color: '#f7f7f5',
        weight: 3,
        fillColor: '#4e8df5',
        fillOpacity: 1,
      })
        .bindTooltip(esc(`${originPin.label} (walk estimate)`))
        .addTo(layer);
      const fromStop = stopIndex.get(from);
      if (fromStop) {
        L.polyline(
          [
            [originPin.lat, originPin.lon],
            [fromStop.lat, fromStop.lon],
          ],
          { color: '#9cdbc7', weight: 3, dashArray: '6 8', opacity: 0.9 }
        )
          .bindTooltip('Estimated walk to stop (straight-line)')
          .addTo(layer);
      }
    }
    if (destPin) {
      L.circleMarker([destPin.lat, destPin.lon], {
        radius: 8,
        color: '#f7f7f5',
        weight: 3,
        fillColor: '#e07a6f',
        fillOpacity: 1,
      })
        .bindTooltip(esc(`${destPin.label} (walk estimate)`))
        .addTo(layer);
      const toStop = stopIndex.get(to);
      if (toStop) {
        L.polyline(
          [
            [toStop.lat, toStop.lon],
            [destPin.lat, destPin.lon],
          ],
          { color: '#f0b2a8', weight: 3, dashArray: '6 8', opacity: 0.9 }
        )
          .bindTooltip('Estimated walk from stop (straight-line)')
          .addTo(layer);
      }
    }
  }, [originPin, destPin, from, to, stopIndex, mapReady]);

  function focusStop(stop: MapStop) {
    setSelectedStop(stop.id);
    map.current?.setView([stop.lat, stop.lon], 16, {
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }

  function chooseStop(id: string, which: 'from' | 'to') {
    setSelectionAttempted(false);
    setSelectionNotice('');
    setShareNotice('');
    if (which === 'from') setFrom(id);
    else setTo(id);
    setPlan(null);
    setPlanError('');
    requestId.current++;
  }

  async function executePlan(
    targetFrom: string,
    targetTo: string,
    targetDate: string,
    targetTime: string,
    targetMode: PlanMode
  ) {
    setPlanError('');
    setPlan(null);
    setShareNotice('');
    setSelectionAttempted(true);
    if (!stopIndex.has(targetFrom) || !stopIndex.has(targetTo)) {
      setPlanError('Choose both an origin and a destination from the stop list.');
      document.getElementById(!stopIndex.has(targetFrom) ? 'tf-from' : 'tf-to')?.focus();
      return;
    }
    if (!targetDate || !targetTime) {
      setPlanError('Select a start, destination, date and time.');
      return;
    }
    if (targetFrom === targetTo) {
      setPlanError('Choose two different stops.');
      document.getElementById('tf-to')?.focus();
      return;
    }
    setPlanning(true);
    const request = ++requestId.current;
    try {
      const q = new URLSearchParams({
        from: targetFrom,
        to: targetTo,
        date: targetDate,
        time: targetTime,
        mode: targetMode,
        ...(sample ? { sample: '1' } : {}),
      });
      const res = await fetch(`/api/transit/plan?${q.toString()}`, { cache: 'no-store' });
      const result = await res.json();
      if (!res.ok) throw Error(result.error || 'Trip planner unavailable');
      if (request !== requestId.current) return;
      setPlan(result as PlanResponse);
      setSelectedOption(0);
      setSortBy('arrival');
      setExpanded(true);
      setPanelTab('plan');
      requestAnimationFrame(() =>
        sheetRef.current?.querySelector('.tf-results')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      );
    } catch (err) {
      if (request === requestId.current) {
        setPlanError(err instanceof Error ? err.message : 'Could not plan this trip.');
      }
    } finally {
      if (request === requestId.current) setPlanning(false);
    }
  }

  function searchTrip(e: FormEvent) {
    e.preventDefault();
    void executePlan(from, to, date, time, planMode);
  }

  function saveCurrentTrip() {
    if (!chosen || !plan) return;
    const fromStop = stopIndex.get(from);
    const toStop = stopIndex.get(to);
    if (!fromStop || !toStop) return;
    const summary = `${chosen.legs.map((l) => l.shortName || l.routeName.split(' · ')[0]).join(' → ')} · ${chosen.departure} → ${chosen.arrival}`;
    const entry: SavedTrip = {
      id: `T${Date.now().toString(36)}`,
      fromId: from,
      fromName: fromStop.name,
      toId: to,
      toName: toStop.name,
      date,
      time,
      mode: planMode,
      summary,
      option: chosen,
      sample,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    const next = [entry, ...savedTrips.filter((t) => !(t.fromId === from && t.toId === to && t.date === date && t.time === time))].slice(0, 15);
    persistSaved(next);
    setShareNotice('Trip saved locally.');
  }

  async function copyShareLink() {
    if (!from || !to) return;
    const url = new URL(window.location.href);
    url.search = new URLSearchParams({
      from,
      to,
      date,
      time,
      mode: planMode,
      ...(sample ? { sample: '1' } : {}),
    }).toString();
    try {
      await navigator.clipboard.writeText(url.toString());
      setShareNotice('Shareable trip link copied (schedule params only — no GPS data).');
    } catch {
      setShareNotice(`Copy this link manually: ${url.toString()}`);
    }
  }

  function reopenSavedTrip(trip: SavedTrip) {
    setPanelTab('plan');
    setFrom(trip.fromId);
    setTo(trip.toId);
    setDate(trip.date);
    setTime(trip.time);
    setPlanMode(trip.mode);
    setSelectionRevision((v) => v + 1);
    if (trip.sample && !sample) {
      setShareNotice('Switch to Explore sample scenario to re-query this synthetic trip.');
      return;
    }
    void executePlan(trip.fromId, trip.toId, trip.date, trip.time, trip.mode);
  }

  function locate() {
    if (!navigator.geolocation) {
      setLocationError('Location sharing is unavailable in this browser.');
      return;
    }
    setLocating(true);
    setLocationError('');
    setLocationNote('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setLocating(false);
        if (distanceKm(here, { lat: MAP_CENTER[0], lon: MAP_CENTER[1] }) > 18) {
          setLocationError('You appear to be outside the Blacksburg map area. Try dropping a map pin instead.');
          return;
        }
        map.current?.setView([here.lat, here.lon], 15, {
          animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        });
        const ranked = findNearestStops(here, stops, 1);
        if (ranked[0]) {
          const walkEst = estimateWalkLeg({ ...here, label: 'My location', source: 'location' }, ranked[0].stop, 'to-stop');
          setOriginPin({ ...here, label: 'My location', source: 'location' });
          setSelectedStop(ranked[0].stop.id);
          chooseStop(ranked[0].stop.id, 'from');
          setLocationNote(
            `Nearest stop: ${ranked[0].stop.name} (${walkEst.label} — not a turn-by-turn street route).`
          );
        }
      },
      () => {
        setLocating(false);
        setLocationError('Location permission was denied. Drop a map pin or search stops manually — everything still works.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
    );
  }

  return (
    <section className="tf-app" aria-label="Interactive Blacksburg bus map">
      <header className="tf-head">
        <strong>
          transitflow<span>.</span>
        </strong>
        <span>Blacksburg, Virginia</span>
        <small role="status">
          {isOffline || usingCachedSchedule
            ? 'Offline · cached schedule'
            : loading
              ? 'Loading routes…'
              : sample
                ? 'Sample scenario · not for travel'
                : problem
                  ? 'Schedule unavailable'
                  : liveStatus?.source === 'live'
                    ? `Live · ${liveStatus.ageSeconds ?? 0}s ago`
                    : 'Scheduled · no public live feed'}
        </small>
      </header>

      <div className="tf-layout">
        <div
          className="tf-geographic-map"
          ref={div}
          role="region"
          aria-label="Blacksburg map. Choose stops with the From and To controls for keyboard access."
        />
        {tileError && (
          <p className="tf-tile-error" role="status">
            Map background unavailable. Route lines and stop selectors still work.
          </p>
        )}
        <button
          className="tf-reset"
          onClick={() => {
            setRouteId('all');
            setSelectedStop(null);
            setPlan(null);
            map.current?.setView(MAP_CENTER, 13);
          }}
        >
          Reset map
        </button>

        <aside className={`tf-side ${expanded ? 'is-expanded' : ''}`} aria-label="Trip planner">
          <button className="tf-sheet-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Collapse directions ↓' : 'Plan your trip ↑'}
          </button>

          <div ref={sheetRef} className="tf-sheet-content">
            <div className="tf-panel-tabs" role="tablist" aria-label="Planner sections">
              <button
                type="button"
                role="tab"
                aria-selected={panelTab === 'plan'}
                onClick={() => setPanelTab('plan')}
              >
                Plan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={panelTab === 'saved'}
                onClick={() => setPanelTab('saved')}
              >
                Saved ({savedTrips.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={panelTab === 'text'}
                onClick={() => setPanelTab('text')}
              >
                Text view
              </button>
            </div>

            {panelTab === 'text' ? (
              <div className="tf-text-view" aria-label="Text alternative to the transit map">
                <h2>Text directory &amp; directions</h2>
                <p className="tf-saved-lead">
                  Full keyboard and screen-reader alternative to the visual map ({routes.length} routes, {stops.length}{' '}
                  stops).
                </p>

                {chosen && (
                  <section aria-label="Selected trip table" className="tf-text-section">
                    <h3>Selected trip legs</h3>
                    <table className="tf-a11y-table">
                      <thead>
                        <tr>
                          <th scope="col">Route</th>
                          <th scope="col">Board</th>
                          <th scope="col">Alight</th>
                          <th scope="col">Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        {chosen.legs.map((leg, idx) => (
                          <tr key={idx}>
                            <td>{leg.shortName || leg.routeName}</td>
                            <td>
                              {leg.fromName} ({leg.departure})
                            </td>
                            <td>
                              {leg.toName} ({leg.arrival})
                            </td>
                            <td>{liveStatus?.source === 'live' ? 'Live' : 'Scheduled'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                )}

                <section aria-label="Published routes" className="tf-text-section">
                  <h3>Routes ({routes.length})</h3>
                  <table className="tf-a11y-table">
                    <thead>
                      <tr>
                        <th scope="col">Code</th>
                        <th scope="col">Name</th>
                        <th scope="col">Stops</th>
                      </tr>
                    </thead>
                    <tbody>
                      {routes.map((r) => (
                        <tr key={r.id}>
                          <td>{r.shortName}</td>
                          <td>{r.name}</td>
                          <td>{r.stopIds.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section aria-label="Stop directory" className="tf-text-section">
                  <h3>Stops</h3>
                  <label htmlFor="tf-text-stop-filter" className="sr-only">
                    Filter stops in text view
                  </label>
                  <input
                    id="tf-text-stop-filter"
                    type="search"
                    value={textFilter}
                    onChange={(e) => setTextFilter(e.target.value)}
                    placeholder="Filter stop name or ID"
                    className="tf-text-filter"
                  />
                  <ul className="tf-text-stop-list">
                    {stops
                      .filter((s) => {
                        const q = textFilter.trim().toLowerCase();
                        return !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
                      })
                      .slice(0, 24)
                      .map((s) => (
                        <li key={s.id}>
                          <div>
                            <strong>{s.name}</strong>
                            <small>ID {s.id}</small>
                          </div>
                          <div className="tf-text-stop-btns">
                            <button
                              type="button"
                              onClick={() => {
                                chooseStop(s.id, 'from');
                                setPanelTab('plan');
                              }}
                            >
                              Start
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                chooseStop(s.id, 'to');
                                setPanelTab('plan');
                              }}
                            >
                              End
                            </button>
                          </div>
                        </li>
                      ))}
                  </ul>
                </section>
              </div>
            ) : panelTab === 'saved' ? (
              <div className="tf-saved-panel">
                <h2>Saved trips</h2>
                <p className="tf-saved-lead">
                  Stored locally in this browser. Reopen any trip to re-check it against the available schedule.
                </p>
                {savedTrips.length ? (
                  <div className="tf-saved-list">
                    {savedTrips.map((trip) => {
                      const outOfRange =
                        !sample &&
                        data?.calendarEnd &&
                        !trip.sample &&
                        trip.date > data.calendarEnd;
                      return (
                        <article key={trip.id} className="tf-saved-card">
                          <strong>
                            {trip.fromName} → {trip.toName}
                          </strong>
                          <span>
                            {trip.date} · {trip.mode === 'arrive' ? 'Arrive by' : 'Leave after'} {trip.time} ET
                            {trip.sample ? ' · Sample' : ''}
                          </span>
                          <small>{trip.summary}</small>
                          {trip.option && (
                            <details className="tf-leg-stops">
                              <summary>View saved directions ({trip.option.legs.length} {trip.option.legs.length === 1 ? 'leg' : 'legs'})</summary>
                              <ul>
                                {trip.option.legs.map((l, idx) => (
                                  <li key={idx}>
                                    <span>
                                      {l.shortName || l.routeName}: {l.fromName} → {l.toName}
                                    </span>
                                    <small>{l.departure}–{l.arrival}</small>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                          {outOfRange && (
                            <p className="tf-stale-note">Outside current feed coverage — verify schedule before travel.</p>
                          )}
                          <div className="tf-saved-actions">
                            <button type="button" onClick={() => reopenSavedTrip(trip)}>
                              Re-check trip
                            </button>
                            <button
                              type="button"
                              onClick={() => persistSaved(savedTrips.filter((t) => t.id !== trip.id))}
                            >
                              Delete
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="tf-empty-note">Plan a trip and select “Save trip” to revisit it here.</p>
                )}
              </div>
            ) : (
              <>
                {(isOffline || usingCachedSchedule) && (
                  <div className="tf-banner-warn" role="status">
                    <strong>Offline mode</strong>
                    <p>Showing your cached Blacksburg schedule and saved trips. Live trip queries resume when connected.</p>
                  </div>
                )}
                {data && !sample && data.isFeedExpired && (
                  <div className="tf-banner-warn" role="alert">
                    <strong>Schedule feed expired ({data.calendarEnd})</strong>
                    <p>Check ridebt.org/schedules for updated Blacksburg Transit service before traveling.</p>
                  </div>
                )}
                {data && !sample && !data.isFeedExpired && data.serviceActiveToday === false && (
                  <div className="tf-banner-warn" role="status">
                    <strong>No service today</strong>
                    <p>
                      {data.nextServiceDate
                        ? `Next scheduled service starts ${data.nextServiceDate}.`
                        : 'No scheduled service found within the current feed.'}
                    </p>
                  </div>
                )}
                <h2>Where are you heading?</h2>
                {!plan && (
                  <p className="tf-contextual-hint">
                    {!stopIndex.has(from)
                      ? 'Choose a starting stop to begin.'
                      : !stopIndex.has(to)
                        ? 'Now choose a destination stop.'
                        : 'Check your travel date and time, then select Find Routes.'}
                  </p>
                )}
                <form onSubmit={searchTrip} className="tf-trip-form">
                  <TransitStopCombobox
                    id="tf-from"
                    label="From"
                    kind="origin"
                    value={from}
                    stops={stops}
                    onChange={(id) => chooseStop(id, 'from')}
                    disabled={loading || !stops.length}
                    error={fromError}
                    resetKey={selectionResetKey}
                  />
                  <div className="tf-location-actions">
                    <button type="button" onClick={locate} disabled={locating || !data}>
                      {locating ? 'Locating…' : 'Use My Location'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={pinMode === 'origin'}
                      onClick={() => setPinMode((m) => (m === 'origin' ? 'none' : 'origin'))}
                      disabled={!data}
                    >
                      {pinMode === 'origin' ? 'Tap map…' : 'Start pin'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={pinMode === 'destination'}
                      onClick={() => setPinMode((m) => (m === 'destination' ? 'none' : 'destination'))}
                      disabled={!data}
                    >
                      {pinMode === 'destination' ? 'Tap map…' : 'End pin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        requestId.current++;
                        setFrom(to);
                        setTo(from);
                        setOriginPin(destPin);
                        setDestPin(originPin);
                        setPlan(null);
                        setPlanError('');
                        setSelectionAttempted(false);
                        setSelectionRevision((value) => value + 1);
                        setSelectionNotice(
                          `Swapped. Origin: ${stopIndex.get(to)?.name ?? 'not selected'}. Destination: ${stopIndex.get(from)?.name ?? 'not selected'}.`
                        );
                      }}
                      disabled={!from && !to}
                      aria-label="Swap locations"
                    >
                      ⇅ Swap
                    </button>
                  </div>
                  {(originPin || destPin) && (
                    <div className="tf-pin-chips" role="status">
                      {originPin && (
                        <span>
                          {originPin.label}
                          <button type="button" aria-label="Clear start pin" onClick={() => setOriginPin(null)}>
                            ×
                          </button>
                        </span>
                      )}
                      {destPin && (
                        <span>
                          {destPin.label}
                          <button type="button" aria-label="Clear end pin" onClick={() => setDestPin(null)}>
                            ×
                          </button>
                        </span>
                      )}
                    </div>
                  )}
                  <TransitStopCombobox
                    id="tf-to"
                    label="To"
                    kind="destination"
                    value={to}
                    stops={stops}
                    onChange={(id) => chooseStop(id, 'to')}
                    disabled={loading || !stops.length}
                    error={toError}
                    resetKey={selectionResetKey}
                  />
                  {selectionNotice && (
                    <p className="tf-selection-notice" role="status">
                      {selectionNotice}
                    </p>
                  )}
                  {locationNote && (
                    <p className="tf-selection-notice" role="status">
                      {locationNote}
                    </p>
                  )}

                  <div className="tf-time-mode" role="group" aria-label="Time preference">
                    <button
                      type="button"
                      aria-pressed={planMode === 'depart'}
                      onClick={() => {
                        setPlanMode('depart');
                        setPlan(null);
                      }}
                    >
                      Leave at
                    </button>
                    <button
                      type="button"
                      aria-pressed={planMode === 'arrive'}
                      onClick={() => {
                        setPlanMode('arrive');
                        setPlan(null);
                      }}
                    >
                      Arrive by
                    </button>
                  </div>

                  <div className="tf-date-grid">
                    <label>
                      Travel date
                      <input
                        id="tf-date"
                        type="date"
                        value={date}
                        onChange={(e) => {
                          requestId.current++;
                          setDate(e.target.value);
                          setPlan(null);
                        }}
                        required
                      />
                    </label>
                    <label>
                      {planMode === 'arrive' ? 'Arrive by · ET' : 'Leave at · ET'}
                      <input
                        id="tf-time"
                        type="time"
                        value={time}
                        onChange={(e) => {
                          requestId.current++;
                          setTime(e.target.value);
                          setPlan(null);
                        }}
                        required
                      />
                    </label>
                  </div>
                  <button className="tf-primary" type="submit" disabled={planning || !data}>
                    {planning ? 'Finding routes…' : 'Find Routes'}
                  </button>
                </form>

                {locationError && (
                  <p className="tf-alert" role="status">
                    {locationError}
                  </p>
                )}
                {planError && (
                  <p className="tf-alert" role="alert">
                    {planError}
                  </p>
                )}
                {shareNotice && (
                  <p className="tf-selection-notice" role="status">
                    {shareNotice}
                  </p>
                )}
                {sample && (
                  <p className="tf-sample">
                    Sample scenario · synthetic timetable and stops, not valid for travel. Try Sample origin → Sample
                    north stop at 08:55.
                  </p>
                )}
                {problem && (
                  <div className="tf-alert" role="status">
                    <p>{problem}</p>
                    <button onClick={() => void reload(false)}>Retry published schedules</button>
                    <button onClick={() => void loadSample()}>Explore sample scenario</button>
                  </div>
                )}

                {!problem && (
                  <details className="tf-network">
                    <summary>Network &amp; schedule details</summary>
                    <label htmlFor="tf-stop-search">Find a stop</label>
                    <input
                      id="tf-stop-search"
                      type="search"
                      value={stopQuery}
                      onChange={(e) => setStopQuery(e.target.value)}
                      placeholder="Stop name or number"
                      disabled={!data}
                    />
                    {stopQuery && (
                      <div className="tf-suggestions">
                        {stopResults.length ? (
                          stopResults.map((s) => (
                            <button
                              key={s.id}
                              onClick={() => {
                                focusStop(s);
                                setStopQuery('');
                              }}
                            >
                              {s.name} <small>ID {s.id}</small>
                            </button>
                          ))
                        ) : (
                          <p>No matching stops.</p>
                        )}
                      </div>
                    )}
                    <label>
                      Show route
                      <select value={routeId} onChange={(e) => setRouteId(e.target.value)}>
                        <option value="all">All routes ({routes.length})</option>
                        {routes.map((r) => (
                          <option value={r.id} key={r.id}>
                            {r.shortName} · {r.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {data?.calendarStart && data?.calendarEnd && (
                      <p className="tf-coverage">
                        Published coverage: {data.calendarStart} to {data.calendarEnd}
                        {data.feedVersion ? ` (${data.feedVersion})` : ''}
                      </p>
                    )}
                    <p>{data?.notice ?? 'Loading the published timetable.'}</p>
                    {liveStatus && <p className="tf-live-note">{liveStatus.message}</p>}
                    <a href={BT_SCHEDULES} target="_blank" rel="noopener noreferrer">
                      Official BT schedules ↗
                    </a>
                    <button onClick={() => void loadSample()}>Explore sample scenario</button>
                    {sample && <button onClick={() => void reload(false)}>Use published schedules</button>}
                  </details>
                )}

                {selected && (
                  <div className="tf-stop-focus" aria-label={`Stop details for ${selected.name}`}>
                    <div className="tf-stop-focus-head">
                      <strong>{selected.name}</strong>
                      <small>Stop ID {selected.id}</small>
                    </div>
                    <div className="tf-stop-routes">
                      {selected.routeIds.map((rid) => {
                        const r = routeIndex.get(rid);
                        return r ? <RouteBadge key={rid} shortName={r.shortName} color={r.color} /> : null;
                      })}
                    </div>
                    <p>
                      Boarding accessibility:{' '}
                      {selected.wheelchair === 'unknown'
                        ? 'Not specified'
                        : selected.wheelchair === 'yes'
                          ? 'Listed accessible'
                          : 'Listed inaccessible'}
                    </p>
                    {depLoading ? (
                      <p className="tf-dep-note">Loading scheduled departures…</p>
                    ) : departures && departures.departures.length > 0 ? (
                      <div className="tf-departures">
                        <span>Upcoming scheduled departures</span>
                        <ul>
                          {departures.departures.slice(0, 4).map((d) => (
                            <li key={`${d.tripId}-${d.departure}`}>
                              <RouteBadge shortName={d.shortName} color={d.color} />
                              <span>{d.headsign}</span>
                              <strong>{d.departure}</strong>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : departures ? (
                      <p className="tf-dep-note">{departures.message}</p>
                    ) : null}
                    <div className="tf-stop-actions">
                      <button onClick={() => chooseStop(selected.id, 'from')}>Start here</button>
                      <button onClick={() => chooseStop(selected.id, 'to')}>Go here</button>
                    </div>
                  </div>
                )}

                {plan && (
                  <section className="tf-results" aria-live="polite">
                    <div className="tf-results-head">
                      <h3>
                        {sortedOptions.length
                          ? `${sortedOptions.length} scheduled ${sortedOptions.length === 1 ? 'route' : 'routes'}`
                          : plan.serviceActive === false
                            ? 'No service on this date'
                            : 'No routes found'}
                      </h3>
                      {sortedOptions.length > 1 && (
                        <select
                          aria-label="Sort routes"
                          value={sortBy}
                          onChange={(e) => {
                            setSortBy(e.target.value as SortKey);
                            setSelectedOption(0);
                          }}
                        >
                          <option value="arrival">{plan.mode === 'arrive' ? 'Latest arrival ≤ target' : 'Earliest arrival'}</option>
                          <option value="fastest">Fastest ride</option>
                          <option value="transfers">Fewest transfers</option>
                        </select>
                      )}
                    </div>
                    <p className="tf-mode-summary">
                      {plan.mode === 'arrive'
                        ? `Arriving by ${plan.requestedTime} ET · ${plan.date}`
                        : `Leaving at or after ${plan.requestedTime} ET · ${plan.date}`}
                    </p>
                    {!sortedOptions.length && (
                      <>
                        <p>{plan.message}</p>
                        {plan.nextAvailableTrip && (
                          <div className="tf-next-trip-card">
                            <strong>Next available trip</strong>
                            <p>
                              {plan.nextAvailableTrip.date} · {plan.nextAvailableTrip.departure} →{' '}
                              {plan.nextAvailableTrip.arrival} ({plan.nextAvailableTrip.durationMin} min ·{' '}
                              {plan.nextAvailableTrip.routeNames.join(' → ')})
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                const nt = plan.nextAvailableTrip!;
                                setDate(nt.date);
                                setTime(nt.departure.replace(/\s*\+1 day$/, ''));
                                setPlanMode('depart');
                                void executePlan(from, to, nt.date, nt.departure.replace(/\s*\+1 day$/, ''), 'depart');
                              }}
                            >
                              Check {plan.nextAvailableTrip.date} at {plan.nextAvailableTrip.departure}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                    {sortedOptions.map((opt, i) => (
                      <button
                        key={i}
                        className="tf-trip-option"
                        aria-pressed={selectedOption === i}
                        onClick={() => setSelectedOption(i)}
                      >
                        <span className="tf-option-title">
                          <span className="tf-option-badges">
                            {opt.legs.map((l, idx) => (
                              <span key={idx} className="tf-badge-pair">
                                <RouteBadge
                                  shortName={l.shortName || l.routeName.split(' · ')[0]}
                                  color={l.color}
                                />
                                {idx < opt.legs.length - 1 && <span aria-hidden="true">→</span>}
                              </span>
                            ))}
                          </span>
                          {opt.durationMin === fastest && sortedOptions.length > 1 && <small>Fastest ride</small>}
                        </span>
                        <strong>
                          {opt.departure} → {opt.arrival}
                        </strong>
                        <span className="tf-option-meta">
                          {opt.durationMin} min ·{' '}
                          {opt.transfers
                            ? `${opt.transfers} transfer${opt.waitMin?.[0] !== undefined ? ` (${opt.waitMin[0]}m wait)` : ''}`
                            : 'Direct'}{' '}
                          {opt.totalStops ? `· ${opt.totalStops} ${opt.totalStops === 1 ? 'stop' : 'stops'}` : ''} ·
                          scheduled
                        </span>
                      </button>
                    ))}

                    {chosen && (
                      <>
                        <div className="tf-trip-actions">
                          <button type="button" onClick={saveCurrentTrip}>
                            Save trip
                          </button>
                          <button type="button" onClick={() => void copyShareLink()}>
                            Copy link
                          </button>
                        </div>
                        <ol className="tf-directions">
                          {originPin && stopIndex.get(chosen.legs[0].fromStopId) && (() => {
                            const w = estimateWalkLeg(originPin, stopIndex.get(chosen.legs[0].fromStopId)!, 'to-stop');
                            return (
                              <li className="tf-walk-leg">
                                <strong>{w.label}</strong>
                                <p>
                                  From {originPin.label} to {w.stopName}. Leave around{' '}
                                  {shiftClockLabel(chosen.legs[0].departure, -w.estMinutes)} (estimate).
                                </p>
                              </li>
                            );
                          })()}
                          {chosen.legs.map((leg, i) => (
                            <li key={i}>
                              <div className="tf-leg-head">
                                <RouteBadge
                                  shortName={leg.shortName || leg.routeName.split(' · ')[0]}
                                  color={leg.color}
                                />
                                <strong>{leg.routeName}</strong>
                              </div>
                              <p>
                                Board at {leg.fromName}, {leg.departure}. Get off at {leg.toName}, {leg.arrival}.{' '}
                                <span className="tf-tag-sched">Scheduled</span>
                              </p>
                              {leg.stops && leg.stops.length > 2 && (
                                <details className="tf-leg-stops">
                                  <summary>
                                    {leg.stops.length - 2} intermediate{' '}
                                    {leg.stops.length - 2 === 1 ? 'stop' : 'stops'}
                                  </summary>
                                  <ul>
                                    {leg.stops.slice(1, -1).map((st) => (
                                      <li key={`${st.id}-${st.departure}`}>
                                        <span>{st.name}</span>
                                        <small>{st.departure}</small>
                                      </li>
                                    ))}
                                  </ul>
                                </details>
                              )}
                              {i < chosen.legs.length - 1 && (
                                <small className="tf-transfer-note">
                                  Transfer at this same stop ({leg.toName})
                                  {chosen.waitMin?.[i] !== undefined ? ` · ${chosen.waitMin[i]} min wait` : ''}.
                                </small>
                              )}
                            </li>
                          ))}
                          {destPin && stopIndex.get(chosen.legs.at(-1)!.toStopId) && (() => {
                            const last = chosen.legs.at(-1)!;
                            const w = estimateWalkLeg(destPin, stopIndex.get(last.toStopId)!, 'from-stop');
                            return (
                              <li className="tf-walk-leg">
                                <strong>{w.label}</strong>
                                <p>
                                  From {w.stopName} to {destPin.label}. Arrive around{' '}
                                  {shiftClockLabel(last.arrival, w.estMinutes)} (estimate).
                                </p>
                              </li>
                            );
                          })()}
                        </ol>
                      </>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
