/** Transport-only types shared by the map client and our GTFS-backed API. */
export type Point = [number, number]; // [latitude, longitude], Leaflet order

export type MapRoute = {
  id: string;
  shortName: string;
  name: string;
  color: string;
  textColor: string;
  shape: Point[];
  stopIds: string[];
  shapeKind: 'published' | 'unavailable';
};

export type MapStop = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  wheelchair: 'yes' | 'no' | 'unknown';
  routeIds: string[];
};

export type NetworkResponse = {
  agency: 'Blacksburg Transit';
  routes: MapRoute[];
  stops: MapStop[];
  calendarStart: string | null;
  calendarEnd: string | null;
  feedVersion?: string | null;
  isFeedExpired?: boolean;
  serviceActiveToday?: boolean;
  nextServiceDate?: string | null;
  feedUpdatedAt: string;
  sourceUrl: string;
  notice: string;
};

export type LegStop = {
  id: string;
  name: string;
  arrival: string;
  departure: string;
};

export type TripLeg = {
  routeId: string;
  routeName: string;
  shortName?: string;
  headsign?: string;
  color: string;
  textColor?: string;
  fromStopId: string;
  toStopId: string;
  fromName: string;
  toName: string;
  departure: string;
  arrival: string;
  departureMinutes: number;
  arrivalMinutes: number;
  stopCount?: number;
  stops?: LegStop[];
  shape: Point[];
  shapeKind?: 'published' | 'unavailable';
};

export type TripOption = {
  legs: TripLeg[];
  transfers: number;
  departure: string;
  arrival: string;
  durationMin: number;
  waitMin?: number[];
  totalStops?: number;
  transferStopId?: string;
  transferStopName?: string;
};

export type PlanMode = 'depart' | 'arrive';

export type NextAvailableTrip = {
  date: string;
  departure: string;
  arrival: string;
  durationMin: number;
  transfers: number;
  routeNames: string[];
};

export type PlanResponse = {
  options: TripOption[];
  date: string;
  requestedTime: string;
  mode?: PlanMode;
  dataStart: string | null;
  dataEnd: string | null;
  feedVersion?: string | null;
  isFeedExpired?: boolean;
  serviceActive?: boolean;
  nextServiceDate?: string | null;
  nextAvailableTrip?: NextAvailableTrip | null;
  feedUpdatedAt?: string;
  message: string;
  scheduledOnly: true;
};

export type StopDeparture = {
  tripId: string;
  routeId: string;
  shortName: string;
  routeName: string;
  headsign: string;
  color: string;
  textColor: string;
  departure: string;
  departureMinutes: number;
};

export type DeparturesResponse = {
  stopId: string;
  stopName: string;
  date: string;
  requestedTime: string;
  departures: StopDeparture[];
  scheduledOnly: true;
  message: string;
};
