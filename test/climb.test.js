// The towers must be climbable, and a fall must never kill. A simple bot walks each tower's own list of ledges to the
// top: it waits for a saw to clear the shaft it is about to cross, and otherwise never stops. Towers 0 and 1 must be
// cleared without a single death; in 2 (random props, three different layouts) and 3 (the boss) a hit just sends the bot
// back to the floor, so the test is that it still gets to the top in time.
// Run: node test/climb.test.js
'use strict';
const assert = require('assert');
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]) });
const CL = globalThis.CLIMB, T = 40;
assert(CL && CL.list.length === 4, 'four towers');
const rngOf = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function climb(k, seed, limit) {
  const C = CL.make(k, rngOf(seed)); let at = -1, runUp = true;
  const ledgeAt = v => C.steps.findIndex(s => s.row === Math.round((v.cy + 13) / T)); // every ledge (and its bridge) has a row of its own
  globalThis.__tiBot = (v, input) => {
    input.l = input.r = input.j = false;
    if (v.onGround) at = ledgeAt(v);
    const last = C.steps.length - 1, next = C.steps[Math.min(at + 1, last)], cur = at >= 0 ? C.steps[at] : null;
    if (at === last) { const px = (next.x + (next.w > 2 ? 1.5 : 0.5)) * T; input.r = v.cx < px - 4; input.l = v.cx > px + 4; return; } // on the top ledge: walk into the portal
    if (at < 0 && v.onGround && !runUp) { if (v.cx > 150) { input.l = true; return; } runUp = true; } // fell to the floor: walk back to the left wall for the run-up
    if (at >= 0) runUp = false;
    const tx = (next.x + next.w / 2) * T, d = tx > v.cx ? 1 : -1;
    if (v.onGround) {
      const edge = cur ? (d > 0 ? (cur.x + cur.w) * T : cur.x * T) : (d > 0 ? next.x * T - 2 * T : 0), top = cur ? cur.row * T : C.FLOOR * T, far = d > 0 ? next.x * T : (next.x + next.w) * T, mid = (edge + far) / 2, wide = Math.abs(far - edge) > 2.5 * T;
      const saw = v.hazards.some(h => h.type === 'saw' && Math.abs(h.x - mid) < 90 && h.y < top + 50 && h.y > top - 215); // a saw in the shaft, inside the space the jump sweeps
      if (saw && cur && !cur.crumble) { const home = (cur.x + cur.w / 2) * T - d * 12; input.r = v.cx < home - 6; input.l = v.cx > home + 6; return; } // wait back from the edge
      if (d > 0) input.r = true; else input.l = true;
      const lead = wide ? 20 : 40; if (d > 0 ? v.cx > edge - lead : v.cx < edge + lead) input.j = input.jPressed = true; // a 3-tile gap is jumped from the last few pixels
    } else { if (d > 0) input.r = true; else input.l = true; input.j = v.vy < 0; if (Math.abs(tx - v.cx) < 8) input.l = input.r = false; }
  };
  ti.load(C.level, 'climb'); const d0 = ti.deaths; let n = 0;
  while (n++ < 120 * limit && ti.state !== 'win' && ti.state !== 'worldclear') ti.step(1);
  globalThis.__tiBot = null;
  return { won: ti.state === 'win' || ti.state === 'worldclear', deaths: ti.deaths - d0, secs: Math.round(n / 120), at, of: C.steps.length };
}
const out = [];
for (const k of [0, 1]) { const r = climb(k, 1, 200); assert(r.won, `${CL.list[k].name}: the bot did not reach the top (ledge ${r.at} of ${r.of})`); assert.strictEqual(r.deaths, 0, `${CL.list[k].name} must not kill`); out.push(`${CL.list[k].name} ${r.secs}s`); }
for (const seed of [1, 2, 3]) { const r = climb(2, seed, 600); assert(r.won, `RANDOM ACCESS layout ${seed}: the bot did not reach the top in 600 s (ledge ${r.at} of ${r.of}, ${r.deaths} deaths)`); out.push(`RANDOM ACCESS #${seed} ${r.secs}s/${r.deaths}☠`); }
{ const r = climb(3, 1, 600); assert(r.won, `HE IS THE TOWER: the bot did not reach the top in 600 s (ledge ${r.at} of ${r.of}, ${r.deaths} deaths)`); out.push(`HE IS THE TOWER ${r.secs}s/${r.deaths}☠`); }

// the great fall: step off into the centre shaft from high up and land alive on the floor
{ const C = CL.make(0); globalThis.__tiBot = (v, input) => { input.l = input.r = input.j = false; };
  ti.load(C.level, 'climb'); const d1 = ti.deaths; ti.place(15.5 * T - 13, (C.FLOOR - 70) * T);
  for (let k = 0; k < 120 * 8 && !(ti.hero.onGround && k > 60); k++) ti.step(1);
  assert.strictEqual(ti.deaths, d1, 'a great fall never kills'); assert(ti.hero.y > (C.FLOOR - 2) * T, 'the centre shaft drops you all the way to the floor'); globalThis.__tiBot = null; }
console.log('ok: towers climbable: ' + out.join(', ') + '; the centre shaft is a fall to the floor, alive');
