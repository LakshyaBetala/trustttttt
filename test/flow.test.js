// Plays each world straight through the real transitions (win -> load panel -> next sublevel -> ... -> world clear),
// rendering every frame like the device does. Fails on any exception, a transition that hangs, or a sublevel the bot
// cannot clear on that player's variant. Several player seeds cover different per-player variant picks.
// Run: node test/flow.test.js
'use strict';
const assert = require('assert');
const seeds = [1, 2, 3, 4, 5, 6];
let fails = 0;
for (const seed of seeds) {
  const { ti } = require('./load.js')({ storage: new Map([['ti_seed', String(seed)]]) });
  const B = globalThis.BOTS, ws = ti.worldSize;
  const nWorlds = ti.count / ws;
  for (let w = 0; w < nWorlds; w++) {
    const wn = (globalThis.WORLDS[w] || {}).num || w + 1;
    ti.start(w * ws, -1); // -1: the player's own variants, exactly as on a phone
    let cur = -1, s = {}, n = 0, transitT = 0, errs = 0, lastLi = w * ws, trace = [];
    globalThis.__tiBot = (v, i, st) => { const b = B[wn][ti.li % ws]; if (b) b(v, i, st); };
    while (n++ < 120 * 600) {
      const d0 = ti.deaths;
      ti.step(1);
      if (n % 2 === 0) { try { ti.render(); } catch (e) { errs++; if (errs < 3) console.error(`seed ${seed} W${wn}-${ti.li % ws + 1} ${ti.state}: render threw`, e.message); } }
      if (ti.deaths > d0) { console.error(`seed ${seed} W${wn}-${ti.li % ws + 1} v${ti.variant}: bot died during a straight run`); fails++; break; }
      if (ti.state === 'play') transitT = 0; else if (ti.state !== 'dead') transitT += 1 / 120;
      if (ti.state !== 'play' && ti.state !== 'worldclear' && transitT > 3) { console.error(`seed ${seed} W${wn} after ${ti.li % ws + 1}: stuck in '${ti.state}' for 3s`); fails++; break; }
      if (ti.li !== lastLi) { trace.push(`${lastLi % ws + 1}->${ti.li % ws + 1}`); lastLi = ti.li; }
      if (ti.state === 'worldclear') break;
    }
    globalThis.__tiBot = null;
    if (ti.state !== 'worldclear') { if (!fails) console.error(`seed ${seed} W${wn}: never reached world clear (at ${ti.li % ws + 1}, ${ti.state})`); fails++; }
    else if (errs) fails++;
    else if (trace.length !== ws - 1) { console.error(`seed ${seed} W${wn}: transitions ${trace.join(' ')}`); fails++; }
  }
}
assert.strictEqual(fails, 0, `${fails} flow failures`);
console.log(`ok: ${seeds.length} player seeds × every world, straight through with rendering`);
