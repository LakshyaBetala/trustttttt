// POST /api/player { action, ... } -> accounts without passwords (see web/ONLINE.md). DELETE /api/player { token } = action 'delete'.
//   hello  { token?, platform }  -> { ok, token?, name, deaths }   a new anonymous player when the token is missing or unknown
//   claim  { token, name }       -> { ok, name, code }             the recovery code is returned this once, only its hash is kept
//   login  { name, code }        -> { ok, token, name, deaths }    new device token; the old device is signed out
//   recode { token }             -> { ok, code }                   a fresh recovery code (the old one stops working)
//   delete { token } | { name, code } -> { ok }                    hard delete: player and scores; purchases keep the payment row, unlinked
'use strict';
const O = require('./_online'), D = require('./_db'), S = require('./_store');

const WINDOW = 3600, NAME_FAILS = 8, IP_FAILS = 30, NEW_PER_IP = 30; // per hour
const platform = p => (['web', 'android', 'ios'].includes(p) ? p : 'web');

async function who(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) throw O.fail(401, 'not signed in');
  const r = await D.sql('update players set last_seen = now() where token_hash = $1 returning id, name, deaths, recovery_hash', [O.hash(token)]);
  if (!r.length) throw O.fail(401, 'not signed in');
  return r[0];
}
// name + recovery code -> player, with failed attempts counted per name and per ip
async function byCode(req, name, code) {
  if (typeof name !== 'string' || name.length > 16) throw O.fail(400, 'name');
  const keys = ['login:' + name.toLowerCase(), 'loginip:' + O.hash(O.ip(req))];
  const seen = await D.sql(`select key, n from rate where key = any($1) and start > now() - make_interval(secs => $2)`, [keys, WINDOW]);
  const n = k => (seen.find(r => r.key === k) || { n: 0 }).n;
  if (n(keys[0]) >= NAME_FAILS || n(keys[1]) >= IP_FAILS) throw O.fail(429, 'too many wrong tries. wait an hour.');
  const r = await D.sql('select id, name, deaths, recovery_hash from players where lower(name) = lower($1)', [name]);
  const c = O.cleanCode(code);
  if (r.length && c.length === 12 && O.sameHash(r[0].recovery_hash, O.hash(c))) return r[0];
  await Promise.all([D.bump(keys[0], WINDOW), D.bump(keys[1], WINDOW)]);
  throw O.fail(403, 'wrong name or code');
}

const actions = {
  async hello(b, req) {
    if (b.token) { try { const p = await who(b.token); return { ok: true, name: p.name, deaths: p.deaths }; } catch (e) { if (e.status !== 401) throw e; } }
    if (await D.bump('new:' + O.hash(O.ip(req)), WINDOW) > NEW_PER_IP) throw O.fail(429, 'slow down');
    const token = O.newToken();
    await D.sql('insert into players (token_hash, platform) values ($1, $2)', [O.hash(token), platform(b.platform)]);
    return { ok: true, token, name: null, deaths: 0 };
  },
  async claim(b) {
    const p = await who(b.token);
    if (p.name) throw O.fail(409, 'you already have a name');
    const bad = O.nameProblem(b.name); if (bad) throw O.fail(400, bad);
    if (await D.bump('claim:' + p.id, 3600) > 20) throw O.fail(429, 'slow down');
    const code = O.newCode();
    try { await D.sql('update players set name = $2, recovery_hash = $3 where id = $1', [p.id, b.name, O.hash(code)]); } catch (e) { if (e.code === '23505') throw O.fail(409, 'that name is taken'); throw e; }
    return { ok: true, name: b.name, code };
  },
  async login(b, req) {
    const p = await byCode(req, b.name, b.code), token = O.newToken();
    await D.sql('update players set token_hash = $2, last_seen = now(), platform = $3 where id = $1', [p.id, O.hash(token), platform(b.platform)]);
    return { ok: true, token, name: p.name, deaths: p.deaths };
  },
  async recode(b) {
    const p = await who(b.token);
    if (!p.name) throw O.fail(409, 'claim a name first');
    const code = O.newCode();
    await D.sql('update players set recovery_hash = $2 where id = $1', [p.id, O.hash(code)]);
    return { ok: true, code };
  },
  async delete(b, req) {
    const p = b.token ? await who(b.token) : await byCode(req, b.name, b.code);
    await D.sql('delete from players where id = $1', [p.id]); // scores cascade; purchases.player_id becomes null
    await D.sql('delete from rate where key = any($1)', [['s:' + p.id, 'd:' + p.id, 'claim:' + p.id]]);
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
