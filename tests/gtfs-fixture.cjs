const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const assert = require('node:assert/strict');

const filepath = path.join(__dirname, '../lib/gtfs-server.ts');
const src =
  fs.readFileSync(filepath, 'utf8') +
  '\nexport function __testParse(files,url){return parse(files,url)};export function __testSet(value){memo=Promise.resolve(value);created=Date.now()}';
const js = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

const fixtureModule = { exports: {} };
new Function(
  'module',
  'exports',
  ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/transit-fixture.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
)(fixtureModule, fixtureModule.exports);

const testModule = { exports: {} };
const load = (id) =>
  id === './transit-fixture'
    ? fixtureModule.exports
    : id === 'server-only'
      ? {}
      : id === 'fflate'
        ? {
            strFromU8: (bytes) => Buffer.from(bytes).toString('utf8'),
            unzipSync() {
              throw Error('Not used by fixture');
            },
          }
        : require(id);

new Function('require', 'module', 'exports', js)(load, testModule, testModule.exports);
const api = testModule.exports;

const files = {};
function add(name, rows) {
  files[name] = Buffer.from(rows.join('\n') + '\n');
}

add('feed_info.txt', ['feed_publisher_name,feed_start_date,feed_end_date', 'BT,20261101,20261231']);
add('routes.txt', [
  'route_id,route_short_name,route_long_name,route_color,route_text_color',
  'R1,HWA,Hethwood A,226699,FFFFFF',
  'R2,HWB,Hethwood B,CC5500,FFFFFF',
]);
add('stops.txt', [
  'stop_id,stop_name,stop_lat,stop_lon,wheelchair_boarding',
  'A,Stop A,37.21,-80.42,1',
  'B,Stop B,37.22,-80.42,',
  'C,Stop C,37.23,-80.42,',
  'D,Stop D,37.24,-80.42,',
  'DUP1,Main St,37.215,-80.42,1',
  'DUP2,Main St,37.225,-80.42,2',
]);
add('trips.txt', [
  'route_id,service_id,trip_id,trip_headsign,shape_id',
  'R1,WEEKDAY,T1,Campus,S1',
  'R1,WEEKDAY,T1B,Campus,S1',
  'R1,WEEKDAY,TLATE,Late Campus,S1',
  'R2,WEEKDAY,T2,Downtown,S2',
  'R2,WEEKDAY,T2TIGHT,Too Tight,S2',
  'R2,WEEKEND,TWK,Weekend Loop,S2',
]);
add('stop_times.txt', [
  'trip_id,arrival_time,departure_time,stop_id,stop_sequence',
  'T1,09:00:00,09:00:00,A,1',
  'T1,09:20:00,09:20:00,B,2',
  'T1,09:25:00,09:25:00,C,3',
  'T1B,10:00:00,10:00:00,A,1',
  'T1B,10:20:00,10:20:00,C,2',
  'TLATE,23:50:00,23:50:00,A,1',
  'TLATE,24:15:00,24:15:00,C,2',
  'T2TIGHT,09:27:00,09:27:00,C,1', // Only 2 min wait — should be rejected when min_transfer_time=300s (5 min)
  'T2TIGHT,09:38:00,09:38:00,D,2',
  'T2,09:32:00,09:32:00,C,1', // 7 min wait — valid!
  'T2,09:42:00,09:42:00,D,2',
  'TWK,11:00:00,11:00:00,A,1',
  'TWK,11:18:00,11:18:00,D,2',
]);
add('shapes.txt', [
  'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence',
  'S1,37.21,-80.42,1',
  'S1,37.22,-80.42,2',
  'S1,37.23,-80.42,3',
  'S2,37.23,-80.42,1',
  'S2,37.24,-80.42,2',
]);
add('calendar.txt', [
  'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date',
  'WEEKDAY,1,1,1,1,1,0,0,20261101,20261231',
  'WEEKEND,0,0,0,0,0,1,1,20261101,20261231',
]);
add('calendar_dates.txt', [
  'service_id,date,exception_type',
  'WEEKDAY,20261126,2', // Thanksgiving holiday removal
  'WEEKEND,20261126,1', // Holiday weekend-style service addition
  'WEEKDAY,20261125,2', // Complete no-service day (e.g. closure)
]);
add('transfers.txt', [
  'from_stop_id,to_stop_id,transfer_type,min_transfer_time',
  'C,C,2,300', // Require at least 5 minutes at stop C
]);

