// Aura rules, enforced: start at 20, first launch pays no login, death −1 (never below −50), a sublevel's first clear pays +3 (never again),
// a world clear pays +40 (first time) / +10 (again), +100 once for all worlds, editor tests are free, friend levels +5 capped at 3/day.
// Run: node test/economy.test.js
'use strict';
const assert = require('assert');
const { storage, ti } = require('./load.js')();
const aura = () => +storage.get('ti_aura');
const bot1 = globalThis.BOTS[1][0];
const play = (i, bot, maxSteps = 120 * 20) => { globalThis.__tiBot = bot; ti.start(i, 0); let n = 0; while (n < maxSteps && ti.state === 'play' && ti.li === i) { ti.step(1); n++; } globalThis.__tiBot = null; return ti.state; };
// custom levels hand out aura on the clear screen, 0.9s after the win animation starts
const finish = () => { let n = 0; while (n < 200 && ti.state === 'win') { ti.step(1); n++; } return ti.state; };

assert.strictEqual(aura(), 20, `first launch balance is exactly 20 (got ${aura()})`);
assert.strictEqual(play(0, bot1), 'win', 'bot clears W1-1');
assert.strictEqual(aura(), 23, 'first clear of a sublevel pays +3');
assert.strictEqual(play(0, bot1), 'win');
assert.strictEqual(aura(), 23, 'replaying it pays nothing');
const d0 = ti.deaths;
play(0, (v, i) => { i.r = true; }); // walks into the pit
assert.strictEqual(ti.deaths, d0 + 1, 'walking into the pit dies');
assert.strictEqual(aura(), 22, 'a death costs 1');

// editor tests are free
const C = globalThis.CUSTOM, rows = C.blank().map(r => r.split('')); rows[12][2] = 'P'; rows[12][6] = '^'; rows[12][29] = 'O';
const lvl = C.compile({ title: 't', say: '', rows: rows.map(r => r.join('')) }); lvl.rows = rows.map(r => r.join(''));
globalThis.__tiBot = (v, i) => { i.r = true; }; ti.load(lvl, 'editor'); for (let n = 0; n < 600 && ti.state === 'play'; n++) ti.step(1); globalThis.__tiBot = null;
assert.strictEqual(aura(), 22, 'dying while testing your own level is free');

// friend levels: +5 once per level, 3 per day
const friend = (seed) => { const r = C.blank().map(x => x.split('')); r[12][2] = 'P'; r[12][20 + seed] = 'O'; const L = C.compile({ title: 'f' + seed, say: '', rows: r.map(x => x.join('')) }); L.rows = r.map(x => x.join('')); return L; };
for (let s = 0; s < 4; s++) { globalThis.__tiBot = (v, i) => { i.r = true; }; ti.load(friend(s), 'title'); for (let n = 0; n < 900 && ti.state === 'play'; n++) ti.step(1); globalThis.__tiBot = null; assert.strictEqual(finish(), 'worldclear', 'friend level ' + s + ' cleared'); }
assert.strictEqual(aura(), 22 + 15, 'three friend levels pay +5 each, the fourth pays nothing');
globalThis.__tiBot = (v, i) => { i.r = true; }; ti.load(friend(0), 'title'); for (let n = 0; n < 900 && ti.state === 'play'; n++) ti.step(1); globalThis.__tiBot = null; finish();
assert.strictEqual(aura(), 37, 'the same friend level never pays twice');

// world clear: +20 the first time, +5 after; sublevels along the way pay nothing
ti.worldClear(9); assert.strictEqual(aura(), 77, 'first world clear pays +40');
ti.worldClear(9); assert.strictEqual(aura(), 87, 'a world re-clear pays +10');

