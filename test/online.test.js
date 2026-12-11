// Online layer without a network: name rules, secrets, anti-cheat rules, CORS, and the client's offline queue (www/online.js).
// The real endpoints against the real database: test/online.live.js (run by hand, needs the Neon env file).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const O = require(path.join(__dirname, '..', 'web', 'api', '_online'));

// names: shape, reserved words, a blocklist that sees through leet and underscores but leaves innocent words alone
for (const ok of ['unc_fan', 'Lakshya_07', 'abc', 'grape', 'torpedo', 'peacock', 'classic', 'assassin']) assert.strictEqual(O.nameProblem(ok), null, ok);
for (const bad of ['ab', 'seventeen_chars_x', 'has space', 'émile', 'a-b', '', null, 42]) assert.ok(O.nameProblem(bad), String(bad));
for (const bad of ['Admin', 'NARRATOR', 'narr8r', 'support', 'unc', 'trust_issues']) assert.strictEqual(O.nameProblem(bad), 'that name is reserved', bad);
for (const bad of ['f_u_c_k', 'sh1tlord', 'xXbitchXx', 'chutiya99', 'ass', 'r4pe']) assert.strictEqual(O.nameProblem(bad), 'pick a different name', bad);

// secrets: only hashes are stored; email sign-in codes are 6 digits; emails are cleaned and kept only as a hash
assert.strictEqual(O.hash('x'), '2d711642b726b04401627ca9fbac32f5c8530fb1903cc4db02258717921a4881');
const otp = O.newOtp(); assert.ok(/^\d{6}$/.test(otp), otp);
assert.strictEqual(O.cleanEmail('  Unc@Example.COM '), 'unc@example.com'); for (const bad of ['unc', 'a@b', 'a b@c.de', '', null, 'x'.repeat(250) + '@a.co']) assert.strictEqual(O.cleanEmail(bad), null, String(bad));
assert.strictEqual(O.emailHash('unc@example.com'), O.hash('mail:unc@example.com'));
assert.ok(O.sameHash(O.hash(otp), O.hash(otp))); assert.ok(!O.sameHash(O.hash(otp), O.hash('x'))); assert.ok(!O.sameHash(null, O.hash('x')));
assert.ok(O.newToken().length >= 43); assert.notStrictEqual(O.newToken(), O.newToken());

// anti-cheat: integers in range, nothing faster than the floor, the Daily only for about today, a version allowlist when set
assert.deepStrictEqual(O.FLOOR_MS, [30000, 32000, 34000, 36000, 40000]);
assert.strictEqual(O.worldProblem({ world: 1, deaths: 12, ms: 95000 }), null);
assert.strictEqual(O.worldProblem({ world: 1, deaths: 0, ms: 29999 }), 'time');
assert.strictEqual(O.worldProblem({ world: 6, deaths: 0, ms: 95000 }), 'world');
assert.strictEqual(O.worldProblem({ world: 2, deaths: -1, ms: 95000 }), 'deaths');
assert.strictEqual(O.worldProblem({ world: 2, deaths: 1.5, ms: 95000 }), 'deaths');
assert.strictEqual(O.worldProblem({ world: '2', deaths: 1, ms: 95000 }), 'world');
assert.strictEqual(O.worldProblem({ world: 2, deaths: 1, ms: 7 * 3600e3 }), 'time');
const now = new Date('2026-11-28T10:00:00Z');
assert.strictEqual(O.dailyProblem({ date: '2026-11-28', deaths: 3, ms: 20000 }, now), null);
assert.strictEqual(O.dailyProblem({ date: '2026-11-29', deaths: 3, ms: 20000 }, now), null); // already tomorrow east of UTC
assert.strictEqual(O.dailyProblem({ date: '2026-11-25', deaths: 3, ms: 20000 }, now), 'date');
assert.strictEqual(O.dailyProblem({ date: 'yesterday', deaths: 3, ms: 20000 }, now), 'date');
assert.strictEqual(O.dailyProblem({ date: '2026-11-28', deaths: 3, ms: 1000 }, now), 'time');
assert.ok(O.versionOk('2.36', '')); assert.ok(!O.versionOk('2.35', '2.36, 2.37')); assert.ok(O.versionOk('2.37', '2.36, 2.37')); assert.ok(!O.versionOk('<script>', ''));
// lifetime deaths: at most DEATHS_PER_MIN a minute, the rest refused (the client keeps it and sends it later)
assert.strictEqual(O.deathsAccepted(10, 10), 10); assert.strictEqual(O.deathsAccepted(50, 150), 20); assert.strictEqual(O.deathsAccepted(5, 300), 0);