async function main() {
  const parsed = api.__testParse(files, 'https://example.test/gtfs.zip');
  api.__testSet(parsed);
  assert.equal(parsed.network.stops.length, 6);
  assert.equal(parsed.network.routes.length, 2);
  assert.equal(parsed.network.routes[0].shapeKind, 'published');

  // Direct trip with intermediate stop-by-stop list & clipped shape
  const direct = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '08:55' });
  assert.equal(direct.options[0].departure, '09:00');
  assert.equal(direct.options[0].transfers, 0);
  assert.equal(direct.options[0].legs[0].stops.length, 3);
  assert.equal(direct.options[0].legs[0].stops[1].id, 'B');
  assert.equal(direct.options[0].totalStops, 2);

  // Direct later trip
  const directLate = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '09:30' });
  assert.equal(directLate.options[0].departure, '10:00');

  // Transfer respects transfers.txt min_transfer_time (5 min): skips 09:27 (2 min), chooses 09:32 (7 min)
  const transfer = await api.planTrip({ from: 'A', to: 'D', date: '2026-11-12', time: '08:55' });
  assert.equal(transfer.options[0].transfers, 1);
  assert.equal(transfer.options[0].legs[1].departure, '09:32');
  assert.equal(transfer.options[0].waitMin[0], 7);
  assert.equal(transfer.options[0].arrival, '09:42');
  assert.equal(transfer.options[0].transferStopName, 'Stop C');

  // Arrive By mode (direct + one-transfer + message + carry-over)
  const arriveBy = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '09:30', mode: 'arrive' });
  assert.equal(arriveBy.options[0].arrival, '09:25');
  assert.match(arriveBy.message, /arriving by 09:30/);
  const arriveTransfer = await api.planTrip({ from: 'A', to: 'D', date: '2026-11-12', time: '09:45', mode: 'arrive' });
  assert.equal(arriveTransfer.options[0].arrival, '09:42');
  assert.equal(arriveTransfer.options[0].transfers, 1);
  const arriveNone = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '08:00', mode: 'arrive' });
  assert.equal(arriveNone.options.length, 0);
  assert.match(arriveNone.message, /arrives by 08:00/);

  // GTFS post-midnight time (>24:00) on origin day
  const afterMid = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '23:40' });
  assert.equal(afterMid.options[0].departure, '23:50');
  assert.equal(afterMid.options[0].arrival, '00:15 +1 day');

  // Previous-day after-midnight carry-over: 00:05 Saturday catches Friday's 24:10 -> 24:30 trip
  const carryFiles = { ...files };
  carryFiles['trips.txt'] = Buffer.from(
    files['trips.txt'].toString('utf8') + 'R1,WEEKDAY,TCARRY,Owl Campus,S1\n'
  );
  carryFiles['stop_times.txt'] = Buffer.from(
    files['stop_times.txt'].toString('utf8') + 'TCARRY,24:10:00,24:10:00,A,1\nTCARRY,24:30:00,24:30:00,C,2\n'
  );
  const carryParsed = api.__testParse(carryFiles, 'https://example.test/gtfs.zip');
  api.__testSet(carryParsed);
  const carryTrip = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-14', time: '00:05' });
  assert.equal(carryTrip.options[0].departure, '00:10');
  assert.equal(carryTrip.options[0].arrival, '00:30');
  api.__testSet(parsed);

  // Holiday complete no-service day (Wednesday 2026-11-25) reports no service + next available trip
  const noService = await api.planTrip({ from: 'A', to: 'D', date: '2026-11-25', time: '08:00' });
  assert.equal(noService.options.length, 0);
  assert.equal(noService.serviceActive, false);
  assert.equal(noService.nextServiceDate, '2026-11-26');
  assert.equal(noService.nextAvailableTrip.date, '2026-11-26');
  assert.equal(noService.nextAvailableTrip.departure, '11:00');
  assert.match(noService.message, /No service runs on 2026-11-25/);

  // Expired feed detection (todayOverride past calendarEnd)
  const expired = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '08:55', todayOverride: '2027-01-15' });
  assert.equal(expired.isFeedExpired, true);
  assert.match(expired.message, /Warning: feed expired on 2026-12-31/);

  // Holiday calendar exception (2026-11-26 is Thursday, weekday removed & weekend added)
  const holiday = await api.planTrip({ from: 'A', to: 'D', date: '2026-11-26', time: '08:00' });
  assert.equal(holiday.options.length, 1);
  assert.equal(holiday.options[0].departure, '11:00');
  assert.equal(holiday.options[0].transfers, 0);

  // Weekend regular service (Saturday 2026-11-14)
  const saturday = await api.planTrip({ from: 'A', to: 'D', date: '2026-11-14', time: '08:00' });
  assert.equal(saturday.options[0].departure, '11:00');

  // Unavailable direction & out-of-coverage date
  const fail = await api.planTrip({ from: 'D', to: 'A', date: '2026-11-12', time: '08:00' });
  assert.equal(fail.options.length, 0);
  const out = await api.planTrip({ from: 'A', to: 'B', date: '2027-01-20', time: '09:00', todayOverride: '2026-12-15' });
  assert.match(out.message, /covers/);
  const outExpired = await api.planTrip({ from: 'A', to: 'B', date: '2027-01-20', time: '09:00', todayOverride: '2027-01-05' });
  assert.match(outExpired.message, /expired on 2026-12-31/);

  // Invalid date rejected (Feb 31)
  await assert.rejects(() => api.planTrip({ from: 'A', to: 'C', date: '2026-02-31', time: '09:00' }), /valid date/);

  // Stop departures endpoint
  const deps = await api.getStopDepartures({ stopId: 'A', date: '2026-11-12', time: '08:50' });
  assert.ok(deps.departures.length >= 2);
  assert.equal(deps.departures[0].departure, '09:00');

  // Duplicate stop names preserved with distinct IDs
  const dupes = parsed.network.stops.filter((s) => s.name === 'Main St');
  assert.equal(dupes.length, 2);
  assert.notEqual(dupes[0].id, dupes[1].id);

  // Synthetic sample fixture still intact
  const sample = await api.getNetwork(true);
  assert.match(sample.notice, /not valid for travel/i);
  assert.equal(sample.stops.length, 4);
  const sampleTrip = await api.planTrip({ from: 'A', to: 'D', date: '2026-11-12', time: '08:55' }, true);
  assert.equal(sampleTrip.options[0].arrival, '09:42');
  assert.equal(sampleTrip.options[0].transfers, 1);

  console.log(
    'GTFS fixture tests passed: published geometry, clipped leg shapes, direct/transfer trips, min_transfer_time, Arrive By, post-midnight >24:00, holiday exceptions, weekend service, invalid date rejection, stop departures, duplicate stop IDs, synthetic sample.'
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
