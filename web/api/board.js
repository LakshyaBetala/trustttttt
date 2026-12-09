// GET /api/board?b=total (default) | b=aura | b=w1..w5&by=deaths|time | b=daily&date=YYYY-MM-DD | b=shame      (+ &me=<name> for the caller's own rank)
//   -> { ok, board, top: [{ rank, name, deaths, ms }] (50), me: { rank, ... } | null }
// Only named, unbanned players appear. Names are public, so `me` is a name, not a token, and every URL stays cacheable.
'use strict';
const O = require('./_online'), D = require('./_db');

const SHOWN = `p.name is not null and not p.banned`;
const WORLD = { from: `world_bests x join players p on p.id = x.player_id where x.world = $2 and ${SHOWN}` };
const BOARDS = { // fixed SQL per board: user input only ever arrives as $1 (me) and $2 (world or date)
  deaths: { ...WORLD, cols: 'x.best_deaths as deaths, x.best_deaths_ms as ms', order: 'x.best_deaths, x.best_deaths_ms' },
  time: { ...WORLD, cols: 'x.best_ms_deaths as deaths, x.best_ms as ms', order: 'x.best_ms, x.best_ms_deaths' },
  daily: { from: `daily_bests x join players p on p.id = x.player_id where x.day = $2::date and ${SHOWN}`, cols: 'x.deaths, x.ms', order: 'x.deaths, x.ms' },
  shame: { from: `players p where p.deaths > 0 and ${SHOWN}`, cols: 'p.deaths, null::int as ms', order: 'p.deaths desc' },
  aura: { from: `players p where p.aura_total > 0 and ${SHOWN}`, cols: 'p.aura_total as aura, 0 as deaths, null::int as ms', order: 'p.aura_total desc' },
  // overall: most worlds cleared, then fewest deaths across those clears, then the least time
  total: { from: `(select player_id, count(*)::int as worlds, sum(best_deaths)::int as deaths, sum(best_deaths_ms)::bigint as ms from world_bests group by player_id) x join players p on p.id = x.player_id where ${SHOWN}`, cols: 'x.worlds, x.deaths, least(x.ms, 2147483647)::int as ms', order: 'x.worlds desc, x.deaths, x.ms' },
};

module.exports = O.route(async (req, res) => {
  if (req.method !== 'GET') return O.send(res, 405, { ok: false, error: 'GET only' });
  const q = new URL(req.url || '/', 'http://x').searchParams, b = q.get('b') || '', me = (q.get('me') || '').slice(0, 16);
  let kind, arg;
  if (/^w[1-5]$/.test(b)) { kind = q.get('by') === 'time' ? 'time' : 'deaths'; arg = +b[1]; }
  else if (b === 'daily') { kind = 'daily'; arg = q.get('date') || O.dayStr(new Date()); if (!/^\d{4}-\d{2}-\d{2}$/.test(arg) || isNaN(Date.parse(arg))) throw O.fail(400, 'date'); }
  else if (b === 'shame') kind = 'shame';
  else if (b === 'aura') kind = 'aura';
  else if (b === 'total' || b === '') kind = 'total';
  else throw O.fail(400, 'unknown board');
  const B = BOARDS[kind];
  // the caller's row sorts first so the limit never cuts it, then everything is put back in rank order
  const rows = await D.sql(`with r as (select p.name, ${B.cols}, rank() over (order by ${B.order})::int as rank from ${B.from})
    select * from r where rank <= 50 or lower(name) = lower($1) order by (lower(name) = lower($1)) desc, rank, name limit 51`, arg === undefined ? [me] : [me, arg]);
  const mine = me && rows.find(r => r.name.toLowerCase() === me.toLowerCase());
  const top = rows.filter(r => r.rank <= 50).sort((a, c) => a.rank - c.rank || (a.name < c.name ? -1 : 1)).slice(0, 50);
  O.send(res, 200, { ok: true, board: kind === 'deaths' || kind === 'time' ? b + ':' + kind : kind, top, me: mine || null }, 'public, max-age=0, s-maxage=30, stale-while-revalidate=120');
});
