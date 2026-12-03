// The online endpoints against the REAL database (not part of npm test). Every row it makes is deleted at the end.
//   node --env-file=<file with DATABASE_URL> test/online.live.js
'use strict';
const assert = require('assert'), path = require('path'), crypto = require('crypto');
if (!process.env.DATABASE_URL) { console.error('needs DATABASE_URL (node --env-file=...)'); process.exit(2); }
const api = f => require(path.join(__dirname, '..', 'web', 'api', f));
const D = api('_db'), O = api('_online'), player = api('player'), score = api('score'), board = api('board');
const IP = '203.0.113.' + crypto.randomInt(1, 250), tag = 'zz' + crypto.randomBytes(3).toString('hex'); // TEST-NET ip; names unique per run
const call = (h, method, body, url) => new Promise(ok => {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { ok({ code: this.statusCode, body: b ? JSON.parse(b) : null, headers: this.headers }); } };
  Promise.resolve(h({ method, body, url, headers: { 'x-forwarded-for': IP, origin: 'https://localhost' } }, res));
});
const P = b => call(player, 'POST', b), ids = [];

(async () => {
  await D.migrate();
  // first online action: an anonymous player
  const a = await P({ action: 'hello', platform: 'android' }); assert.strictEqual(a.code, 200); assert.ok(a.body.token && a.body.name === null);
  const b = await P({ action: 'hello' });
  ids.push(...(await D.sql('select id from players where token_hash = any($1)', [[O.hash(a.body.token), O.hash(b.body.token)]])).map(r => r.id));
  assert.strictEqual(ids.length, 2); // array params work over the HTTP endpoint
  assert.strictEqual((await P({ action: 'hello', token: a.body.token })).body.name, null);
  // a name needs a sign-in; email codes: wrong refused, right one links this device's player (mail is not sent here: the code is planted)
  assert.strictEqual((await P({ action: 'claim', token: a.body.token, name: tag + '_x' })).body.error, 'sign in first');
  const mail = n => tag + n + '@example.com', plant = async (e, c) => D.sql('insert into otps (email_hash, code_hash) values ($1, $2) on conflict (email_hash) do update set code_hash = $2, at = now(), tries = 0', [O.emailHash(e), O.hash(c)]);
  await plant(mail(1), '123456');
  assert.strictEqual((await P({ action: 'verify', email: mail(1), code: '654321', token: a.body.token })).body.error, 'wrong code');
  const v = await P({ action: 'verify', email: ' ' + mail(1).toUpperCase(), code: '123 456', token: a.body.token });
  assert.strictEqual(v.code, 200); assert.ok(v.body.mail && v.body.token === a.body.token && v.body.name === null);
  assert.strictEqual((await P({ action: 'verify', email: mail(1), code: '123456' })).code, 403); // a code works once
  // claim: availability check, bad name, good name, duplicate (any case), second claim
  const name = tag + '_Unc';
  assert.deepStrictEqual((await P({ action: 'check', name })).body, { ok: true, free: true, why: null });
  assert.strictEqual((await P({ action: 'check', name: 'admin' })).body.why, 'that name is reserved');
  assert.strictEqual((await P({ action: 'claim', token: a.body.token, name: 'admin' })).code, 400);
  const cl = await P({ action: 'claim', token: a.body.token, name }); assert.deepStrictEqual(cl.body, { ok: true, name });
  assert.strictEqual((await P({ action: 'check', name: name.toLowerCase() })).body.free, false);
  await plant(mail(2), '222222'); assert.strictEqual((await P({ action: 'verify', email: mail(2), code: '222222', token: b.body.token })).code, 200);
  assert.strictEqual((await P({ action: 'claim', token: b.body.token, name: name.toUpperCase() })).body.error, 'that name is taken');
  assert.strictEqual((await P({ action: 'claim', token: a.body.token, name: tag + '_two' })).code, 409);
  const row = (await D.sql('select token_hash, email_hash from players where id = $1', [ids[0]]))[0];
  assert.ok(row.email_hash === O.emailHash(mail(1)) && row.token_hash === O.hash(a.body.token)); // hashes only
  // a new device signs in with the same email: same account, the old device is signed out
  await plant(mail(1), '333333'); const li = await P({ action: 'verify', email: mail(1), code: '333333', platform: 'web' });
  assert.strictEqual(li.code, 200); assert.strictEqual(li.body.name, name);
  const tok = li.body.token; assert.strictEqual((await call(score, 'POST', { token: a.body.token, v: '2.36', deaths: 1 })).code, 401);
  // submit: plausible entries land, implausible ones are named in `rejected`, bests only improve
  let s = await call(score, 'POST', { token: tok, v: '2.36', worlds: [{ world: 1, deaths: 9, ms: 90000 }, { world: 1, deaths: 0, ms: 1000 }], dailies: [{ date: O.dayStr(new Date()), deaths: 2, ms: 20000 }], deaths: 50 });
  assert.strictEqual(s.code, 200); assert.deepStrictEqual([s.body.deaths, s.body.total, s.body.rejected], [50, 50, ['world time']]);
  s = await call(score, 'POST', { token: tok, v: '2.36', worlds: [{ world: 1, deaths: 12, ms: 70000 }], deaths: 100 });
  assert.deepStrictEqual([s.body.deaths, s.body.total], [70, 120]); // 120 a minute, the rest refused
  const wb = (await D.sql('select best_deaths, best_deaths_ms, best_ms, best_ms_deaths from world_bests where player_id = $1', [ids[0]]))[0];
  assert.deepStrictEqual(wb, { best_deaths: 9, best_deaths_ms: 90000, best_ms: 70000, best_ms_deaths: 12 });
  assert.strictEqual((await call(score, 'POST', { token: tok, v: '<x>' })).code, 426);
  // boards: the named player shows with rank; the anonymous one never does; banned players vanish
  let bd = await call(board, 'GET', null, '/api/board?b=w1&by=time&me=' + name.toLowerCase());
  assert.strictEqual(bd.code, 200); assert.ok(/s-maxage=30/.test(bd.headers['Cache-Control'])); assert.strictEqual(bd.headers['Access-Control-Allow-Origin'], 'https://localhost');
  assert.deepStrictEqual([bd.body.me.name, bd.body.me.ms, bd.body.me.deaths], [name, 70000, 12]);
  assert.strictEqual((await call(board, 'GET', null, '/api/board?b=w1&me=' + name)).body.me.deaths, 9);
  assert.strictEqual((await call(board, 'GET', null, '/api/board?b=daily&me=' + name)).body.me.ms, 20000);
  assert.strictEqual((await call(board, 'GET', null, '/api/board?b=shame&me=' + name)).body.me.deaths, 120);
  { const t = (await call(board, 'GET', null, '/api/board?b=total&me=' + name)).body.me; assert.ok(t && t.worlds >= 1 && t.deaths >= 0, 'the overall board ranks the player by worlds cleared'); }
  assert.strictEqual((await call(board, 'GET', null, '/api/board?b=w9')).code, 400);
  await D.sql('update players set banned = true where id = $1', [ids[0]]);
  bd = await call(board, 'GET', null, '/api/board?b=shame&me=' + name); assert.ok(!bd.body.me && !bd.body.top.some(r => r.name === name));
  await D.sql('update players set banned = false where id = $1', [ids[0]]);
  // purchases: deleting the player keeps the payment row, without the link
  const pay = 'pay_live' + crypto.randomBytes(5).toString('hex');
  await D.sql('insert into purchases (payment_id, sku, player_id) values ($1, $2, $3)', [pay, 'no_ads', ids[0]]);
  // delete with an email code (the web page), then with a token (in the app)
  await plant(mail(1), '444444');
  assert.strictEqual((await P({ action: 'delete', email: mail(1), code: '000000' })).code, 403);
  assert.strictEqual((await P({ action: 'delete', email: mail(1), code: '444444' })).code, 200);
  assert.strictEqual((await call(player, 'DELETE', { token: b.body.token })).code, 200);
  assert.strictEqual((await D.sql('select count(*)::int as n from players where id = any($1)', [ids]))[0].n, 0);
  assert.strictEqual((await D.sql('select count(*)::int as n from world_bests where player_id = any($1)', [ids]))[0].n, 0);
  assert.strictEqual((await D.sql('select count(*)::int as n from daily_bests where player_id = any($1)', [ids]))[0].n, 0);
  assert.deepStrictEqual(await D.sql('select sku, player_id from purchases where payment_id = $1', [pay]), [{ sku: 'no_ads', player_id: null }]);
  await D.sql('delete from purchases where payment_id = $1', [pay]);
  console.log('ok: live email sign-in, name check, claim, duplicate refused, sign in on a new device, submit + anti-cheat, boards, ban, delete (rows cleaned up)');
})().catch(e => { console.error('FAILED:', e.message); process.exitCode = 1; }).finally(async () => {
  await D.sql('delete from players where id = any($1)', [ids]).catch(() => {});
  await D.sql('delete from otps where email_hash = any($1)', [[1, 2].map(n => O.emailHash(tag + n + '@example.com'))]).catch(() => {});
  await D.sql('delete from rate where key = any($1)', [['new', 'verifyip', 'check'].map(k => k + ':' + O.hash(IP))]).catch(() => {});
  await D.sql('delete from rate where key = any($1)', [ids.flatMap(id => ['s:' + id, 'd:' + id, 'claim:' + id])]).catch(() => {});
});
