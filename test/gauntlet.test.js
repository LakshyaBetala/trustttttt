// The continuation parts (www/gauntlet.js).
// 1. Every trap alone, in every behaviour: its solver gets through without a death, a trap marked lethal stops the trusting runner
//    (he runs right and jumps the pits, spikes and floor hazards he can see), and an honest one lets him through.
// 2. Every door ending, the same way.
// 3. Every part of every level, at its world's own tempo: the solver gets through, and each part holds at least two lethal traps (2 to 5 traps a part in World 1, 6 to 9 in World 5).
// Run: node test/gauntlet.test.js [-v]
'use strict';
const assert = require('assert');
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]), parts: true });
const GA = globalThis.GAUNTLET, T = 40, W = globalThis.WORLDS, verbose = process.argv.includes('-v');
const naive = L => (v, i) => {
  i.l = false; i.r = true; i.j = true; i.jPressed = false; if (!v.onGround || v.ty !== 12) return;
  const m = L.map, a = Math.floor((v.cx + 0.75 * T) / T), pit = m[13][a] === '.' || m[13][a] === '~', spike = m[12][a] === '^' || m[12][a + 1] === '^';
  const thing = v.hazards.some(h => (h.type === 'saw' || h.type === 'roll' || (h.type === 'sweep' && h.lethal)) && h.y > 11.5 * T && h.x > v.cx && h.x - v.cx < 2.2 * T);
  if (pit || spike || thing) i.jPressed = true;
};
const play = (L, bot, secs = 60) => { let last = ''; globalThis.__tiBot = (v, i, s) => { bot(v, i, s); last = `${(v.cx / T).toFixed(1)},${(v.cy / T).toFixed(1)}`; }; const d0 = ti.deaths; ti.load(L, 'title'); let n = 0; while (n++ < 120 * secs && ti.state === 'play') ti.step(1); globalThis.__tiBot = null; return { won: ti.state === 'win' && ti.deaths === d0, last, secs: (n / 120).toFixed(1) }; };
const bad = [];
for (const [name, k] of [...GA.LETHAL, ...GA.HONEST]) {
  const L = GA.stage([[name, k]]), q = L.parts[0], s = play(L, L.bot), n = play(L, naive(L), 30);
  if (verbose) console.log(`${name} ${k}: solver ${s.won ? 'ok' : 'FAILS at ' + s.last} (${s.secs}s) · runner ${n.won ? 'gets through' : 'stopped at ' + n.last}`);
  if (!s.won) bad.push(`${name} ${k}: the solver does not get through (stopped at ${s.last})`);
  if (!!q.lethal === n.won) bad.push(`${name} ${k}: marked ${q.lethal ? 'lethal' : 'honest'} but the trusting runner ${n.won ? 'gets through' : 'is stopped at ' + n.last}`);
}
for (const e of [1, 2, 3, 4]) {
  const L = GA.stage([['saw', 0]], e), s = play(L, L.bot), n = play(L, naive(L), 30);
  if (verbose) console.log(`exit ${e}: solver ${s.won ? 'ok' : 'FAILS at ' + s.last} · runner ${n.won ? 'gets through' : 'stopped at ' + n.last}`);
  if (!s.won) bad.push(`exit ${e}: the solver does not get through (stopped at ${s.last})`);
}
assert.deepStrictEqual(W.map(w => w.levels.length), [15, 16, 17, 18, 20], 'world sizes');
let parts = 0, secs = 0, traps = 0, g = 0;
if (!bad.length) for (const [w, world] of W.entries()) for (const l of world.levels) {
  const i = g++; if (!l.more) continue;
  l.more.forEach((L, k) => {
    const lethal = L.parts.filter(q => q.lethal).length; traps += lethal; assert(lethal >= 2, `W${w + 1}-${ti.subOf(i) + 1} part ${k + 2}: only ${lethal} lethal traps`);
    let last = ''; globalThis.__tiBot = v => { last = `${(v.cx / T).toFixed(1)},${(v.cy / T).toFixed(1)}`; }; ti.startPart(i, k + 1, 0); const d0 = ti.deaths; let n = 0;
    while (n++ < 120 * 120 && ti.state === 'play' && ti.li === i && ti.part === k + 1) ti.step(1);
    globalThis.__tiBot = null; parts++; secs += n / 120; last = (ti.hero.x / T).toFixed(1) + ',' + (ti.hero.y / T).toFixed(1) + ' after ' + (n / 120).toFixed(0) + ' s, ' + ti.state;
    const ok = ti.deaths === d0 && (ti.part === k + 2 || ti.state === 'win' || ti.state === 'worldclear');
    if (!ok) { const at = +last.split(',')[0], q = L.parts.filter(q => q.x0 - 3 <= at).pop(); bad.push(`W${w + 1}-${ti.subOf(i) + 1} part ${k + 2}: the solver stopped at ${last} (${q ? q.name + ' ' + (q.k || q.e || 0) : '?'}; traps: ${L.parts.map(q => q.name + (q.k || q.e || 0)).join(' ')})`); }
  });
}
if (bad.length) { console.error(bad.join('\n')); console.error(`${bad.length} problems`); process.exit(1); }
console.log(`ok: ${GA.LETHAL.length} lethal and ${GA.HONEST.length} honest trap behaviours and 4 door endings solved alone; ${parts} continuation parts solved (${Math.round(secs / parts)} s each on average, ${(traps / parts).toFixed(1)} lethal traps per part)`);
