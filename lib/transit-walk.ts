import type { MapStop, Point } from './gtfs-public';

export type WalkPin = {
  lat: number;
  lon: number;
  label: string;
  source: 'location' | 'pin';
};

export type WalkLeg = {
  from: Point;
  to: Point;
  stopId: string;
  stopName: string;
  straightMeters: number;
  estMeters: number;
  estMinutes: number;
  label: string;
};

/** Haversine distance in meters between two WGS84 coordinates. */
export function haversineMeters(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = 6371000;
  const rad = Math.PI / 180;
  const dLat = (a.lat - b.lat) * rad;
  const dLon = (a.lon - b.lon) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return r * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/**
 * Estimate walking distance/duration honestly from a coordinate to a stop.
 * Uses a 1.25x street-detour factor at 80 m/min (4.8 km/h). Always labeled as an estimate.
 */
export function estimateWalkLeg(pin: WalkPin, stop: MapStop, direction: 'to-stop' | 'from-stop'): WalkLeg {
  const straightMeters = Math.round(haversineMeters(pin, stop));
  const estMeters = Math.round(straightMeters * 1.25);
  const estMinutes = straightMeters < 25 ? 0 : Math.max(1, Math.round(estMeters / 80));
  return {
    from: direction === 'to-stop' ? [pin.lat, pin.lon] : [stop.lat, stop.lon],
    to: direction === 'to-stop' ? [stop.lat, stop.lon] : [pin.lat, pin.lon],
    stopId: stop.id,
    stopName: stop.name,
    straightMeters,
    estMeters,
    estMinutes,
    label:
      estMinutes === 0
        ? `Walk · under 1 min est. (~${estMeters} m)`
        : `Walk · ~${estMinutes} min est. (~${estMeters} m, estimate)`,
  };
}

export function findNearestStops(
  pin: { lat: number; lon: number },
  stops: MapStop[],
  limit = 3
): Array<{ stop: MapStop; meters: number }> {
  return stops
    .map((stop) => ({ stop, meters: Math.round(haversineMeters(pin, stop)) }))
    .sort((a, b) => a.meters - b.meters)
    .slice(0, limit);
}

export function shiftClockLabel(clock: string, deltaMinutes: number): string {
  const m = clock.match(/^(\d{2}):(\d{2})(\s*\+1 day)?$/);
  if (!m) return clock;
  const total = Number(m[1]) * 60 + Number(m[2]) + (m[3] ? 1440 : 0) + deltaMinutes;
  const norm = ((total % 1440) + 1440) % 1440;
  const h = String(Math.floor(norm / 60)).padStart(2, '0');
  const mm = String(norm % 60).padStart(2, '0');
  return `${h}:${mm}${total >= 1440 ? ' +1 day' : total < 0 ? ' -1 day' : ''}`;
}
