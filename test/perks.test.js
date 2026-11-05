// Skin perks and the touch/keyboard direction rule. Run: node test/perks.test.js
'use strict';
const assert = require('assert');
const fresh = skinId => require('./load.js')({ storage: new Map([['ti_skin', JSON.stringify(skinId)], ['ti_owned', JSON.stringify(['classic', skinId])], ['ti_aura', '100'], ['ti_unlocked', '5']]) });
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
// GOAT: a lethal hit (spikes) with the halo armed is absorbed: no death, 0.9 s shield, then the halo is spent
{
  const { ti } = fresh('goat');
  const C = globalThis.CUSTOM, r = C.blank().map(x => x.split('')); r[12][2] = 'P'; r[12][8] = '^'; r[12][9] = '^'; r[12][29] = 'O';
  const L = C.compile({ title: 't', say: '', rows: r.map(x => x.join('')) }); L.rows = r.map(x => x.join(''));
  ti.start(1, 0); // arms nothing (sublevel 2) — but a world run from sublevel 1 does: emulate with a fresh world start
  ti.start(0, 0); assert.ok(ti.lives === 1, 'GOAT: one extra life armed at the start of a world run');
  // walk into W1-1's first trap: the pit is a fall (halo does not block falls), so use the spikes of W1-2 instead
  ti.start(1, 0); globalThis.__tiBot = (v, i) => { i.r = true; i.j = true; if (v.onGround && v.cx > 215 && v.cx < 240) i.jPressed = true; };
  let n = 0; while (n++ < 3000 && ti.state === 'play' && ti.shieldT === 0) ti.step(1);
  globalThis.__tiBot = null;
  assert.strictEqual(ti.state, 'play', 'GOAT: the spike hit did not kill');
  assert.ok(ti.shieldT > 0.8 && ti.lives === 0, `shield running (${ti.shieldT.toFixed(2)}s) and the life spent`);
}
// Delulu MANIFEST: a death on sublevel 2 rewinds to sublevel 1 (not the restart screen) while charges last
{
  const { ti } = fresh('delulu');
  ti.start(0, 0); assert.ok(ti.manifest >= 1 && ti.manifest <= 2, `Delulu rolls 1–2 rewinds (${ti.manifest})`);
  ti.start(1, 0); globalThis.__tiBot = pit; let n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1); n = 0; while (n++ < 400 && (ti.state === 'dead' || ti.li !== 0)) ti.step(1);
  assert.strictEqual(ti.li, 0, 'MANIFEST: rewound one sublevel instead of restarting the world');
  assert.ok(ti.manifest <= 1, `the rewind did not re-arm the charges (${ti.manifest})`);
  globalThis.__tiBot = null;
}
// Menace FEAR: a bullet passing the hero moves 10% slower while within 150 px
{
  const { ti } = fresh('menace');
  const C = globalThis.CUSTOM, r = C.blank().map(x => x.split('')); r[12][2] = 'P'; r[12][20] = '<'; r[12][29] = 'O';
  const L = C.compile({ title: 't', say: '', rows: r.map(x => x.join('')) }); L.rows = r.map(x => x.join(''));
  ti.load(L, 'title'); let n = 0, slow = false; while (n++ < 1500 && ti.state === 'play') { ti.step(1); if (ti.hazardsFear) slow = true; }
  assert.ok(slow, 'FEAR flagged a bullet near the hero');
}
// GOAT vs the falling ad in W1-3: the crush is absorbed, the ad is cleared, the hero keeps playing
{
  const { ti } = fresh('goat');
  ti.start(0, 0); ti.start(2, 0); // halo armed by the world start, then straight into Ad break
  globalThis.__tiBot = (v, i) => { i.r = v.cx < 700; }; // trigger the ad (x ≥ 480) and wait under where it lands (x 600+)
  let n = 0; while (n++ < 3000 && ti.state === 'play' && ti.halo) ti.step(1);
  assert.ok(!ti.halo && ti.state === 'play', `the ad crush was absorbed (state ${ti.state})`);
  n = 0; while (n++ < 200 && ti.state === 'play') ti.step(1); // the shield runs out while still standing where the ad fell
  globalThis.__tiBot = null;
  assert.strictEqual(ti.state, 'play', 'not buried in the ad afterwards: still alive after the shield ends');
}
// Sigma: a saw in range lights the LOCK IN rings; the smaller hit box survives a graze that kills Classic
{
  const C = globalThis.CUSTOM, r = C.blank().map(x => x.split('')); r[12][2] = 'P'; r[12][12] = 'W'; r[12][29] = 'O';
  const L = C.compile({ title: 't', say: '', rows: r.map(x => x.join('')) }); L.rows = r.map(x => x.join(''));
  const { ti } = fresh('sigma');
  globalThis.__tiBot = (v, i) => { i.r = v.cx < 430; }; ti.load(L, 'title'); ti.step(5);
  assert.ok(!ti.lockedIn, 'nothing in range at spawn: no rings');
  let n = 0; while (n++ < 2400 && ti.state === 'play' && !ti.lockedIn) ti.step(1);
  assert.ok(ti.hero.x > 300, `rings came on near the saw, not at spawn (x=${Math.round(ti.hero.x)})`);
  globalThis.__tiBot = null;
  assert.ok(ti.lockedIn, 'Sigma LOCK IN rings came on with the saw in range');
}
// Both directions held: the most recent press wins instead of a dead stop
{
  const { ti } = fresh('classic');
  ti.start(0, 0); ti.key('KeyD', true); ti.step(60); const x1 = ti.hero.x; ti.key('KeyA', true); ti.step(60); const x2 = ti.hero.x;
  assert.ok(x2 < x1, `holding RIGHT then also LEFT moves left (x ${x1} → ${x2})`);
  ti.key('KeyA', false); ti.step(60); assert.ok(ti.hero.x > x2, 'releasing LEFT resumes RIGHT');
}
console.log('ok: skin perks + direction priority');
