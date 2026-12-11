// POST /api/player { action, ... } -> accounts without passwords (see web/ONLINE.md). DELETE /api/player { token } = action 'delete'.
// Sign-in is Google or a 6-digit code sent by email; a username can only be claimed once signed in.
//   hello  { token?, platform }  -> { ok, token?, name, deaths, google, mail }   a new anonymous player when the token is missing or unknown
//   check  { name }              -> { ok, free, why }                 is this username free (and allowed)
//   claim  { token, name }       -> { ok, name }                      signed-in players only
//   google { credential, token?, platform } -> { ok, token, name, deaths, google, mail, save }  this device becomes that account's
//                                  player (a guest on this device, unnamed or with the automatic name, folds into it); a first sign-in links the guest itself
//   email  { email }             -> { ok }                            sends a sign-in code (10 minutes, 5 tries)
//   verify { email, code, token?, platform } -> same as google
//   delete { token } | { credential } | { email, code } -> { ok }    hard delete: player and scores; purchases keep the payment row, unlinked
//   save   { token, data }       -> { ok }                         the game's save (a JSON string, ≤200 kB)
//   load   { token }             -> { ok, save, saveAt }
'use strict';
// Total aura = the aura balance + the shop price of every skin owned (game.js SKINS). shortcut: trusts the client's save, capped;
// move to server-side aura if the AURA board ever gets cheated.
const SKIN_AURA = { classic: 0, npc: 20, ohio: 50, sigma: 100, delulu: 200, grass: 300, rizz: 500, ghost: 750, goat: 1000, menace: 2000 };
function auraOf(data) {
  try {
    const k = JSON.parse(data).keys || {}, aura = Math.max(0, Math.min(1e6, JSON.parse(k.ti_aura || '0') | 0));
    const owned = [...new Set([].concat(JSON.parse(k.ti_owned || '[]')))].filter(s => typeof s === 'string' && s in SKIN_AURA);
    return aura + owned.reduce((n, s) => n + SKIN_AURA[s], 0);
  } catch (e) { return null; }
}
const O = require('./_online'), D = require('./_db'), S = require('./_store');

const WINDOW = 3600, NEW_PER_IP = 30; // per hour
const AUTO = /^Unc\d{5}$/, autoName = () => 'Unc' + String(require('crypto').randomInt(10000, 100000));
const platform = p => (['web', 'android', 'ios'].includes(p) ? p : 'web');
const ipKey = (k, req) => k + ':' + O.hash(O.ip(req));

async function who(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) throw O.fail(401, 'not signed in');
  const r = await D.sql('update players set last_seen = now() where token_hash = $1 returning id, name, deaths, google_sub, email_hash', [O.hash(token)]);
  if (!r.length) throw O.fail(401, 'not signed in');
  return r[0];
}
// email + code -> the email's hash, once; wrong codes are counted per code and per ip
async function otp(b, req) {
  const e = O.cleanEmail(b.email); if (!e) throw O.fail(400, 'that email does not look right');
  if (await D.bump(ipKey('verifyip', req), WINDOW) > 40) throw O.fail(429, 'too many tries. wait an hour.');
  const h = O.emailHash(e), c = String(b.code || '').replace(/\D/g, '');
  const r = (await D.sql(`update otps set tries = tries + 1 where email_hash = $1 and at > now() - interval '10 minutes' returning code_hash, tries`, [h]))[0];
  if (!r || r.tries > 5) throw O.fail(403, 'that code expired. get a new one.');
  if (c.length !== 6 || !O.sameHash(r.code_hash, O.hash(c))) throw O.fail(403, 'wrong code');
  await D.sql('delete from otps where email_hash = $1', [h]);
  return h;
}
// a verified identity (col: google_sub | email_hash) -> this device signs into its account, or the account is made from this device's player
async function signIn(col, val, b) {
  let me = null; if (b.token) { try { me = await who(b.token); } catch (e) { if (e.status !== 401) throw e; } }
  const owner = (await D.sql(`select id, name, deaths, save_data, save_at, google_sub, email_hash from players where ${col} = $1`, [val]))[0];
  let token = me ? b.token : O.newToken(); const out = (p, extra) => Object.assign({ ok: true, token, name: p.name, deaths: p.deaths, google: !!p.google_sub, mail: !!p.email_hash, save: p.save_data || null, saveAt: p.save_at || null }, extra);
  if (owner && (!me || owner.id !== me.id)) { // the account already exists: this device signs into it
    await D.sql('update players set token_hash = $2, last_seen = now(), platform = $3 where id = $1', [owner.id, O.hash(token), platform(b.platform)]);
    if (me && (!me.name || (AUTO.test(me.name) && !me.google_sub && !me.email_hash))) { // unnamed, or a guest with the automatic name
      await D.sql('update purchases set player_id = $2 where player_id = $1', [me.id, owner.id]); await D.sql('delete from players where id = $1', [me.id]); } // a nameless guest folds in, its purchases too
    else if (me) await D.sql('update players set token_hash = $2 where id = $1', [me.id, O.hash(O.newToken())]); // a named guest keeps its record, signed out here
    return out(owner);
  }
  if (owner) return out(owner);
  if (me && !me[col]) { await D.sql(`update players set ${col} = $2 where id = $1`, [me.id, val]); return out(Object.assign(me, { [col]: val }), { save: null }); }
  if (me) { token = O.newToken(); await D.sql('update players set token_hash = $2 where id = $1', [me.id, O.hash(O.newToken())]); } // signed in as another account already: that one keeps its link, signed out here
  await D.sql(`insert into players (token_hash, platform, ${col}) values ($1, $2, $3)`, [O.hash(token), platform(b.platform), val]);
  return out({ name: null, deaths: 0, [col]: val });
}

