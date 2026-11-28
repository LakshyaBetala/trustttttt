// POST /api/score { token, v, worlds: [{ world, deaths, ms }], dailies: [{ date, deaths, ms }], deaths: n }
//   -> { ok, deaths: accepted, total, rejected: [reason...] }. One call carries the client's whole offline queue.
// Every entry is checked on its own (web/ONLINE.md "Anti-cheat"); an implausible one is dropped and named in `rejected`.
'use strict';
const O = require('./_online'), D = require('./_db'), S = require('./_store');

const PER_MIN = 20, MAX_ITEMS = 20, MAX_DELTA = 1000;

module.exports = O.route(async (req, res) => {
  if (req.method !== 'POST') return O.send(res, 405, { ok: false, error: 'POST only' });
  const b = S.body(req), worlds = Array.isArray(b.worlds) ? b.worlds : [], dailies = Array.isArray(b.dailies) ? b.dailies : [];
  if (worlds.length + dailies.length > MAX_ITEMS) throw O.fail(400, 'too many entries');
  if (!O.versionOk(b.v)) throw O.fail(426, 'update the game to post scores');
  const delta = b.deaths === undefined ? 0 : b.deaths;
  if (!Number.isInteger(delta) || delta < 0 || delta > MAX_DELTA) throw O.fail(400, 'deaths');
  if (typeof b.token !== 'string' || b.token.length > 100) throw O.fail(401, 'not signed in');
  const p = (await D.sql('update players set last_seen = now() where token_hash = $1 returning id, deaths', [O.hash(b.token)]))[0];
  if (!p) throw O.fail(401, 'not signed in');
  if (await D.bump('s:' + p.id, 60) > PER_MIN) throw O.fail(429, 'slow down');

  const rejected = [];
  for (const w of worlds) {
    const bad = O.worldProblem(w); if (bad) { rejected.push('world ' + bad); continue; }
    // SET expressions read the old row, so each best keeps the run it came from
    await D.sql(`insert into world_bests (player_id, world, best_deaths, best_deaths_ms, best_ms, best_ms_deaths, version) values ($1, $2, $3, $4, $4, $3, $5)
      on conflict (player_id, world) do update set
        best_deaths = least(world_bests.best_deaths, excluded.best_deaths),
        best_deaths_ms = case when (excluded.best_deaths, excluded.best_deaths_ms) < (world_bests.best_deaths, world_bests.best_deaths_ms) then excluded.best_deaths_ms else world_bests.best_deaths_ms end,
        best_ms = least(world_bests.best_ms, excluded.best_ms),
        best_ms_deaths = case when excluded.best_ms < world_bests.best_ms then excluded.best_ms_deaths else world_bests.best_ms_deaths end,
        version = excluded.version, at = now()`, [p.id, w.world, w.deaths, w.ms, b.v]);
  }
  for (const d of dailies) {
    const bad = O.dailyProblem(d); if (bad) { rejected.push('daily ' + bad); continue; }
    await D.sql(`insert into daily_bests (player_id, day, deaths, ms) values ($1, $2::date, $3, $4)
      on conflict (player_id, day) do update set deaths = excluded.deaths, ms = excluded.ms, at = now()
      where (excluded.deaths, excluded.ms) < (daily_bests.deaths, daily_bests.ms)`, [p.id, d.date, d.deaths, d.ms]);
  }
  let took = 0, total = p.deaths;
  if (delta) { // lifetime deaths only go up, at most DEATHS_PER_MIN a minute; the client keeps the rest and sends it later
    took = O.deathsAccepted(delta, await D.bump('d:' + p.id, 60, delta));
    if (took) total = (await D.sql('update players set deaths = deaths + $2 where id = $1 returning deaths', [p.id, took]))[0].deaths;
  }
  O.send(res, 200, { ok: true, deaths: took, total, rejected });
});
