// How many deaths does a long level's trap run cost a player who knows nothing? The level's own bot plays its own screen; from the
// start of the run a blind learner plays the way a person does: run right, jump what you can see, die, and try something else just
// before the spot (a jump, a pause, walking instead of jumping, going back), keeping the first change that gets further. It has no
// idea what the traps are. Attempts that end in a death are counted as deaths; attempts where it just gets lost are dead ends.
// Run: node test/learn.js [world level] ...   (default: the third level of each world)   e.g. node test/learn.js 1 2 5 4
'use strict';
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]), parts: true });
const T = 40, W = globalThis.WORLDS;
const args = process.argv.slice(2).map(Number), jobs = []; for (let k = 0; k + 1 < args.length; k += 2) jobs.push([args[k], args[k + 1]]);
if (!jobs.length) W.forEach((w, n) => { const i = w.levels.findIndex((l, k) => k > 1 && l.long); jobs.push([n + 1, i + 1]); });
const OFF = [0.6, 1.2, 1.8, 2.5, 3.2, 4, 5, 6, 7.5, 9, 11, 13, 15], FAR = [12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17]; // FAR: when nothing killed him and he is simply lost at the end
const KINDS = [['jump'], ['wait', 70], ['walk'], ['wait', 150], ['back', 2.5], ['back', 6], ['wait', 240], ['back', 12], ['back', 18]];
for (const [w, sub] of jobs) {
  const l = W[w - 1].levels[sub - 1]; if (!l || !l.long) { console.log(`W${w}-${sub}: not a long level`); continue; }
  let i = sub - 1; for (let a = 0; a < w - 1; a++) i += W[a].levels.length;
  const run = l.long.runOf(l.map), solver = run.bot, m = run.map, own = (W[w - 1].num && globalThis.BOTS[W[w - 1].num] || globalThis.BOTS[w])[sub - 1]; let runs = 0;
  const attempt = plan => {
    const done = plan.map(() => 0); let best = 0, bestAt = 0, n = 0, x = 0;
    run.bot = (v, inp) => {
      inp.l = false; inp.r = true; inp.j = true; inp.jPressed = false; let calm = false;
      plan.forEach((a, k) => {
        if (v.cx < a.x) return;
        if (a.kind === 'walk') { if (v.cx < a.x + 3 * T) calm = true; return; }
        if (done[k] === true) return;
        if (a.kind === 'jump') { if (v.onGround) { inp.jPressed = true; done[k] = true; } }
        else if (a.kind === 'wait') { inp.r = false; if (++done[k] > a.n) done[k] = true; }
        else if (a.kind === 'back') { inp.r = false; inp.l = true; if (v.cx <= a.x - a.n * T) done[k] = true; }
      });
      if (v.onGround && v.ty === 12 && !calm && inp.r) { const a = Math.floor((v.cx + 0.75 * T) / T); if (m[13][a] === '.' || m[12][a] === '^' || m[12][a + 1] === '^' || v.hazards.some(h => (h.type === 'saw' || h.type === 'roll' || h.type === 'sweep') && h.y > 11.5 * T && h.x > v.cx && h.x - v.cx < 2.2 * T)) inp.jPressed = true; }
    };
    globalThis.__tiBot = own; ti.start(i, 0); const d0 = ti.deaths;
    while (n++ < 120 * 150 && ti.state === 'play' && ti.li === i) { ti.step(1); x = ti.hero.x; if (x > best + 4) { best = x; bestAt = n; } if (n - bestAt > 120 * 12) break; } // twelve seconds without new ground: lost
    globalThis.__tiBot = null; runs++;
    return { won: ti.deaths === d0 && (ti.state === 'win' || ti.state === 'worldclear' || ti.state === 'end'), x: ti.state === 'play' ? best : x, died: ti.deaths !== d0 };
  };
  const plan = []; let res = attempt(plan), deaths = 0, lost = 0, stuck = null;
  while (!res.won && runs < 4000) {
    if (res.died) deaths++; else lost++; let next = null;
    search: for (const o of res.died ? OFF : [...OFF, ...FAR]) for (const [kind, n] of KINDS) {
      const c = [...plan, { x: res.x - o * T, kind, n }].sort((a, b) => a.x - b.x), r = attempt(c);
      if (r.won || r.x > res.x + 1.2 * T) { next = { plan: c, r }; break search; }
      if (r.died) deaths++; else lost++;
    }
    if (!next) { stuck = res.x; break; }
    plan.length = 0; plan.push(...next.plan); res = next.r;
  }
  run.bot = solver;
  const traps = l.long.traps.map(q => q.join('')).join(' ') + ' exit' + l.long.e;
  console.log(`W${w}-${sub} ${l.title} (${traps}): ${res.won ? `learned after ${deaths} deaths (and ${lost} dead ends), with ${plan.length} things to remember` : `not learned after ${deaths} deaths: stuck at tile ${(stuck / T).toFixed(0)} (${(run.parts.filter(q => q.x0 > 0 && q.x0 - 3 <= stuck / T).pop() || {}).name})`}`);
}
