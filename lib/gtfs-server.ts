import { fixtureFiles } from './transit-fixture';
import { strFromU8, unzipSync } from 'fflate';
import type {
  DeparturesResponse,
  LegStop,
  MapRoute,
  MapStop,
  NetworkResponse,
  PlanMode,
  PlanResponse,
  Point,
  StopDeparture,
  TripLeg,
  TripOption,
} from './gtfs-public';

const FEED_URLS = [
  'https://www.bt4uclassic.org/gtfs/google_transit.zip',
  'http://www.bt4uclassic.org/gtfs/google_transit.zip',
];

type RecordRow = Record<string, string>;
type STrip = { id: string; routeId: string; serviceId: string; shapeId: string; headsign: string; stops: STime[] };
type STime = { stopId: string; arrival: number; departure: number; sequence: number };
type Cal = { days: boolean[]; start: string; end: string };
type ParsedFeed = {
  network: NetworkResponse;
  trips: STrip[];
  shapes: Map<string, Point[]>;
  routes: Map<string, MapRoute>;
  stops: Map<string, MapStop>;
  calendars: Map<string, Cal>;
  exceptions: Map<string, Map<string, boolean>>;
  tripByStop: Map<string, STrip[]>;
  minTransfers: Map<string, number>;
};

let memo: Promise<ParsedFeed> | null = null;
let created = 0;

function csv(text: string): RecordRow[] {
  // Handles commas, quoted fields, escaped quotes and CRLF in the GTFS CSV format.
  const rows: string[][] = [];
  let fields: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === ',' && !quoted) {
      fields.push(cell);
      cell = '';
    } else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      fields.push(cell);
      if (fields.some(Boolean)) rows.push(fields);
      fields = [];
      cell = '';
    } else cell += c;
  }
  fields.push(cell);
  if (fields.some(Boolean)) rows.push(fields);
  const headers = (rows.shift() ?? []).map((x) => x.trim().replace(/^\ufeff/, ''));
  return rows.map((values) => Object.fromEntries(headers.map((h, i) => [h, (values[i] ?? '').trim()])));
}

const day = (d: string) => d.replaceAll('-', '');
const iso = (d: string) => (/^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : null);
const mins = (hms: string) => {
  const parts = hms.split(':').map(Number);
  if (parts.length < 2) return -1;
  const [h, m] = parts;
  return Number.isFinite(h) && Number.isFinite(m) && h >= 0 && m >= 0 && m < 60 ? h * 60 + m : -1;
};

function fmt(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}${h >= 24 ? ' +1 day' : ''}`;
}

function isValidIsoDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const safeHex = (color: string, fallback: string) => (/^[0-9a-fA-F]{6}$/.test(color) ? `#${color}` : fallback);

function simplify(points: Point[], minGap = 0.00013): Point[] {
  if (points.length <= 3) return points;
  const out: Point[] = [points[0]];
  let last = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const latDist = p[0] - last[0];
    const lonDist = (p[1] - last[1]) * 0.81;
    if (latDist * latDist + lonDist * lonDist >= minGap * minGap) {
      out.push(p);
      last = p;
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function nearestShapeIndex(shape: Point[], stop: MapStop, startIdx = 0): number {
  let bestIdx = startIdx;
  let bestDist = Infinity;
  for (let i = startIdx; i < shape.length; i++) {
    const dLat = shape[i][0] - stop.lat;
    const dLon = (shape[i][1] - stop.lon) * 0.81;
    const dist = dLat * dLat + dLon * dLon;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/** Clip published trip shape between board & alight stops without inventing geometry. */
function sliceShape(shape: Point[], fromStop: MapStop, toStop: MapStop): Point[] {
  if (shape.length < 2) return shape;
  const start = nearestShapeIndex(shape, fromStop, 0);
  const end = nearestShapeIndex(shape, toStop, start);
  if (end <= start) return shape;
  const sliced = shape.slice(start, end + 1);
  return sliced.length >= 2 ? sliced : shape;
}

async function download(): Promise<{ files: Record<string, Uint8Array>; url: string }> {
  let last = '';
  for (const url of FEED_URLS) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(18000),
        headers: { 'User-Agent': 'TransitFlow-Portfolio/1.0 (GTFS demo; source ridebt.org)' },
      });
      if (!res.ok) throw Error(`HTTP ${res.status}`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > 24_000_000) throw Error('Unexpected feed size');
      const files = unzipSync(bytes);
      if (!files['stops.txt'] || !files['routes.txt'] || !files['trips.txt'] || !files['stop_times.txt']) {
        throw Error('Required GTFS files missing');
      }
      return { files, url };
    } catch (err) {
      last = err instanceof Error ? err.message : 'Network error';
    }
  }
  throw Error(
    `Blacksburg Transit's schedule download is unavailable (${last}). Open ridebt.org/schedules for current service information.`
  );
}

