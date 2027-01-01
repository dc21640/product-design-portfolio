// Unit tests for env-gated GTFS-Realtime adapter and automatic schedule fallback.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const assert = require('node:assert/strict');

const src = fs.readFileSync(path.join(__dirname, '../lib/gtfs-rt.ts'), 'utf8');
const js = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

const mod = { exports: {} };
new Function('require', 'module', 'exports', js)(require, mod, mod.exports);
const { getLiveStatus } = mod.exports;

async function main() {
  // 1. Unconfigured default (honest scheduled-only mode, zero network calls)
  let called = false;
  const unconf = await getLiveStatus({}, async () => {
    called = true;
    throw new Error('Should not fetch when unconfigured');
  });
  assert.equal(called, false);
  assert.equal(unconf.status, 'unconfigured');
  assert.equal(unconf.source, 'scheduled');
  assert.equal(unconf.fallback, true);
  assert.match(unconf.message, /ridebt\.org\/19-bt-projects/);

  // 2. Failed live feed (HTTP 503) falls back cleanly to schedule
  const httpFail = await getLiveStatus(
    { BT_GTFS_RT_VEHICLE_POSITIONS_URL: 'https://example.test/vehicles.pb' },
    async () => ({ ok: false, status: 503, headers: new Headers() })
  );
  assert.equal(httpFail.status, 'unavailable');
  assert.equal(httpFail.source, 'scheduled');
  assert.equal(httpFail.fallback, true);
  assert.match(httpFail.message, /HTTP 503/);

  // 3. Network error / timeout falls back cleanly without throwing
  const netFail = await getLiveStatus(
    { BT_GTFS_RT_TRIP_UPDATES_URL: 'https://example.test/updates.pb' },
    async () => {
      throw new Error('Request timed out');
    }
  );
  assert.equal(netFail.status, 'unavailable');
  assert.equal(netFail.source, 'scheduled');
  assert.equal(netFail.fallback, true);
  assert.match(netFail.message, /timed out/i);

  // 4. Successful probe reports age in seconds cleanly
  const nowMs = Date.parse('2027-01-01T20:00:45.000Z');
  const ok = await getLiveStatus(
    { BT_GTFS_RT_VEHICLE_POSITIONS_URL: 'https://example.test/vehicles.pb' },
    async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ date: 'Fri, 01 Jan 2027 20:00:30 GMT' }),
    }),
    nowMs
  );
  assert.equal(ok.status, 'available');
  assert.equal(ok.source, 'live');
  assert.equal(ok.ageSeconds, 15);
  assert.equal(ok.fallback, false);

  console.log('GTFS-RT fallback tests passed: unconfigured, HTTP 503, timeout, and data-age calculation.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
