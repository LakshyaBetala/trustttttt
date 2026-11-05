// Skin perks and the touch/keyboard direction rule. Run: node test/perks.test.js
'use strict';
const assert = require('assert');
const fresh = skinId => require('./load.js')({ storage: new Map([['ti_skin', JSON.stringify(skinId)], ['ti_owned', JSON.stringify(['classic', skinId])], ['ti_aura', '100']]) });
const pit = (v, i) => { i.r = true; };
// GOAT: the first death past sublevel 1 of a world run respawns on the same sublevel; the second one restarts the world
{
  const { ti } = fresh('goat');
  ti.start(0, 0); // playing from the title path arms the halo; emulate: start at sublevel 1 then clear into 2 via the bot
  const bot = globalThis.BOTS[1][0]; globalThis.__tiBot = bot; let n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1);
  assert.strictEqual(ti.state, 'win', 'bot clears W1-1');
  n = 0; while (n++ < 400 && ti.li === 0) ti.step(1); // through the load wipe into W1-2
  n = 0; while (n++ < 400 && ti.state !== 'play') ti.step(1);
  assert.strictEqual(ti.li, 1, 'now on W1-2');
  globalThis.__tiBot = pit; n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1);
  n = 0; while (n++ < 400 && ti.state === 'dead') ti.step(1);
  assert.strictEqual(ti.state, 'play', 'GOAT: first death on sublevel 2 respawns in place');
  assert.strictEqual(ti.li, 1, 'still on W1-2');
  n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1); n = 0; while (n++ < 400 && ti.state === 'dead') ti.step(1);
  assert.strictEqual(ti.state, 'continue', 'GOAT: the second death restarts the world as usual');
  globalThis.__tiBot = null;
}
// Classic: the first death on sublevel 2 restarts the world (no halo)
{
  const { ti } = fresh('classic');
  ti.start(1, 0); globalThis.__tiBot = pit; let n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1); n = 0; while (n++ < 400 && ti.state === 'dead') ti.step(1);
  assert.strictEqual(ti.state, 'continue', 'no skin perk: death on sublevel 2 → restart screen');
  globalThis.__tiBot = null;
}
// Both directions held: the most recent press wins instead of a dead stop
{
  const { ti } = fresh('classic');
  ti.start(0, 0); ti.key('KeyD', true); ti.step(60); const x1 = ti.hero.x; ti.key('KeyA', true); ti.step(60); const x2 = ti.hero.x;
  assert.ok(x2 < x1, `holding RIGHT then also LEFT moves left (x ${x1} → ${x2})`);
  ti.key('KeyA', false); ti.step(60); assert.ok(ti.hero.x > x2, 'releasing LEFT resumes RIGHT');
}
console.log('ok: skin perks + direction priority');