const actions = {
  async hello(b, req) {
    if (b.token) { try { const p = await who(b.token); return { ok: true, name: p.name, deaths: p.deaths, google: !!p.google_sub, mail: !!p.email_hash }; } catch (e) { if (e.status !== 401) throw e; } }
    if (await D.bump(ipKey('new', req), WINDOW) > NEW_PER_IP) throw O.fail(429, 'slow down');
    const token = O.newToken();
    await D.sql('insert into players (token_hash, platform) values ($1, $2)', [O.hash(token), platform(b.platform)]);
    return { ok: true, token, name: null, deaths: 0 };
  },
  async check(b, req) {
    if (await D.bump(ipKey('check', req), WINDOW) > 300) throw O.fail(429, 'slow down');
    const bad = O.nameProblem(b.name); if (bad) return { ok: true, free: false, why: bad };
    const r = await D.sql('select 1 from players where lower(name) = lower($1)', [b.name]);
    return { ok: true, free: !r.length, why: r.length ? 'that name is taken' : null };
  },
  async guest(b, req) { // play as guest: a player record plus an automatic name (Unc + 5 digits), like a fresh village in any phone game
    let p = null; if (b.token) { try { p = await who(b.token); } catch (e) { if (e.status !== 401) throw e; } }
    let token = b.token;
    if (!p) {
      if (await D.bump(ipKey('new', req), WINDOW) > NEW_PER_IP) throw O.fail(429, 'slow down');
      token = O.newToken(); p = (await D.sql('insert into players (token_hash, platform) values ($1, $2) returning id, name, deaths', [O.hash(token), platform(b.platform)]))[0];
    }
    if (p.name) return { ok: true, token, name: p.name, deaths: p.deaths };
    for (let i = 0; i < 8; i++) { // a clash on the unique name: roll again
      const name = autoName();
      try { await D.sql('update players set name = $2 where id = $1 and name is null', [p.id, name]); return { ok: true, token, name, deaths: p.deaths || 0 }; } catch (e) { if (e.code !== '23505') throw e; }
    }
    throw O.fail(503, 'try again');
  },
  async claim(b) {
    const p = await who(b.token);
    if (!p.google_sub && !p.email_hash) throw O.fail(403, 'sign in first');
    if (p.name && !AUTO.test(p.name)) throw O.fail(409, 'you already have a name'); // the automatic guest name can be swapped once, after linking
    const bad = O.nameProblem(b.name); if (bad) throw O.fail(400, bad);
    if (await D.bump('claim:' + p.id, 3600) > 20) throw O.fail(429, 'slow down');
    try { await D.sql('update players set name = $2 where id = $1', [p.id, b.name]); } catch (e) { if (e.code === '23505') throw O.fail(409, 'that name is taken'); throw e; }
    return { ok: true, name: b.name };
  },
  async google(b, req) {
    if (await D.bump(ipKey('google', req), WINDOW) > 60) throw O.fail(429, 'slow down');
    return signIn('google_sub', (await O.googleUser(b.credential)).sub, b);
  },
  async email(b, req) {
    const e = O.cleanEmail(b.email); if (!e) throw O.fail(400, 'that email does not look right');
    if (!O.mailOn()) throw O.fail(503, 'email sign-in is not set up yet');
    const h = O.emailHash(e);
    if (await D.bump('mail:' + h, WINDOW) > 5 || await D.bump(ipKey('mailip', req), WINDOW) > 20) throw O.fail(429, 'too many codes. wait a bit.');
    const code = O.newOtp();
    await D.sql('insert into otps (email_hash, code_hash) values ($1, $2) on conflict (email_hash) do update set code_hash = $2, at = now(), tries = 0', [h, O.hash(code)]);
    await O.sendMail(e, code);
    return { ok: true };
  },
  async verify(b, req) { return signIn('email_hash', await otp(b, req), b); },
  async save(b) {
    const p = await who(b.token);
    if (typeof b.data !== 'string' || b.data.length > 200000) throw O.fail(400, 'save');
    if (await D.bump('save:' + p.id, 60) > 6) throw O.fail(429, 'slow down');
    await D.sql('update players set save_data = $2, save_at = now(), aura_total = $3 where id = $1', [p.id, b.data, auraOf(b.data)]);
    return { ok: true };
  },
  async load(b) {
    const p = await who(b.token), r = await D.sql('select save_data, save_at from players where id = $1', [p.id]);
    return { ok: true, save: (r[0] && r[0].save_data) || null, saveAt: (r[0] && r[0].save_at) || null };
  },
  async delete(b, req) {
    const p = b.token ? await who(b.token) : b.credential ? (await D.sql('select id from players where google_sub = $1', [(await O.googleUser(b.credential)).sub]))[0]
      : (await D.sql('select id from players where email_hash = $1', [await otp(b, req)]))[0];
    if (!p) throw O.fail(404, 'no account found');
    await D.sql('delete from players where id = $1', [p.id]); // scores cascade; purchases.player_id becomes null
    await D.sql('delete from rate where key = any($1)', [['s:' + p.id, 'd:' + p.id, 'claim:' + p.id, 'save:' + p.id]]);
    return { ok: true };
  },
};

module.exports = O.route(async (req, res) => {
  if (req.method !== 'POST' && req.method !== 'DELETE') return O.send(res, 405, { ok: false, error: 'POST only' });
  const b = S.body(req), act = req.method === 'DELETE' ? 'delete' : b.action;
  if (!Object.prototype.hasOwnProperty.call(actions, act)) return O.send(res, 400, { ok: false, error: 'unknown action' });
  O.send(res, 200, await actions[act](b, req));
});
module.exports.actions = actions;
module.exports.auraOf = auraOf;
