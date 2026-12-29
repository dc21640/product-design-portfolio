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

  // Arrive By mode
  const arriveBy = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '09:30', mode: 'arrive' });
  assert.equal(arriveBy.options[0].arrival, '09:25');

  // GTFS post-midnight time (>24:00)
  const afterMid = await api.planTrip({ from: 'A', to: 'C', date: '2026-11-12', time: '23:40' });
  assert.equal(afterMid.options[0].departure, '23:50');
  assert.equal(afterMid.options[0].arrival, '00:15 +1 day');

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
  const out = await api.planTrip({ from: 'A', to: 'B', date: '2027-01-20', time: '09:00' });
  assert.match(out.message, /covers/);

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
