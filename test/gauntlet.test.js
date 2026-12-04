// The trap runs (www/gauntlet.js): levels with a second part behind the door, and continuous levels.
// 1. Every trap alone, in every behaviour: its solver gets through without a death, a trap marked lethal stops the trusting runner
//    (he runs right and jumps the pits, spikes and floor hazards he can see), and an honest one lets him through.
// 2. Every door ending, the same way.
// 3. Every long level, from spawn to the far door, at its world's own tempo: the level's own bot plays its own screen, the run's
//    solver the rest (runs are a mixture: one or two traps, or up to eight; the very first level has only a harmless one).
// 4. No dead ends: pressing both size buttons (the wrong way) can be put right by walking back.
// 5. Built levels: their codes round-trip, levels made from codes and the trap rooms Chaos rolls can be beaten.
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
{ // a built level and its code: every length round-trips, a typo is refused, and levels made from codes can be beaten
  const many = n => Array.from({ length: n }, (_, k) => GA.CAT.filter(q => q[0] !== 'fakedoor')[(k * 7) % (GA.CAT.length - 1)]);
  for (const n of [1, 5, 8, 9, 16, 17, 33, 40, GA.MAXRUN]) { const list = n <= 36 ? GA.CAT.slice(GA.CAT.length - Math.min(n, 36)) : many(n), code = GA.encode(list, n % 5), d = GA.decode(code);
    assert(code.length === 10 * Math.ceil(n / 8) && d && d.e === n % 5 && JSON.stringify(d.list) === JSON.stringify(list), `a level of ${n} traps does not survive its own code (${code})`); }
  assert.strictEqual(GA.decode(GA.encode(many(GA.MAXRUN), 0) + '0000000000'), null, 'a code longer than the biggest level is accepted');
  const code = GA.encode(GA.CAT.slice(0, 5), 4); assert.strictEqual(GA.decode(code.slice(0, 9) + (code[9] === '0' ? '1' : '0')), null, 'a mistyped code is accepted');
  assert(GA.decode(code.toLowerCase().slice(0, 5) + '-' + code.slice(5)), 'a code typed in lower case with a dash is refused');
  { const L = GA.fromCode(GA.encode(many(40), 2)), r = play(L, L.bot, 600); if (!r.won) bad.push(`a 40-trap run made from its code is not solved (stopped at ${r.last})`); }
  { // the tile creator's long levels: eight screens joined the way its + button joins them, and two exits (either one ends it)
    const C = globalThis.CUSTOM; let rows = C.blank(); while (rows[0].length + 30 <= C.MAXW) { const b = C.blank(); rows = rows.map((r, y) => r.slice(0, -1) + b[y].slice(1)); }
    assert.strictEqual(rows[0].length, C.MAXW);
    const put = (x, y, c) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); }; put(2, 12, 'P'); put(C.MAXW - 3, 12, 'O'); put(120, 12, '^');
    const back = C.decode(C.encode({ title: 'long', rows })); assert(back && back.rows.join('') === rows.join(''), 'an eight-screen level does not survive its own code');
    assert(!C.validate(rows.map(r => r + '#')).ok && !C.decode(C.encode({ rows: rows.map(r => r.slice(1)) }).replace(/.$/, '')), 'a level wider than eight screens is accepted');
    const L = C.compile({ title: 'long', rows }), r = play(L, naive(L), 120); if (!r.won) bad.push(`an eight-screen tile level is not walkable to its far door (stopped at ${r.last})`);
    put(60, 12, 'O'); const L2 = C.compile({ title: 'two', rows }), r2 = play(L2, naive(L2), 60); if (!r2.won || parseFloat(r2.secs) > 20) bad.push(`the nearer of two exits does not end the level (${r2.last}, ${r2.secs}s)`);
  }
  for (const cut of [[0, 8], [8, 16], [16, 24], [18, 34]]) { const L = GA.fromCode(GA.encode(GA.CAT.slice(cut[0], cut[1]), cut[0] % 5)), r = play(L, L.bot, 150); if (!r.won) bad.push(`the level made from traps ${cut[0]} to ${cut[1]} of the catalogue is not solved (stopped at ${r.last})`); }
  // Chaos: a world level with a second part behind its door (one from each world), its own bot then the run's solver
  { let g = 0; for (const [w, world] of W.entries()) { const sub = 1, l = world.levels[sub], c = GA.chaosDoor(l, 4242, 6, w); assert(c && c.chaosExt, 'Chaos cannot give level 2 of a world a second part'); globalThis.__tiBot = (globalThis.BOTS[world.num || w + 1] || [])[sub]; ti.load(Object.assign({}, c, { variants: undefined }, (c.variants || [])[0] || {}), 'title'); const d0 = ti.deaths; let k = 0; while (k++ < 120 * 120 && ti.state === 'play') ti.step(1); globalThis.__tiBot = null; if (!(ti.state === 'win' && ti.deaths === d0)) bad.push('Chaos two-part room from W' + (w + 1) + '-2 is not solved'); g += world.levels.length; } }
  // Chaos: the trap rooms it rolls can be beaten, shallow and deep
  for (const [seed, depth] of [[7, 2], [7, 8], [99, 14], [12345, 29]]) { const L = GA.chaosRun(seed, depth, 0), r = play(L, L.bot, 120); if (!r.won) bad.push(`Chaos trap room (seed ${seed}, room ${depth + 1}: ${L.parts.map(p => p.name + (p.k || p.e || 0)).join(' ')}) is not solved (stopped at ${r.last})`); }
}
{ // no dead ends: a timed button that is the only way past can be used again. Press the gravity button, lose your nerve and walk back, then try again
  const L = GA.stage([['flipwalk', 0]]), st = { ph: 0, n: 0 };
  const r = play(L, (v, i) => { const b = v.hazards.find(h => h.type === 'button'); i.j = false; i.jPressed = false; if (st.ph === 0 && b && b.down) st.ph = 1; if (st.ph === 1) { i.l = true; i.r = false; if (++st.n > 110) st.ph = 2; } else { i.l = false; i.r = true; } }, 40);
  if (!r.won) bad.push('the gravity button is a dead end: after pressing it once and walking back, the trap cannot be passed (stopped at ' + r.last + ')');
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
{ const of = k => W.flatMap(w => w.levels).filter(l => l.long && l.long.kind === k).length, all = W.flatMap(w => w.levels), cols = k => all.filter(l => l.long && (k === 'door' ? l.long.kind === 'door' : l.long.kind !== 'door' && l.long.kind !== 'solo')).map(l => l.long.runOf(l.map).map[0].length);
  console.log(`ok: ${GA.LETHAL.length} lethal and ${GA.HONEST.length} honest trap behaviours and 4 door endings solved alone; of ${all.length} levels ${all.length - longs + of('solo')} are one screen (${of('solo')} of them a new short layout), ${of('door') + of('boss')} have a second part behind the door (the boss's is his canvas), ${of('long') + of('mario')} are one continuous level (${of('mario')} of them all run); all ${longs} solved from spawn to the far door, ${Math.round(secs / longs)} s each on average; continuous levels are ${Math.min(...cols('long'))} to ${Math.max(...cols('long'))} tiles long`); }