function activeService(feed: ParsedFeed, service: string, date: string): boolean {
  const key = day(date);
  const override = feed.exceptions.get(service)?.get(key);
  if (override !== undefined) return override;
  const cal = feed.calendars.get(service);
  if (!cal || key < cal.start || key > cal.end) return false;
  // JavaScript UTC day: Sunday=0, Monday=1; GTFS Monday=0.
  const dateObj = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(dateObj.valueOf())) return false;
  return cal.days[(dateObj.getUTCDay() + 6) % 7];
}

function parse(files: Record<string, Uint8Array>, url: string): ParsedFeed {
  const read = (f: string) => (files[f] ? csv(strFromU8(files[f])) : []);
  const rowsRoutes = read('routes.txt');
  const rowsStops = read('stops.txt');
  const rowsTrips = read('trips.txt');
  const rowsTimes = read('stop_times.txt');
  const rowsShape = read('shapes.txt');
  const rowsCalendar = read('calendar.txt');
  const rowsExceptions = read('calendar_dates.txt');
  const rowsTransfers = read('transfers.txt');
  const rowsInfo = read('feed_info.txt');

  const shapesUnsorted = new Map<string, { coord: Point; order: number }[]>();
  for (const r of rowsShape) {
    const lat = Number(r.shape_pt_lat);
    const lon = Number(r.shape_pt_lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (!shapesUnsorted.has(r.shape_id)) shapesUnsorted.set(r.shape_id, []);
    shapesUnsorted.get(r.shape_id)!.push({ coord: [lat, lon], order: Number(r.shape_pt_sequence) || 0 });
  }
  const shapes = new Map<string, Point[]>();
  for (const [id, pts] of shapesUnsorted) {
    pts.sort((a, b) => a.order - b.order);
    shapes.set(id, simplify(pts.map((p) => p.coord)));
  }

  const routes = new Map<string, MapRoute>();
  for (const r of rowsRoutes) {
    routes.set(r.route_id, {
      id: r.route_id,
      shortName: r.route_short_name || r.route_id,
      name: r.route_long_name || r.route_short_name || 'Bus route',
      color: safeHex(r.route_color, '#316C91'),
      textColor: safeHex(r.route_text_color, '#FFFFFF'),
      shape: [],
      stopIds: [],
      shapeKind: 'unavailable',
    });
  }

  const stops = new Map<string, MapStop>();
  for (const r of rowsStops) {
    const lat = Number(r.stop_lat);
    const lon = Number(r.stop_lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    stops.set(r.stop_id, {
      id: r.stop_id,
      name: r.stop_name || 'Bus stop',
      lat,
      lon,
      wheelchair: r.wheelchair_boarding === '1' ? 'yes' : r.wheelchair_boarding === '2' ? 'no' : 'unknown',
      routeIds: [],
    });
  }

  const trips = new Map<string, STrip>();
  for (const r of rowsTrips) {
    if (!routes.has(r.route_id)) continue;
    trips.set(r.trip_id, {
      id: r.trip_id,
      routeId: r.route_id,
      serviceId: r.service_id,
      shapeId: r.shape_id,
      headsign: r.trip_headsign || '',
      stops: [],
    });
  }
  for (const r of rowsTimes) {
    const trip = trips.get(r.trip_id);
    if (!trip || !stops.has(r.stop_id)) continue;
    const arrival = mins(r.arrival_time);
    const departure = mins(r.departure_time);
    if (arrival < 0 || departure < 0) continue;
    trip.stops.push({ stopId: r.stop_id, arrival, departure, sequence: Number(r.stop_sequence) || 0 });
  }

  const frequency = new Map<string, Map<string, number>>();
  const routeStopIds = new Map<string, Set<string>>();
  const routeIdForStop = new Map<string, Set<string>>();
  const tripByStop = new Map<string, STrip[]>();
  for (const t of trips.values()) {
    t.stops.sort((a, b) => a.sequence - b.sequence);
    if (t.shapeId) {
      if (!frequency.has(t.routeId)) frequency.set(t.routeId, new Map());
      const counts = frequency.get(t.routeId)!;
      counts.set(t.shapeId, (counts.get(t.shapeId) || 0) + 1);
    }
    if (!routeStopIds.has(t.routeId)) routeStopIds.set(t.routeId, new Set());
    const seenInTrip = new Set<string>();
    for (const row of t.stops) {
      routeStopIds.get(t.routeId)!.add(row.stopId);
      if (!routeIdForStop.has(row.stopId)) routeIdForStop.set(row.stopId, new Set());
      routeIdForStop.get(row.stopId)!.add(t.routeId);
      if (!seenInTrip.has(row.stopId)) {
        seenInTrip.add(row.stopId);
        if (!tripByStop.has(row.stopId)) tripByStop.set(row.stopId, []);
        tripByStop.get(row.stopId)!.push(t);
      }
    }
  }

  for (const r of routes.values()) {
    r.stopIds = Array.from(routeStopIds.get(r.id) || []);
    const mostCommon = Array.from(frequency.get(r.id) || []).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (mostCommon && shapes.has(mostCommon)) {
      r.shape = shapes.get(mostCommon)!;
      r.shapeKind = 'published';
    }
  }
  for (const s of stops.values()) s.routeIds = Array.from(routeIdForStop.get(s.id) || []);

  const calendars = new Map<string, Cal>();
  for (const r of rowsCalendar) {
    calendars.set(r.service_id, {
      start: r.start_date,
      end: r.end_date,
      days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((k) => r[k] === '1'),
    });
  }
  const exceptions = new Map<string, Map<string, boolean>>();
  for (const r of rowsExceptions) {
    if (!exceptions.has(r.service_id)) exceptions.set(r.service_id, new Map());
    exceptions.get(r.service_id)!.set(r.date, r.exception_type === '1');
  }

  // Respect published identical-stop min_transfer_time when available.
  const minTransfers = new Map<string, number>();
  for (const r of rowsTransfers) {
    if (r.from_stop_id && r.to_stop_id && r.from_stop_id === r.to_stop_id && r.transfer_type === '2') {
      const sec = Number(r.min_transfer_time);
      if (Number.isFinite(sec) && sec > 0) minTransfers.set(r.from_stop_id, Math.ceil(sec / 60));
    }
  }

  const infoStart = rowsInfo[0]?.feed_start_date;
  const infoEnd = rowsInfo[0]?.feed_end_date;
  const dateKeys = [
    ...(infoStart ? [infoStart] : []),
    ...rowsCalendar.map((r) => r.start_date),
    ...rowsExceptions.filter((r) => r.exception_type === '1').map((r) => r.date),
  ].filter((v) => /^\d{8}$/.test(v));
  const endKeys = [
    ...(infoEnd ? [infoEnd] : []),
    ...rowsCalendar.map((r) => r.end_date),
    ...rowsExceptions.filter((r) => r.exception_type === '1').map((r) => r.date),
  ].filter((v) => /^\d{8}$/.test(v));
  const start = iso(dateKeys.sort()[0] || '');
  const end = iso(endKeys.sort().at(-1) || '');

  const network: NetworkResponse = {
    agency: 'Blacksburg Transit',
    routes: Array.from(routes.values()),
    stops: Array.from(stops.values()).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
    calendarStart: start,
    calendarEnd: end,
    feedUpdatedAt: new Date().toISOString(),
    sourceUrl: url,
    notice:
      'Scheduled GTFS data from Blacksburg Transit. No live bus positions, arrival predictions, service alerts, or pedestrian routing.',
  };
  return { network, trips: Array.from(trips.values()), shapes, routes, stops, calendars, exceptions, tripByStop, minTransfers };
}

export async function getFeed(): Promise<ParsedFeed> {
  if (!memo || Date.now() - created > 1000 * 60 * 30) {
    created = Date.now();
    memo = download()
      .then(({ files, url }) => parse(files, url))
      .catch((e) => {
        memo = null;
        throw e;
      });
  }
  return memo;
}

function sampleFeed(): ParsedFeed {
  const feed = parse(
    Object.fromEntries(Object.entries(fixtureFiles).map(([key, text]) => [key, new TextEncoder().encode(text)])),
    'fixture:synthetic-not-for-travel'
  );
  feed.network.notice =
    'Sample scenario: synthetic stops, lines, and schedules for demonstration only. Not valid for travel.';
  return feed;
}

export async function getNetwork(sample = false): Promise<NetworkResponse> {
  return (sample ? sampleFeed() : await getFeed()).network;
}

function buildLeg(t: STrip, fromIdx: number, toIdx: number, feed: ParsedFeed): TripLeg {
  const a = t.stops[fromIdx];
  const b = t.stops[toIdx];
  const r = feed.routes.get(t.routeId)!;
  const fromStop = feed.stops.get(a.stopId)!;
  const toStop = feed.stops.get(b.stopId)!;
  const fullShape = feed.shapes.get(t.shapeId) || r.shape;
  const hasPublished = fullShape.length >= 2;
  const legStops: LegStop[] = t.stops.slice(fromIdx, toIdx + 1).map((st) => ({
    id: st.stopId,
    name: feed.stops.get(st.stopId)!.name,
    arrival: fmt(st.arrival),
    departure: fmt(st.departure),
  }));
  return {
    routeId: r.id,
    routeName: `${r.shortName} · ${r.name}`,
    shortName: r.shortName,
    headsign: t.headsign || undefined,
    color: r.color,
    textColor: r.textColor,
    fromStopId: a.stopId,
    toStopId: b.stopId,
    fromName: fromStop.name,
    toName: toStop.name,
    departure: fmt(a.departure),
    arrival: fmt(b.arrival),
    departureMinutes: a.departure,
    arrivalMinutes: b.arrival,
    stopCount: Math.max(0, toIdx - fromIdx),
    stops: legStops,
    shape: hasPublished ? sliceShape(fullShape, fromStop, toStop) : [],
    shapeKind: hasPublished ? 'published' : 'unavailable',
  };
}

export async function planTrip(
  params: { from: string; to: string; date: string; time: string; mode?: PlanMode },
  sample = false
): Promise<PlanResponse> {
  const feed = sample ? sampleFeed() : await getFeed();
  const { from, to, date, time } = params;
  const mode: PlanMode = params.mode === 'arrive' ? 'arrive' : 'depart';
  const min = mins(`${time}:00`);
  if (!isValidIsoDate(date) || !/^\d{2}:\d{2}$/.test(time) || min < 0 || min >= 1440) {
    throw Error('Choose a valid date and time.');
  }
  if (!feed.stops.has(from) || !feed.stops.has(to) || from === to) {
    throw Error('Choose two different bus stops from the map.');
  }

  const start = feed.network.calendarStart;
  const end = feed.network.calendarEnd;
  if ((start && date < start) || (end && date > end)) {
    return {
      options: [],
      date,
      requestedTime: time,
      mode,
      dataStart: start,
      dataEnd: end,
      feedUpdatedAt: feed.network.feedUpdatedAt,
      message: `The published schedule dataset covers ${start || '?'} to ${end || '?'}. Select a covered date or consult BT for updated service.`,
      scheduledOnly: true,
    };
  }

  const active = new Set<string>();
  for (const t of feed.trips) {
    if (activeService(feed, t.serviceId, date)) active.add(t.id);
  }

  const windowStart = mode === 'arrive' ? Math.max(0, min - 360) : min;
  const windowEnd = mode === 'arrive' ? min : min + 360;

  const first: { trip: STrip; index: number; departure: number }[] = [];
  for (const t of feed.tripByStop.get(from) || []) {
    if (!active.has(t.id)) continue;
    for (let i = 0; i < t.stops.length - 1; i++) {
      const dep = t.stops[i].departure;
      if (t.stops[i].stopId === from && dep >= windowStart && dep <= windowEnd) {
        first.push({ trip: t, index: i, departure: dep });
      }
    }
  }
  first.sort((a, b) => a.departure - b.departure);

  const results: TripOption[] = [];
  const seen = new Set<string>();

  function add(legs: TripLeg[]) {
    const d = legs[0].departureMinutes;
    const a = legs.at(-1)!.arrivalMinutes;
    if (a < d) return;
    if (mode === 'arrive' && a > min) return;
    const key = legs.map((l) => `${l.routeId}:${l.fromStopId}:${l.toStopId}:${l.departureMinutes}`).join('|');
    if (seen.has(key)) return;
    seen.add(key);
    const waits: number[] = [];
    for (let i = 0; i < legs.length - 1; i++) {
      const wait = legs[i + 1].departureMinutes - legs[i].arrivalMinutes;
      if (wait < 0) return;
      waits.push(wait);
    }
    const totalStops = legs.reduce((acc, l) => acc + (l.stopCount ?? 0), 0);
    results.push({
      legs,
      transfers: legs.length - 1,
      departure: fmt(d),
      arrival: fmt(a),
      durationMin: a - d,
      waitMin: waits,
      totalStops,
      transferStopId: legs.length > 1 ? legs[0].toStopId : undefined,
      transferStopName: legs.length > 1 ? legs[0].toName : undefined,
    });
  }

  // Direct journeys
  for (const item of first.slice(0, 180)) {
    const { trip, index } = item;
    for (let j = index + 1; j < trip.stops.length; j++) {
      const tstop = trip.stops[j];
      if (tstop.arrival > item.departure + 190) break;
      if (tstop.stopId === to) add([buildLeg(trip, index, j, feed)]);
    }
  }

  // One-transfer journeys strictly at the identical published stop ID.
  if (results.length < 8) {
    for (const item of first.slice(0, 90)) {
      const { trip, index } = item;
      for (let j = index + 1; j < trip.stops.length; j++) {
        const x = trip.stops[j];
        if (x.arrival > item.departure + 85) break;
        const minWait = feed.minTransfers.get(x.stopId) ?? 2;
        for (const next of feed.tripByStop.get(x.stopId) || []) {
          if (next.id === trip.id || !active.has(next.id)) continue;
          const boarding = next.stops.findIndex(
            (s) => s.stopId === x.stopId && s.departure >= x.arrival + minWait && s.departure <= x.arrival + 65
          );
          if (boarding < 0) continue;
          for (let k = boarding + 1; k < next.stops.length; k++) {
            if (next.stops[k].arrival > item.departure + 210) break;
            if (next.stops[k].stopId === to) {
              add([buildLeg(trip, index, j, feed), buildLeg(next, boarding, k, feed)]);
            }
          }
        }
      }
    }
  }

  if (mode === 'arrive') {
    results.sort(
      (a, b) =>
        b.legs.at(-1)!.arrivalMinutes - a.legs.at(-1)!.arrivalMinutes ||
        a.durationMin - b.durationMin ||
        a.transfers - b.transfers
    );
  } else {
    results.sort(
      (a, b) =>
        a.legs.at(-1)!.arrivalMinutes - b.legs.at(-1)!.arrivalMinutes ||
        a.transfers - b.transfers ||
        a.durationMin - b.durationMin ||
        a.legs[0].routeName.localeCompare(b.legs[0].routeName)
    );
  }

  const sliced = results.slice(0, 6);
  return {
    options: sliced,
    date,
    requestedTime: time,
    mode,
    dataStart: start,
    dataEnd: end,
    feedUpdatedAt: feed.network.feedUpdatedAt,
    message: sliced.length
      ? 'Scheduled trips found. Times are from the published timetable, not live predictions.'
      : mode === 'arrive'
        ? 'No matching direct or one-transfer scheduled trip arrives by this time within the preceding six hours.'
        : 'No matching direct or one-transfer scheduled trip was found within the next six hours at these exact stops. This is not proof that no service exists.',
    scheduledOnly: true,
  };
}

export async function getStopDepartures(
  params: { stopId: string; date: string; time: string },
  sample = false
): Promise<DeparturesResponse> {
  const feed = sample ? sampleFeed() : await getFeed();
  const { stopId, date, time } = params;
  const min = mins(`${time}:00`);
  if (!isValidIsoDate(date) || !/^\d{2}:\d{2}$/.test(time) || min < 0 || min >= 1440) {
    throw Error('Choose a valid date and time.');
  }
  const stop = feed.stops.get(stopId);
  if (!stop) throw Error('Stop not found in the schedule dataset.');
  const start = feed.network.calendarStart;
  const end = feed.network.calendarEnd;
  if ((start && date < start) || (end && date > end)) {
    return {
      stopId,
      stopName: stop.name,
      date,
      requestedTime: time,
      departures: [],
      scheduledOnly: true,
      message: `Published schedule covers ${start || '?'} to ${end || '?'}.`,
    };
  }
  const departures: StopDeparture[] = [];
  for (const t of feed.tripByStop.get(stopId) || []) {
    if (!activeService(feed, t.serviceId, date)) continue;
    const r = feed.routes.get(t.routeId);
    if (!r) continue;
    for (let i = 0; i < t.stops.length - 1; i++) {
      const st = t.stops[i];
      if (st.stopId === stopId && st.departure >= min && st.departure <= min + 240) {
        departures.push({
          tripId: t.id,
          routeId: r.id,
          shortName: r.shortName,
          routeName: r.name,
          headsign: t.headsign || r.name,
          color: r.color,
          textColor: r.textColor,
          departure: fmt(st.departure),
          departureMinutes: st.departure,
        });
      }
    }
  }
  departures.sort((a, b) => a.departureMinutes - b.departureMinutes || a.shortName.localeCompare(b.shortName));
  return {
    stopId,
    stopName: stop.name,
    date,
    requestedTime: time,
    departures: departures.slice(0, 8),
    scheduledOnly: true,
    message: departures.length
      ? 'Upcoming scheduled departures (not live tracking).'
      : 'No scheduled departures within the next four hours on this date.',
  };
}