// the client's game version follows the Android build
const gradle = fs.readFileSync(path.join(__dirname, '..', 'android', 'app', 'build.gradle'), 'utf8').match(/versionName "([^"]+)"/)[1];
const src = fs.readFileSync(path.join(__dirname, '..', 'www', 'online.js'), 'utf8');
assert.strictEqual(src.match(/const VERSION = '([^']+)'/)[1], gradle, 'www/online.js VERSION must equal android versionName');
assert.ok(fs.readFileSync(path.join(__dirname, '..', 'www', 'index.html'), 'utf8').includes('<script src="online.js"></script>'));

(async () => {
  // route(): CORS only for the app's origins, preflight answered, thrown errors become JSON
  const res = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b ? JSON.parse(b) : null; } });
  const h = O.route(async () => { throw O.fail(429, 'slow down'); });
  let r = res(); await h({ method: 'OPTIONS', headers: { origin: 'capacitor://localhost' } }, r);
  assert.deepStrictEqual([r.statusCode, r.headers['Access-Control-Allow-Origin']], [204, 'capacitor://localhost']);
  r = res(); await h({ method: 'POST', headers: { origin: 'https://evil.example' } }, r);
  assert.deepStrictEqual([r.statusCode, r.headers['Access-Control-Allow-Origin'], r.body.error], [429, undefined, 'slow down']);
  r = res(); await O.route(async () => { throw new Error('db password in here'); })({ method: 'GET', headers: {} }, r);
  assert.deepStrictEqual([r.statusCode, r.body.error], [500, 'server error']); // internals never leak
  // the app's WebView reads /config to show its sign-in buttons: it needs CORS like every other endpoint (missing before v2.63)
  r = res(); await require(path.join(__dirname, '..', 'web', 'api', 'config'))({ method: 'GET', headers: { origin: 'https://localhost' } }, r);
  assert.deepStrictEqual([r.statusCode, r.headers['Access-Control-Allow-Origin'], typeof r.body.google, typeof r.body.email], [200, 'https://localhost', 'string', 'boolean']);

  // client: a sandboxed window with fake storage, timers and fetch
  function client({ storage = new Map(), throwing = false, protocol = 'https:', host = 'playtrustissues.com' } = {}) {
    const sent = [], timers = [];
    const ctx = {
      location: { protocol, hostname: host }, console,
      localStorage: { getItem: k => { if (throwing) throw new Error('blocked'); return storage.has(k) ? storage.get(k) : null; }, setItem: (k, v) => { if (throwing) throw new Error('blocked'); storage.set(k, String(v)); } },
      setTimeout: (f, ms) => { timers.push(f); return timers.length; }, clearTimeout() {}, addEventListener() {},
      net: true, reply: (url, b) => ({ ok: true }),
      fetch: async (url, o) => { if (!ctx.net) throw new Error('offline'); const b = o && o.body ? JSON.parse(o.body) : null; sent.push([url, b]); const j = ctx.reply(url, b); return { status: j.status || 200, json: async () => j }; },
    };
    ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx);
    return { ON: ctx.ONLINE, ctx, sent, storage, timers };
  }
  const c = client();
  assert.strictEqual(c.ON.base, '/api'); assert.strictEqual(client({ protocol: 'https:', host: 'localhost' }).ON.base, 'https://playtrustissues.vercel.app/api');
  assert.strictEqual(client({ protocol: 'capacitor:', host: 'localhost' }).ON.base, 'https://playtrustissues.vercel.app/api');
  // offline: clears and deaths wait in localStorage, nothing throws
  c.ctx.net = false;
  c.ON.worldClear({ world: 2, deaths: 7, ms: 61234.6 }); c.ON.dailyClear({ date: '2026-11-28', deaths: 1, ms: 9000 }); for (let i = 0; i < 130; i++) c.ON.death();
  await c.ON.flush();
  let saved = JSON.parse(c.storage.get('trustissues_online'));
  assert.deepStrictEqual([saved.worlds, saved.dailies.length, saved.deaths, saved.token], [[{ world: 2, deaths: 7, ms: 61235 }], 1, 130, null]);
  // back online: a player is created, then one call carries the queue; deaths go in batches of 120 and the server may cap them
  c.ctx.net = true;
  c.ctx.reply = (url, b) => (url.endsWith('/player') ? { ok: true, token: 'tok_' + 'x'.repeat(40), name: null } : { ok: true, deaths: Math.min(b.deaths, 100), total: 100, rejected: [] });
  await c.ON.flush();
  assert.deepStrictEqual(c.sent.map(s => s[0]), ['/api/player', '/api/score']);
  const body = c.sent[1][1];
  assert.deepStrictEqual([body.token, body.v, body.worlds.length, body.dailies.length, body.deaths], ['tok_' + 'x'.repeat(40), gradle, 1, 1, 120]);
  saved = JSON.parse(c.storage.get('trustissues_online'));
  assert.deepStrictEqual([saved.worlds.length, saved.dailies.length, saved.deaths, c.ON.deaths], [0, 0, 30, 130]); // 100 taken, 30 left for the next minute
  // signed out elsewhere (401): forget the token, keep the queue
  c.ctx.reply = () => ({ status: 401, ok: false });
  c.ON.worldClear({ world: 3, deaths: 1, ms: 50000 }); await c.ON.flush();
  saved = JSON.parse(c.storage.get('trustissues_online')); assert.deepStrictEqual([saved.token, saved.worlds.length], [null, 1]);
  // an implausible entry the server refuses (400) is dropped, not retried forever
  c.ctx.reply = (url) => (url.endsWith('/player') ? { ok: true, token: 't2_' + 'y'.repeat(40) } : { status: 400, ok: false });
  await c.ON.flush(); saved = JSON.parse(c.storage.get('trustissues_online')); assert.deepStrictEqual([saved.worlds.length, saved.deaths], [0, 0]);
  // storage blocked: still no throw, the queue lives in memory
  const z = client({ throwing: true }); z.ON.death(); z.ON.worldClear({ world: 1, deaths: 0, ms: 40000 }); assert.strictEqual(z.ON.name, null);
  // junk in storage: starts fresh
  const j = client({ storage: new Map([['trustissues_online', '{"worlds":"nope","deaths":-4']]) }); j.ON.death(); assert.strictEqual(j.ON.deaths, 1);
  console.log('ok: online names, secrets, anti-cheat floors and caps, CORS, and the offline queue');
})().catch(e => { console.error(e); process.exit(1); });

