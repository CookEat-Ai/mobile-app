const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
// 2026-12-20: the « server unavailable » banner showed often for a creator in Germany while the app worked.
const file = path.resolve(__dirname, '../services/apiHealth.ts');
const moduleExports = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { exports: moduleExports });
const { ApiHealth, RECONNECT_DELAYS_MS } = moduleExports;
let now = 1_000_000;
const changes = [];
const make = () => { changes.length = 0; return new ApiHealth(available => changes.push(available), () => now); };

// An idle socket closed by a proxy reopens at once: no banner.
let health = make();
health.socketOpened();
health.socketFailed();
assert.equal(health.reconnectDelay(), RECONNECT_DELAYS_MS[0]);
assert.ok(RECONNECT_DELAYS_MS[0] <= 500);
health.socketOpened();
assert.deepEqual(changes, []);
assert.equal(health.available, true);

// Two failed attempts are still no outage; the third one is.
health.socketFailed(); health.socketFailed();
assert.equal(health.available, true);
assert.ok(health.reconnectDelay() > RECONNECT_DELAYS_MS[0], 'later attempts are spaced out');
health.socketFailed();
assert.equal(health.available, false);
assert.deepEqual(changes, [false]);
// Back as soon as the socket or any HTTP answer comes back.
health.socketOpened();
assert.deepEqual(changes, [false, true]);
health.socketFailed(); health.socketFailed(); health.socketFailed();
health.httpAnswered(404);
assert.equal(health.available, true, 'a 404 still proves the server answers');

// A recent HTTP answer keeps the banner away even if the socket keeps failing (network blocking WebSockets).
health = make();
health.httpAnswered(200);
now += 30_000;
health.socketFailed(); health.socketFailed(); health.socketFailed(); health.socketFailed();
assert.equal(health.available, true);
now += 61_000;
health.socketFailed();
assert.equal(health.available, false, 'without any answer for a minute, the server is down');
// A 503 does not prove anything.
health = make();
health.httpAnswered(503);
health.socketFailed(); health.socketFailed(); health.socketFailed();
assert.equal(health.available, false);

// Going to the background is no failure.
health = make();
health.socketFailed(); health.socketFailed();
health.paused();
health.socketFailed();
assert.equal(health.available, true);
assert.equal(health.reconnectDelay(), RECONNECT_DELAYS_MS[0]);
console.log('API health banner checks passed.');
