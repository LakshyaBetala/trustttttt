// The trap runs (www/gauntlet.js): levels with a second part behind the door, and continuous levels.
// 1. Every trap alone, in every behaviour: its solver gets through without a death, a trap marked lethal stops the trusting runner
//    (he runs right and jumps the pits, spikes and floor hazards he can see), and an honest one lets him through.
// 2. Every door ending, the same way.
// 3. Every long level, from spawn to the far door, at its world's own tempo: the level's own bot plays its own screen, the run's
//    solver the rest (runs are a mixture: one or two traps, or up to eight; the very first level has only a harmless one).
// 4. No dead ends: pressing both size buttons (the wrong way) can be put right by walking back.
// Run: node test/gauntlet.test.js [-v]
'use strict';
const assert = require('assert');
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]), parts: true });
const GA = globalThis.GAUNTLET, T = 40, W = globalThis.WORLDS, verbose = process.argv.includes('-v');
const naive = L => (v, i) => {
  i.l = false; i.r = true; i.j = true; i.jPressed = false; if (!v.onGround || v.ty !== 12) return;
  const m = L.map, a = Math.floor((v.cx + 0.75 * T) / T), pit = m[13][a] === '.' || m[13][a] === '~', spike = m[12][a] === '^' || m[12][a + 1] === '^';
  const thing = v.hazards.some(h => (h.type === 'saw' || h.type === 'roll' || h.type === 'sweep' || (h.type === 'sweep' && h.lethal)) && h.y > 11.5 * T && h.x > v.cx && h.x - v.cx < 2.2 * T);
  if (pit || spike || thing) i.jPressed = true;
};
const play = (L, bot, secs = 60) => {
  let last = ''; globalThis.__tiBot = (v, i, s) => { bot(v, i, s); last = `${(v.cx / T).toFixed(1)},${(v.cy / T).toFixed(1)}`; };
  const d0 = ti.deaths; ti.load(L, 'title'); let n = 0; while (n++ < 120 * secs && ti.state === 'play') ti.step(1);
  globalThis.__tiBot = null; return { won: ti.state === 'win' && ti.deaths === d0, last, secs: (n / 120).toFixed(1) };
};
const bad = [];
for (const [name, k] of [...GA.LETHAL, ...GA.HONEST]) {
  const L = GA.stage([[name, k]]), q = L.parts[0], s = play(L, L.bot), n = play(L, naive(L), 30);
  if (verbose) console.log(`${name} ${k}: solver ${s.won ? 'ok' : 'FAILS at ' + s.last} (${s.secs}s) · runner ${n.won ? 'gets through' : 'stopped at ' + n.last}`);
  if (!s.won) bad.push(`${name} ${k}: the solver does not get through (stopped at ${s.last})`);
  if (!!q.lethal === n.won) bad.push(`${name} ${k}: marked ${q.lethal ? 'lethal' : 'honest'} but the trusting runner ${n.won ? 'gets through' : 'is stopped at ' + n.last}`);
}
for (const e of [1, 2, 3, 4]) {
  const L = GA.stage([['saw', 0]], e), s = play(L, L.bot);
  if (verbose) console.log(`exit ${e}: solver ${s.won ? 'ok' : 'FAILS at ' + s.last}`);
  if (!s.won) bad.push(`exit ${e}: the solver does not get through (stopped at ${s.last})`);
}
{ // the size buttons: press both (small, then back to normal), walk back, press the first again, jump the second, walk under the laser
  const L = GA.stage([['size', 0]]); let ph = 0;
  const r = play(L, (v, i) => { i.l = false; i.r = true; i.j = true; i.jPressed = false; const x = v.cx / T - 8; if (ph === 0 && x > 6) ph = 1; if (ph === 1) { i.r = false; i.l = true; if (x < 0.5) ph = 2; } if (ph === 2 && v.onGround && x >= 2.6 && x < 2.95) i.jPressed = true; });
  if (!r.won) bad.push(`size 0: pressing both buttons is a dead end (stopped at ${r.last})`);
}
assert.deepStrictEqual(W.map(w => w.levels.length), [15, 16, 17, 18, 20], 'world sizes');
let longs = 0, walked = 0, secs = 0, traps = 0, g = 0; const per = W.map(() => []);
if (!bad.length) for (const [w, world] of W.entries()) for (const [sub, l] of world.levels.entries()) {
  const i = g++; if (!l.long) continue;
  const lethal = l.long.traps.filter(q => GA.LETHAL.some(c => c[0] === q[0] && c[1] === q[1])).length; traps += lethal; per[w].push(l.long.traps.length);
  globalThis.__tiBot = (globalThis.BOTS[world.num || w + 1] || [])[sub]; ti.start(i, 0); const d0 = ti.deaths; let n = 0;
  while (n++ < 120 * 200 && ti.state === 'play' && ti.li === i) ti.step(1);
  globalThis.__tiBot = null; longs++; walked += l.long.walk ? 1 : 0; secs += n / 120;
  if (!(ti.deaths === d0 && (ti.state === 'win' || ti.state === 'worldclear' || ti.state === 'end'))) {
    const at = ti.hero.x / T, own = l.map[0].length, q = l.long.runOf(l.map).parts.filter(q => q.x0 > 0 && q.x0 - 3 <= at).pop();
    bad.push(`W${w + 1}-${sub + 1} ${l.title}: stopped at ${at.toFixed(1)},${(ti.hero.y / T).toFixed(1)} after ${(n / 120).toFixed(0)} s, ${ti.state} (${at < own ? 'in its own screen' : q ? q.name + ' ' + (q.k || q.e || 0) : 'start of the run'}; ${l.long.walk ? 'walked into' : 'through the door'}; traps: ${l.long.traps.map(q => q.join('')).join(' ')} exit${l.long.e})`);
  }
}
{ // the boss's canvas: a runner who solves every trap but never takes shelter is shot by his eyes
  const last = W[4].levels.length - 1, l = W[4].levels[last], run = l.long.runOf(l.map), bot = run.bot; let i = last; for (let a = 0; a < 4; a++) i += W[a].levels.length;
  run.bot = (v, inp, s) => { (s.bot || (s.bot = {})).raw = 1; bot(v, inp, s); };
  globalThis.__tiBot = (globalThis.BOTS[W[4].num || 5] || [])[last]; ti.start(i, 0); const d0 = ti.deaths; let n = 0; while (n++ < 120 * 120 && ti.state === 'play' && ti.li === i) ti.step(1);
  globalThis.__tiBot = null; run.bot = bot;
  if (!(ti.deaths > d0 && ti.cause === 'laser' && ti.hero.x / T > l.map[0].length)) bad.push(`the boss's canvas: without shelter the runner should be shot by his eyes (state ${ti.state}, cause ${ti.cause}, at ${(ti.hero.x / T).toFixed(0)})`);
}
if (bad.length) { console.error(bad.join('\n')); console.error(`${bad.length} problems`); process.exit(1); }
{ const of = k => W.flatMap(w => w.levels).filter(l => l.long && l.long.kind === k).length, all = W.flatMap(w => w.levels), cols = k => all.filter(l => l.long && (k === 'door' ? l.long.kind === 'door' : l.long.kind !== 'door')).map(l => l.long.runOf(l.map).map[0].length);
  console.log(`ok: ${GA.LETHAL.length} lethal and ${GA.HONEST.length} honest trap behaviours and 4 door endings solved alone; of ${all.length} levels ${all.length - longs} are one screen, ${of('door') + of('boss')} have a second part behind the door (the boss's is his canvas), ${of('long') + of('mario')} are one continuous level (${of('mario')} of them all run); all ${longs} solved from spawn to the far door, ${Math.round(secs / longs)} s each on average; continuous levels are ${Math.min(...cols('long'))} to ${Math.max(...cols('long'))} tiles long`); }