// v2.65: the AURA board's total = aura + the price of each owned skin, from the cloud save; junk and cheats are capped or ignored
{
  const { auraOf } = require('../web/api/player.js'), s = k => JSON.stringify({ v: 1, keys: k }), assert = require('assert');
  assert.strictEqual(auraOf(s({ ti_aura: '120', ti_owned: '["classic","rizz","goat","rizz","fake"]' })), 1620);
  assert.strictEqual(auraOf(s({ ti_aura: '-40' })), 0);
  assert.strictEqual(auraOf('junk'), null);
  assert.strictEqual(auraOf(s({ ti_aura: '99999999' })), 1e6);
  console.log('ok: aura board totals');
}

// v2.66: guests get an automatic name (Unc + 5 digits) that nobody can claim by hand; after linking it can be swapped once
{
  const O = require('../web/api/_online.js'), assert = require('assert');
  assert.strictEqual(O.nameProblem('Unc48213'), 'that name is reserved');
  assert.strictEqual(O.nameProblem('unc00001'), 'that name is reserved');
  assert.strictEqual(O.nameProblem('Uncle_Bob'), null);
  console.log('ok: guest names reserved');
}

// v2.67: a guest with the automatic name folds into the account it signs into (its purchases move too); a real name never does
(async () => {
  const D = require('../web/api/_db.js'), O = require('../web/api/_online.js'), P = require('../web/api/player.js'), assert = require('assert'), keep = [D.sql, D.bump, O.googleUser];
  const run = async name => {
    const log = []; D.bump = async () => 1; O.googleUser = async () => ({ sub: 'g1' });
    D.sql = async q => { log.push(q); return /where token_hash = \$1/.test(q) ? [{ id: 'guest', name, deaths: 1, google_sub: null, email_hash: null }] : /^select id, name/.test(q) ? [{ id: 'owner', name: 'Real', deaths: 5, google_sub: 'g1' }] : []; };
    await P.actions.google({ credential: 'c', token: 'x'.repeat(40) }, { headers: {}, socket: {} });
    return [log.some(q => q.startsWith('update purchases')), log.some(q => q.startsWith('delete from players'))];
  };
  assert.deepStrictEqual([await run('Unc48213'), await run(null), await run('Harsh')], [[true, true], [true, true], [false, false]]);
  [D.sql, D.bump, O.googleUser] = keep;
  console.log('ok: guests fold into the account with their purchases');
})().catch(e => { console.error(e); process.exit(1); });