// debt floor: a fresh install seeded at -49 bottoms out at -50 and stays there
{
  const g = require('./load.js')({ storage: new Map([['ti_aura', '-49']]) });
  const pit = (v, i) => { i.r = true; };
  globalThis.__tiBot = pit; g.ti.start(0, 0); for (let n = 0; n < 2400 && g.ti.state === 'play'; n++) g.ti.step(1);
  assert.strictEqual(+g.storage.get('ti_aura'), -50, 'a death at -49 lands on the -50 floor');
  g.ti.start(0, 0); for (let n = 0; n < 2400 && g.ti.state === 'play'; n++) g.ti.step(1); globalThis.__tiBot = null;
  assert.strictEqual(+g.storage.get('ti_aura'), -50, 'the floor holds: -50 never goes lower');
}
// skin audit: six tiers, prices climb 0 → 500, every skin has a tier, a 3-line blurb and exactly one named effect
{
  const SK = ti.skins, ids = Object.keys(SK);
  assert.deepStrictEqual(ids.map(k => SK[k].price), [0, 20, 50, 100, 200, 300, 500, 750, 1000, 2000], 'skin prices');
  for (const k of ids) { const s = SK[k]; assert.ok(s.tier && s.tierCol && s.effect && s.blurb.split('|').length === 3, `skin ${k} card data`); assert.ok(s.blurb.split('|').every(l => l.length <= 44), `skin ${k} blurb lines fit the card`); }
  assert.strictEqual(new Set(ids.map(k => SK[k].fx)).size, ids.length, 'every skin has its own single effect');
  for (const k of ['delulu', 'grass', 'rizz', 'ghost', 'goat', 'menace']) { const l = SK[k].perk.split('|'); assert.ok(l.length === 2 && l[0].length <= 80, `${k} perk: one short sentence (shown on the level card) + one detail`); }
  for (const k of ['classic', 'npc', 'ohio', 'sigma']) assert.ok(!SK[k].perk && !SK[k].perks, `${k} has no perk`);
  const ranks = ['delulu', 'grass', 'rizz', 'ghost', 'goat', 'menace'].map(k => SK[k].rank); assert.deepStrictEqual(ranks, [1, 2, 3, 3, 4, 5], 'perks are ranked by price: each pricier skin helps more');
  assert.deepStrictEqual(['delulu', 'grass', 'rizz', 'ghost', 'goat', 'menace'].map(k => Object.keys(SK[k].perks).join()), ['star', 'grass', 'charm', 'ghost', 'lives', 'fear,terror'], 'five different perks; Menace, the priciest, stacks two');
}
// all-worlds bonus fires once; chaos pays +10 on top; promo codes are one-time
{
  const g = require('./load.js')({ storage: new Map([['ti_aura', '0'], ['ti_unlocked', '5']]) }), T = g.ti;
  for (let w = 0; w < 5; w++) T.worldClear(T.startOf(w));
  assert.strictEqual(+g.storage.get('ti_aura'), 40 * 5 + 100, 'five first clears + the all-worlds bonus once');
  T.worldClear(T.startOf(0)); assert.strictEqual(+g.storage.get('ti_aura'), 300 + 10, 'a re-clear pays +10 and the bonus does not repeat');
  T.chaos = true; T.worldClear(T.startOf(1)); assert.strictEqual(+g.storage.get('ti_aura'), 310 + 20, 'chaos re-clear pays +20'); assert.ok(!T.chaos, 'chaos ends with the clear');
  T.redeem('rizz12345'); const a1 = +g.storage.get('ti_aura'); T.redeem('rizz12345'); assert.strictEqual(+g.storage.get('ti_aura'), a1, 'a promo code pays once');
  assert.strictEqual(a1, 330 + 500, 'the test code pays 500');
  T.redeem(' RIZZ12345 '); assert.strictEqual(+g.storage.get('ti_aura'), a1, 'case and spaces do not make a code reusable');
  T.redeem('rizzler12345'); assert.strictEqual(+g.storage.get('ti_aura'), a1 + 2000, 'rizzler12345 pays 2000');
  T.redeem('rizzler12345'); assert.strictEqual(+g.storage.get('ti_aura'), a1 + 2000, 'once');
}
{
  const g = require('./load.js')({ storage: new Map([['ti_unlocked', '1']]) });
  g.ti.redeem('worldall12345'); assert.strictEqual(+g.storage.get('ti_unlocked'), 5, 'worldall12345 unlocks every world');
}
// CHAOS ∞: rooms from unlocked worlds, a death restarts the room (free), new depth pays +2 once, the tempo ramps
{
  const g = require('./load.js')({ storage: new Map([['ti_aura', '50'], ['ti_unlocked', '5']]) }), T = g.ti;
  T.endless(); const r0 = T.li, a0 = +g.storage.get('ti_aura');
  assert.ok(T.endlessRun.depth === 0 && T.worldOf(r0) === 0, 'room 1 comes from World 1');
  T.step(10); T.place(100, 3000); let n = 0; while (n++ < 30 && T.state === 'play') T.step(1); // dropped out of the room: a sure death
  assert.strictEqual(T.state, 'dead', 'died'); n = 0; while (n++ < 200 && T.state === 'dead') T.step(1);
  assert.ok(T.state === 'play' && T.li === r0 && +g.storage.get('ti_aura') === a0, 'a death in room 1 restarts room 1 (the first checkpoint), no aura lost');
  for (let k = 0; k < 7; k++) T.endlessNext(); const room6 = (() => { const d = T.endlessRun.depth; return d; })();
  T.step(10); T.place(100, 3000); n = 0; while (n++ < 30 && T.state === 'play') T.step(1); n = 0; while (n++ < 200 && T.state === 'dead') T.step(1);
  assert.ok(room6 === 7 && T.endlessRun.depth === 5, `a death in room 8 sends you back to the checkpoint at room 6 (depth ${T.endlessRun.depth})`);
  T.endless();
  for (let k = 0; k < 12; k++) T.endlessNext();
  assert.ok(T.endlessRun.depth === 12 && T.endlessRun.best === 12 && +g.storage.get('ti_aura') === a0 + 24, 'each new depth pays +2');
  { T.endless(); const dk = []; for (let k = 0; k < 15; k++) { T.endlessNext(); dk.push(T.dark > 0 ? T.endlessRun.depth : -1); } T.endless(); for (let k = 0; k < 12; k++) T.endlessNext(); // blackout rooms: 10, 15 (depth 9, 14)
    assert.deepStrictEqual(dk.filter(d => d >= 0), [9, 14], `rooms 10 and 15 are blackouts, nothing else (${dk})`); }
  assert.ok(T.tempo > 1.1, `deeper rooms run faster (×${T.tempo.toFixed(2)})`);
  const ws = []; for (let k = 0; k < 8; k++) { T.endlessNext(); ws.push(T.worldOf(T.li)); } // later worlds join the mix (earlier ones still show up)
  assert.ok(ws.some(w => w >= 2), `rooms 13-20 include later worlds (${ws.map(w => 'W' + (w + 1)).join(' ')})`);
  const paid = +g.storage.get('ti_aura'); T.endless(); for (let k = 0; k < 5; k++) T.endlessNext(); assert.strictEqual(+g.storage.get('ti_aura'), paid, 'a second run pays nothing until it passes the best');
}
// store build (npm run release): the test codes do nothing
{
  globalThis.__TI_RELEASE = true;
  const g = require('./load.js')({ storage: new Map([['ti_aura', '10'], ['ti_unlocked', '1']]) });
  g.ti.redeem('rizzler12345'); g.ti.redeem('worldall12345');
  assert.ok(+g.storage.get('ti_aura') === 10 && +(g.storage.get('ti_unlocked') || 1) === 1, 'release build: test codes are inert');
  globalThis.__TI_RELEASE = false;
}
// replay consistency: a second run through World 1 pays only the +10 re-clear; sublevels, achievements and the all-worlds bonus never pay twice
{
  const g = require('./load.js')({ storage: new Map([['ti_aura', '0'], ['ti_unlocked', '5']]) }), T = g.ti;
  const runWorld = () => { for (let i = 0; i < T.sizeOf(0); i++) { globalThis.__tiBot = globalThis.BOTS[1][i]; T.start(T.startOf(0) + i, 0); let n = 0; const cap = globalThis.WORLDS[0].levels[i].tower ? 120 * 900 : 4000; while (n++ < cap && T.state === 'play') T.step(1); assert.strictEqual(T.state, 'win', `W1-${i + 1} cleared on replay`); } globalThis.__tiBot = null; T.worldClear(T.startOf(0)); };
  runWorld(); const first = +g.storage.get('ti_aura');
  assert.strictEqual(first, 3 * T.sizeOf(0) + 40, 'first run: +3 per sublevel and +40 for the world');
  runWorld(); assert.strictEqual(+g.storage.get('ti_aura'), first + 10, 'second run: only the +10 re-clear');
  runWorld(); assert.strictEqual(+g.storage.get('ti_aura'), first + 20, 'third run: again only +10');
}
console.log('ok: economy rules + skin audit');
