// Skin perks and the touch/keyboard direction rule. Run: node test/perks.test.js
'use strict';
const assert = require('assert');
globalThis.__tiPerks = true; // perks apply to bots only in this test
// extra: preset storage, e.g. a charged MANIFEST [['ti_rwReady', '1']]
const fresh = (skinId, extra = []) => require('./load.js')({ storage: new Map([['ti_skin', JSON.stringify(skinId)], ['ti_owned', JSON.stringify(['classic', skinId])], ['ti_aura', '100'], ['ti_unlocked', '5'], ...extra]) });
const dieOnce = ti => { globalThis.__tiBot = pit; let n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1); n = 0; while (n++ < 400 && ti.state === 'dead') ti.step(1); globalThis.__tiBot = null; };
const pit = (v, i) => { i.r = true; };
// GOAT: every world run starts with a halo. The first death past level 1 respawns in place; the next one restarts the world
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
// GOAT: the halo comes back on every new world run, not mid-run, and never on level 1 (a death there is free anyway)
{
  const { ti } = fresh('goat');
  ti.start(0, 0); assert.strictEqual(ti.lives, 1, 'world run starts with a halo');
  dieOnce(ti); assert.strictEqual(ti.lives, 1, 'a level-1 death does not spend the halo');
  ti.start(1, 0); dieOnce(ti); assert.ok(ti.state === 'play' && ti.lives === 0, 'level 2: halo spent, respawned in place');
  ti.start(2, 0); assert.strictEqual(ti.lives, 0, 'moving on in the same run does not re-arm it');
  ti.start(0, 0); assert.strictEqual(ti.lives, 1, 'a new world run re-arms it');
}
// Delulu charging: the 10th death charges MANIFEST
{
  const { ti } = fresh('delulu', [['ti_rwCharge', '9']]);
  ti.start(1, 0); assert.strictEqual(ti.manifest, 0, 'Delulu: not charged yet'); dieOnce(ti);
  assert.ok(ti.manifest === 1 && ti.charge.rewind === 0, 'Delulu: 10 deaths charge one MANIFEST');
  const { ti: again } = fresh('delulu', [['ti_rwReady', '1']]); again.start(3, 0); assert.strictEqual(again.manifest, 1, 'a charged MANIFEST is kept across sessions and levels');
}
// Daily and custom-level deaths never charge a perk
{
  const { ti } = fresh('delulu', [['ti_rwCharge', '5']]);
  const C = globalThis.CUSTOM, r = C.blank().map(x => x.split('')); r[12][2] = 'P'; r[12][8] = '^'; r[12][29] = 'O';
  const L = C.compile({ title: 't', say: '', rows: r.map(x => x.join('')) }); ti.load(L); assert.ok(ti.li < 0, 'custom level');
  const d0 = ti.deaths; dieOnce(ti); assert.ok(ti.deaths > d0, 'died on the custom level'); assert.ok(ti.charge.rewind === 5 && ti.lives === 0, 'Daily / custom deaths charge nothing and no halo there');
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
  ti.start(0, 0); assert.ok(ti.lives === 1, 'GOAT: the world run arms the halo');
  // walk into W1-1's first trap: the pit is a fall (halo does not block falls), so use the spikes of W1-2 instead
  ti.start(1, 0); globalThis.__tiBot = (v, i) => { i.r = true; i.j = true; if (v.onGround && v.cx > 215 && v.cx < 240) i.jPressed = true; };
  let n = 0; while (n++ < 3000 && ti.state === 'play' && ti.shieldT === 0) ti.step(1);
  globalThis.__tiBot = null;
  assert.strictEqual(ti.state, 'play', 'GOAT: the spike hit did not kill');
  assert.ok(ti.shieldT > 0.8 && ti.lives === 0, `shield running (${ti.shieldT.toFixed(2)}s) and the life spent`);
}
// Delulu MANIFEST charged: a death on level 3+ rewinds one level; on level 2 it would only land on 1 (a restart), so it is kept
{
  const { ti } = fresh('delulu', [['ti_rwReady', '1']]);
  ti.start(0, 0); assert.strictEqual(ti.manifest, 1, 'Delulu: a charged MANIFEST is loaded with the level');
  ti.start(1, 0); dieOnce(ti);
  assert.ok(ti.state === 'continue' && ti.manifest === 1 && ti.charge.rewind === 0, `level 2: normal restart, MANIFEST kept (state ${ti.state}, manifest ${ti.manifest})`);
  ti.start(4, 0); globalThis.__tiBot = pit; let n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1); n = 0; while (n++ < 400 && (ti.state === 'dead' || ti.li !== 3)) ti.step(1);
  globalThis.__tiBot = null;
  assert.strictEqual(ti.li, 3, 'MANIFEST: a death on level 5 rewinds to level 4 instead of restarting the world');
  assert.strictEqual(ti.manifest, 0, 'the rewind spent the charge');
  dieOnce(ti); ti.start(0, 0); ti.start(1, 0); dieOnce(ti); assert.strictEqual(ti.state, 'continue', 'after a rewind, the next world run behaves normally (rewind flag cleared)');
}
// Menace FEAR: a bullet passing the hero is flagged as scared (orange flinch)
{
  const { ti } = fresh('menace');
  globalThis.__tiBot = globalThis.BOTS[2][3]; ti.start(ti.startOf(1) + 3, 0); // W2-4 Cannon fodder on the real route: bullets pass within arm's reach
  let n = 0, slow = false; while (n++ < 1500 && ti.state === 'play') { ti.step(1); if (ti.hazardsFear) slow = true; }
  globalThis.__tiBot = null;
  assert.ok(slow, 'FEAR flagged a bullet near the hero');
}
// GOAT vs the falling ad in W1-3: the crush is absorbed, the ad is cleared, the hero keeps playing
{
  const { ti } = fresh('goat');
  ti.start(0, 0); ti.start(2, 0); // world run arms the halo, straight into Ad break
  globalThis.__tiBot = (v, i) => { i.r = v.cx < 700; }; // trigger the ad (x ≥ 480) and wait under where it lands (x 600+)
  let n = 0; while (n++ < 3000 && ti.state === 'play' && ti.halo) ti.step(1);
  assert.ok(!ti.halo && ti.state === 'play', `the ad crush was absorbed (state ${ti.state})`);
  n = 0; while (n++ < 200 && ti.state === 'play') ti.step(1); // the shield runs out while still standing where the ad fell
  globalThis.__tiBot = null;
  assert.strictEqual(ti.state, 'play', 'not buried in the ad afterwards: still alive after the shield ends');
}
// Sigma: a saw in range lights the LOCK IN rings; the smaller hit box survives a graze that kills Classic
{
  const { ti } = fresh('sigma');
  globalThis.__tiBot = globalThis.BOTS[2][2]; ti.start(ti.startOf(1) + 2, 0); ti.step(5); // W2-3 Spotter on the real route: the saw sweeps the bench you cross
  assert.ok(!ti.lockedIn, 'nothing in range at spawn: no rings');
  let n = 0; while (n++ < 2400 && ti.state === 'play' && !ti.lockedIn) ti.step(1);
  assert.ok(ti.hero.x > 300, `rings came on near the saw, not at spawn (x=${Math.round(ti.hero.x)})`);
  globalThis.__tiBot = null;
  assert.ok(ti.lockedIn, 'Sigma LOCK IN rings came on with the saw in range');
}
// a solver bot that reacts `lag` steps late (an imprecise player); returns true when it died
const lagged = (ti, i, lag) => {
  const bot = globalThis.BOTS[ti.worldOf(i) + 1][ti.subOf(i)], cur = { l: false, r: false, j: false, jPressed: false }, buf = [];
  globalThis.__tiBot = (v, inp, st) => { cur.jPressed = false; bot(v, cur, st); buf.push({ ...cur }); const d = buf.length > lag ? buf.shift() : { l: false, r: false, j: false, jPressed: false }; Object.assign(inp, d); };
  const d0 = ti.deaths; ti.start(i, 0); let n = 0; while (n++ < 120 * 30 && ti.state === 'play' && ti.li === i) ti.step(1);
  globalThis.__tiBot = null; return ti.deaths > d0;
};
// Sigma LOCK IN: W1-5 at a 3-step reaction delay is a graze death; after 5 deaths on that level the same run survives
{
  const { ti } = fresh('sigma');
  for (let k = 1; k <= 5; k++) { assert.ok(!ti.lockOn, `not locked in after ${k - 1} deaths`); assert.ok(lagged(ti, 4, 3), `death ${k}: the graze kills before LOCK IN`); }
  assert.ok(ti.lockOn && ti.lockDeaths[4] === 5, 'LOCKED IN after 5 deaths on W1-5');
  assert.ok(!lagged(ti, 4, 3), 'LOCKED IN: the same graze now misses');
  ti.start(5, 0); assert.ok(!ti.lockOn, 'lock-in is per level: W1-6 starts unlocked');
  const { ti: c } = fresh('classic'); for (let k = 0; k < 6; k++) assert.ok(lagged(c, 4, 3), 'Classic never locks in');
}
// Rizz CHARM: the W1-6 chaser starts exactly half a second later; cannons fire 1.2× slower
{
  const delayOf = id => { const { ti } = fresh(id); globalThis.__tiBot = globalThis.BOTS[1][5]; ti.start(5, 0); ti.step(1); globalThis.__tiBot = null; assert.ok(ti.chaser, `${id}: W1-6 has a chaser`); return ti.chaser.delay; };
  const extra = delayOf('rizz') - delayOf('classic');
  assert.ok(Math.abs(extra - 0.5) < 0.02, `Rizz: chaser starts 0.5 s later (got ${extra.toFixed(3)} s)`);
  const shots = id => { const { ti } = fresh(id); let n = 0, prev = 0; globalThis.__tiBot = (v, i) => { if (v.bullets.length > prev) n += v.bullets.length - prev; prev = v.bullets.length; }; ti.start(ti.startOf(1) + 3, 0); ti.step(120 * 12); globalThis.__tiBot = null; return n; };
  const c = shots('classic'), z = shots('rizz');
  assert.ok(c > 4 && c / z > 1.1 && c / z < 1.35, `Rizz: cannons fire about 1.2× slower (${c} shots vs ${z})`);
}
// Menace FEAR: every bullet on the level moves 20% slower (near or far); Classic bullets never slow down
{
  const ratios = id => { const { ti } = fresh(id), out = []; let last = null;
    const route = globalThis.BOTS[2][3]; globalThis.__tiBot = (v, i, st) => { route(v, i, st); if (last && last.length === v.bullets.length) v.bullets.forEach((b, k) => { if (b.vx && Math.sign(b.vx) === Math.sign(last[k].vx) && Math.abs(b.x - last[k].x) < 40) out.push(Math.abs(b.x - last[k].x) / Math.abs(b.vx / 120) / (v.tempo || 1)); }); last = v.bullets; }; // relative to the world's tempo
    ti.start(ti.startOf(1) + 3, 0); let n = 0; while (n++ < 120 * 12 && ti.state === 'play') ti.step(1); globalThis.__tiBot = null; return out; }; // the real route: bullets pass within arm's reach
  const m = ratios('menace'), c = ratios('classic');
  assert.ok(m.length > 5 && c.length > 5, `bullets passed near the hero (${m.length}, ${c.length})`);
  assert.ok(m.every(r => Math.abs(r - 0.8) < 0.01), 'Menace: every bullet step is 20% slower');
  assert.ok(c.every(r => Math.abs(r - 1) < 0.01), 'Classic: bullets keep full speed');
}
// Menace FEAR also slows chasers: the laser wall and the acid advance 20% slower than for Classic
{
  const chase = id => { const { ti } = fresh(id); globalThis.__tiBot = globalThis.BOTS[1][5]; ti.start(5, 0); let n = 0, a = null; while (n++ < 400 && ti.state === 'play') { ti.step(1); const c = ti.chaser; if (c && c.delay <= 0) { if (a === null) a = c.pos; else if (n > 200) break; } } globalThis.__tiBot = null; const c = ti.chaser; return c ? Math.abs(c.pos - a) : 0; };
  const k = chase('menace') / chase('classic');
  assert.ok(Math.abs(k - 0.8) < 0.05, `Menace: the laser wall moves 20% slower (ratio ${k.toFixed(3)})`);
}
// Menace TERROR: once per world run the lethal hit is scared off (longer shield than GOAT); a fall respawns in place; level 1 never spends it
{
  const { ti } = fresh('menace');
  ti.start(0, 0); assert.strictEqual(ti.lives, 1, 'Menace: a world run arms TERROR');
  ti.start(1, 0); globalThis.__tiBot = (v, i) => { i.r = true; i.j = true; if (v.onGround && v.cx > 215 && v.cx < 240) i.jPressed = true; };
  let n = 0; while (n++ < 3000 && ti.state === 'play' && ti.shieldT === 0) ti.step(1);
  globalThis.__tiBot = null;
  assert.ok(ti.state === 'play' && ti.shieldT > 1.5 && ti.lives === 0, `TERROR absorbed the spikes with a 1.6 s shield (state ${ti.state}, shield ${ti.shieldT.toFixed(2)})`);
  const { ti: f } = fresh('menace'); f.start(0, 0); f.start(1, 0); dieOnce(f); assert.ok(f.state === 'play' && f.lives === 0, 'TERROR: a fall on level 2 respawns in place');
  dieOnce(f); assert.strictEqual(f.state, 'continue', 'the second death restarts the world');
}
// looks-only skins have no perk at all; bots only get perks when a test asks for them
for (const id of ['classic', 'npc', 'ohio']) {
  const { ti } = fresh(id, [['ti_rwReady', '1']]); ti.start(0, 0);
  ti.start(4, 0); assert.ok(ti.lives === 0 && ti.manifest === 0, `${id}: no halo, no manifest`);
  dieOnce(ti); assert.strictEqual(ti.state, 'continue', `${id}: a death past level 1 restarts the world`);
  assert.ok(ti.charge.rewind === 0 && !ti.lockOn, `${id}: nothing charges`);
}
{
  globalThis.__tiPerks = false; const { ti } = fresh('goat'); globalThis.__tiBot = pit; ti.start(0, 0); globalThis.__tiBot = null;
  assert.strictEqual(ti.lives, 0, 'solver bots play without perks unless a test asks'); globalThis.__tiPerks = true;
}
// buying Delulu comes charged; GOAT's halo is there on the first run: no grind before you see the perk
{
  const { ti } = require('./load.js')({ storage: new Map([['ti_aura', '2000'], ['ti_unlocked', '5']]) });
  ti.buy('goat'); ti.start(0, 0); assert.strictEqual(ti.lives, 1, 'GOAT bought: halo on the first run');
  ti.buy('delulu'); ti.start(1, 0); assert.strictEqual(ti.manifest, 1, 'Delulu bought: MANIFEST charged right away');
}
// clearing a world does not hand out free charges
{
  const { ti } = fresh('delulu'); ti.worldClear(ti.startOf(1) - 1); ti.start(ti.startOf(1) + 2, 0); assert.strictEqual(ti.manifest, 0, 'no refill on a world clear: MANIFEST is earned by deaths');
}
// the premium extras draw without errors: Menace's lie detector near fake doors / floors, GOAT's slow-mo save
{
  const { ti } = fresh('menace'); let errs = 0;
  for (let i = 0; i < ti.count; i++) { ti.start(i, 0); for (let x = 40; x < 2400; x += 160) { ti.place(x, 300); try { ti.render(); } catch (e) { if (!errs++) console.error(e); } } }
  assert.strictEqual(errs, 0, 'Menace lie detector renders on every level');
}
// editor props: Inverted toggles like Gravity (first one flips the controls, the next one flips them back)
{
  const { ti } = fresh('classic'), C = globalThis.CUSTOM, r = C.blank().map(x => x.split('')); r[12][2] = 'P'; r[12][6] = 'I'; r[12][12] = 'I'; r[12][29] = 'O';
  ti.load(C.compile({ title: 't', say: '', rows: r.map(x => x.join('')) }), 'title'); const seen = [];
  globalThis.__tiBot = (v, i) => { if (seen[seen.length - 1] !== ti.inverted) seen.push(ti.inverted); i.r = !ti.inverted; i.l = ti.inverted; }; // always "walk right" on screen
  let n = 0; while (n++ < 1200 && ti.state === 'play') ti.step(1); globalThis.__tiBot = null;
  assert.deepStrictEqual(seen, [false, true, false], `inverted on at the first prop, off at the second (${seen})`);
}
// the upside-down curveball (Daily, and World 5 once per level): gravity + hands for 2.2 s, then both come back; waits for you to land; at most twice
// per attempt; campaign levels never get it at random (they have it built into two fixed chase moments)
{
  const { ti } = fresh('classic'), D = globalThis.DAILY, n = [...Array(60).keys()].find(k => D.forDay(k).pair[0] === 2); // screen one has a ceiling
  ti.load(D.forDay(n), 'daily'); ti.step(30);
  ti.key('Space', true); ti.step(6); ti.key('Space', false); ti.spice(7); assert.ok(!ti.inverted && ti.grav > 0, 'mid-jump: it waits');
  let k = 0; while (k++ < 240 && !ti.inverted) ti.step(1); assert.ok(ti.inverted && ti.grav < 0, 'after landing: gravity + hands flipped');
  ti.step(120 * 2.4); assert.ok(!ti.inverted && ti.grav > 0 && ti.state === 'play', `both back after 2.2 s, still alive (${ti.state})`);
  const settle = () => { let j = 0, saw = false; while (j++ < 120 * 6) { ti.step(1); if (ti.inverted) saw = true; if (j > 120 * 2.6 && !ti.inverted && ti.grav > 0) break; } return saw; };
  ti.spice(7); assert.ok(settle(), 'the second one flips too (after landing)');
  ti.spice(7); assert.ok(!settle(), 'a third one in the same attempt is just a joke');
  ti.start(ti.startOf(3), 0); ti.step(30); ti.spice(7); ti.step(60); assert.ok(!ti.inverted && ti.grav > 0, 'worlds 1–4: never at random');
  ti.start(ti.count - 1, 0); ti.step(30); ti.spice(7); assert.ok(ti.inverted && ti.grav < 0, 'World 5: it can happen');
  ti.step(120 * 2.6); ti.spice(7); ti.step(60); assert.ok(!ti.inverted, 'World 5: at most one per level attempt');
}
// the built-in chase flip: the CCTV troll flips gravity for good and the hands for 2.2 s, every play, every variant
{
  const { ti } = fresh('classic'), i = ti.startOf(3) + 12; // W4-13 (the CCTV chase; was W4-12 before W4-8 was added)
  globalThis.__tiBot = globalThis.BOTS[4][12]; ti.start(i, 0); let k = 0, saw = false, t0 = 0;
  while (k++ < 120 * 30 && ti.state === 'play' && ti.li === i) { ti.step(1); if (ti.inverted && !saw) { saw = true; t0 = k; } if (saw && !t0) break; }
  globalThis.__tiBot = null;
  assert.ok(saw && ['win', 'worldclear'].includes(ti.state) || ti.li !== i, `W4-13: hands flipped during the chase and the bot still made it (${ti.state})`);
}
// Both directions held: the most recent press wins instead of a dead stop
{
  const { ti } = fresh('classic');
  ti.start(0, 0); ti.key('KeyD', true); ti.step(60); const x1 = ti.hero.x; ti.key('KeyA', true); ti.step(60); const x2 = ti.hero.x;
  assert.ok(x2 < x1, `holding RIGHT then also LEFT moves left (x ${x1} → ${x2})`);
  ti.key('KeyA', false); ti.step(60); assert.ok(ti.hero.x > x2, 'releasing LEFT resumes RIGHT');
}
console.log('ok: skin perks + direction priority');
