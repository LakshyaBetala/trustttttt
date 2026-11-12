// How many deaths does a part cost a player who knows nothing? A blind learner plays it the way a person does: run right, jump what
// you can see, die, and try something else just before the spot (a jump, a pause, walking instead of jumping, going back), keeping
// the first change that gets further. It has no idea what the traps are. Every failed attempt counts as a death.
// Run: node test/learn.js [world level part] ...   (default: one part from each world)   e.g. node test/learn.js 1 2 2 5 4 3
'use strict';
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]), parts: true });
const T = 40, W = globalThis.WORLDS;
const args = process.argv.slice(2).map(Number), jobs = []; for (let k = 0; k + 2 < args.length + 0 && args.length; k += 3) jobs.push(args.slice(k, k + 3));
if (!jobs.length) W.forEach((w, n) => { const i = w.levels.findIndex((l, k) => k > 1 && l.more); jobs.push([n + 1, i + 1, 2]); });
const index = (w, l) => { let g = 0; for (let a = 0; a < w - 1; a++) g += W[a].levels.length; return g + l - 1; };
const OFF = [0.6, 1.2, 1.8, 2.5, 3.2, 4, 5, 6, 7.5, 9, 11, 13, 15], FAR = [12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17], /* FAR: when nothing killed him and he is simply lost at the end */ KINDS =[['jump'], ['wait', 70], ['walk'], ['wait', 150], ['back', 6], ['wait', 240], ['back', 12], ['back', 18]];
for (const [w, l, part] of jobs) {
  const i = index(w, l), L = W[w - 1].levels[l - 1].more[part - 2], solver = L.bot, m = L.map; let runs = 0;
  const attempt = plan => {
    const done = plan.map(() => 0); let best = 0, bestAt = 0, n = 0, x = 0;
    L.bot = (v, inp) => {
      inp.l = false; inp.r = true; inp.j = true; inp.jPressed = false; let calm = false;
      plan.forEach((a, k) => {
        if (v.cx < a.x) return;
        if (a.kind === 'walk') { if (v.cx < a.x + 3 * T) calm = true; return; }
        if (done[k] === true) return;
        if (a.kind === 'jump') { if (v.onGround) { inp.jPressed = true; done[k] = true; } }
        else if (a.kind === 'wait') { inp.r = false; if (++done[k] > a.n) done[k] = true; }
        else if (a.kind === 'back') { inp.r = false; inp.l = true; if (v.cx <= a.x - a.n * T) done[k] = true; }
      });
      if (v.onGround && v.ty === 12 && !calm && inp.r) { const a = Math.floor((v.cx + 0.75 * T) / T); if (m[13][a] === '.' || m[12][a] === '^' || m[12][a + 1] === '^' || v.hazards.some(h => (h.type === 'saw' || h.type === 'roll') && h.y > 11.5 * T && h.x > v.cx && h.x - v.cx < 2.2 * T)) inp.jPressed = true; }
    };
    globalThis.__tiBot = () => {}; ti.startPart(i, part - 1, 0); const d0 = ti.deaths;
    while (n++ < 120 * 90 && ti.state === 'play' && ti.part === part - 1) { ti.step(1); x = ti.hero.x; if (x > best + 4) { best = x; bestAt = n; } if (n - bestAt > 120 * 9) break; } // nine seconds without new ground: stuck
    globalThis.__tiBot = null; runs++;
    return { won: ti.deaths === d0 && (ti.part === part || ti.state === 'win' || ti.state === 'worldclear'), x: ti.state === 'play' ? best : x, died: ti.deaths !== d0 };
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
  L.bot = solver;
  const traps = L.parts.map(q => q.name + (q.k || q.e || 0)).join(' ');
  console.log(`W${w}-${l} part ${part} (${traps}): ${res.won ? `learned after ${deaths} deaths (and ${lost} dead ends), with ${plan.length} things to remember` : `not learned after ${deaths} deaths: stuck at tile ${(stuck / T).toFixed(0)} (${(L.parts.filter(q => q.x0 - 3 <= stuck / T).pop() || {}).name})`}`);
}
