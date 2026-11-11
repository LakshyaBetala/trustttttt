// The final boss must stay beatable by a human, not only by a bot that starts on the perfect frame: the boss bot waits a
// different time before its first move (0-1 s, like a person reading the screen) and must win from most of those starts,
// so the boss's timing (v2.3 values: words every 2.6 s, the hunt at 185) leaves real windows instead of one lucky phase.
// (A fixed input delay is not a fair test: the bot steers to exact pixel windows, so any lag breaks it even on easy levels.)
// Run: node test/boss.test.js
'use strict';
const assert = require('assert');
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]) });
const last = ti.count - 1, wn = (globalThis.WORLDS[ti.worldOf(last)] || {}).num || ti.worldOf(last) + 1, bot = globalThis.BOTS[wn][ti.subOf(last)];
function clears(variant, waitSteps) {
  let n = 0;
  globalThis.__tiBot = (v, input, s) => { if (n < waitSteps) { input.l = input.r = input.j = false; return; } bot(v, input, s); };
  const d0 = ti.deaths; ti.start(last, variant);
  while (n++ < 120 * 45 && ti.state === 'play' && ti.li === last) ti.step(1);
  globalThis.__tiBot = null;
  return ti.deaths === d0 && (ti.state === 'win' || ti.state === 'worldclear' || ti.state === 'end');
}
const waits = Array.from({ length: 11 }, (_, i) => i * 12); // 0, 0.1 s … 1.0 s
const rows = []; let worst = 1;
for (let v = 0; v < Math.max(1, ti.variants(last)); v++) { const ok = waits.filter(w => clears(v, w)).length / waits.length; rows.push(`v${v}: ${Math.round(ok * 100)}%`); worst = Math.min(worst, ok); }
console.log('boss: wins from varied start times:', rows.join(', '));
assert(worst >= 0.75, `the final boss only works from a few lucky start times (${rows.join(', ')}): too tight for a human`);
console.log('ok: the final boss is beatable from most start times');
