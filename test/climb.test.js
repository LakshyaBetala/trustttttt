// The stand-alone towers (201 m each, props placed afresh on every entry) must be climbable, and a fall must never kill.
// The shared tower bot (test/bots/w99.js) climbs each one with three different prop layouts. In the two towers that cannot
// kill, it must arrive without a death; in the two that can (saws, the boss), a hit sends it back to the floor, so the test
// is that it still gets to the top in time. The summit towers inside Worlds 1-4 are covered by the level runs (test/run.js).
// Run: node test/climb.test.js
'use strict';
const assert = require('assert');
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]) });
const CL = globalThis.CLIMB, T = 40;
assert(CL && CL.list.length === 4 && CL.world.length === 4, 'four towers and four summits');
function climb(k, seed, limit) {
  const C = CL.make(k, CL.seeded(seed)); globalThis.__tiBot = globalThis.towerBot(C);
  ti.load(C.level, 'climb'); const d0 = ti.deaths; let n = 0;
  while (n++ < 120 * limit && ti.state !== 'win' && ti.state !== 'worldclear') ti.step(1);
  globalThis.__tiBot = null;
  return { won: ti.state === 'win' || ti.state === 'worldclear', deaths: ti.deaths - d0, secs: Math.round(n / 120), props: C.level.hazards.length };
}
const out = [];
for (const k of [0, 1, 2, 3]) for (const seed of [1, 2, 3]) {
  const r = climb(k, seed, 900), name = CL.list[k].name;
  assert(r.won, `${name} layout ${seed}: the bot did not reach the top in 900 s (${r.deaths} deaths, ${r.props} props)`);
  if (k < 2) assert.strictEqual(r.deaths, 0, `${name} must never kill (layout ${seed})`);
  out.push(`${name} #${seed} ${r.secs}s${r.deaths ? '/' + r.deaths + '☠' : ''}`);
}
// the great fall: step off into the centre shaft from high up and land alive on the floor
{ const C = CL.make(0, CL.seeded(9)); globalThis.__tiBot = (v, input) => { input.l = input.r = input.j = false; };
  ti.load(C.level, 'climb'); const d1 = ti.deaths; ti.place(15.5 * T - 13, (C.FLOOR - 150) * T);
  for (let k = 0; k < 120 * 12; k++) ti.step(1);
  assert.strictEqual(ti.deaths, d1, 'a great fall never kills'); assert(ti.hero.y > (C.FLOOR - 2) * T, 'the centre shaft drops you all the way to the floor'); globalThis.__tiBot = null; }
// the wrong door at the top: no death, back on the floor
{ const C = CL.make(0, CL.seeded(5)); assert(C.fakeAt, 'THE CLIMB ends in two doors'); globalThis.__tiBot = (v, input) => { input.l = input.r = input.j = false; };
  ti.load(C.level, 'climb'); const d2 = ti.deaths; ti.place(C.fakeAt.tx * T + 7, (C.fakeAt.ty + 1) * T - 27);
  for (let k = 0; k < 120 * 3; k++) ti.step(1);
  assert.strictEqual(ti.deaths, d2, 'a fake door in a tower never kills'); assert.strictEqual(ti.state, 'play', 'and the climb goes on'); assert(ti.hero.y > (C.FLOOR - 2) * T, 'it puts you back on the floor'); globalThis.__tiBot = null; }
console.log('ok: towers climbable (201 m): ' + out.join(', ') + '; a 150 m drop down the centre shaft lands alive');
