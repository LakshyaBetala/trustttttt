// Headless level verification: node test/run.js [--world N] [--only globalIndex] [--json]
// Loads the real game.js with a fake DOM (every canvas call is swallowed) and runs the bots over every variant.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const world = +opt('--world', 0), only = opt('--only'), json = args.includes('--json'), daily = args.includes('--daily');

// absorb: a value that accepts any property access / call and quietly returns itself (numbers coerce to 0).
const absorb = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : absorb),
  apply: () => absorb, construct: () => absorb, set: () => true,
});
const canvas = { width: 0, height: 0, style: {}, getContext: () => absorb, addEventListener() {} };
const storage = new Map();
const fake = {
  window: globalThis, document: { getElementById: () => canvas, createElement: () => ({ ...canvas }), addEventListener() {}, visibilityState: 'visible' },
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, location: { search: '' },
  navigator: { vibrate() {} }, matchMedia: () => ({ matches: false }),
  localStorage: { getItem: k => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
  addEventListener() {}, requestAnimationFrame() {}, performance: { now: () => 0 },
};
// node exposes some of these as getter-only globals; define over them instead of assigning
for (const [k, v] of Object.entries(fake)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
const www = path.join(__dirname, '..', 'www');
const load = f => vm.runInThisContext(fs.readFileSync(f, 'utf8'), { filename: f });
load(path.join(www, 'levels', 'core.js'));
for (const f of fs.readdirSync(path.join(www, 'levels')).filter(n => /^w\d+\.js$/.test(n)).sort()) {
  const n = globalThis.WORLDS.length; load(path.join(www, 'levels', f));
  if (globalThis.WORLDS.length > n) globalThis.WORLDS[n].num = +f.match(/\d+/)[0]; // w3.js is a stub: world numbers are not list indexes
}
load(path.join(www, 'custom.js'));
load(path.join(www, 'daily.js'));
load(path.join(www, 'climb.js'));
load(path.join(www, 'gauntlet.js'));
load(path.join(www, 'game.js'));
load(path.join(__dirname, 'harness.js'));
const botsDir = path.join(__dirname, 'bots');
if (fs.existsSync(botsDir)) for (const f of fs.readdirSync(botsDir).filter(n => /^(w\d+|daily)\.js$/.test(n)).sort()) load(path.join(botsDir, f));

const results = daily ? globalThis.runDaily({ verbose: only !== undefined }) : globalThis.runBots({ world, only: only !== undefined ? +only : undefined });
if (world && !results.length) { console.error(`world ${world} not loaded`); process.exit(1); }
const fails = results.filter(r => !r.ok);
if (json) console.log(JSON.stringify(results, null, 1));
else {
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.level} v${r.variant} ${r.simSeconds || ''}s ${r.ok ? '' : '\n      ' + r.last}`);
  console.log(`${results.length - fails.length}/${results.length} passed`);
}
process.exit(fails.length ? 1 : 0);
