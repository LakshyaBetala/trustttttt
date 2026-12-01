// Everything www/climb.js adds to the worlds.
// Towers (one per world, props placed afresh on every attempt): the tower bot must reach the top of each one on three more prop
// layouts than the level runs use, without a death (a death would restart the world). A great fall and a fake door never kill.
// Prop levels: the level runs prove each one can be beaten; here, each one must also kill the player who just runs right
// (the lie has to work), and a rolling ball must press a button.
// Run: node test/climb.test.js
'use strict';
const assert = require('assert');
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]) });
const CL = globalThis.CLIMB, T = 40, W = globalThis.WORLDS;
assert.deepStrictEqual(W.map(w => w.levels.length), [15, 16, 17, 18, 20], 'world sizes');
assert(CL && CL.world.length === 5 && W.every(w => w.levels.filter(l => l.tower).length === 1), 'one tower in every world');
{ const w5 = W[4].levels.map(l => l.title); assert(w5[17] === 'Signal lost' && W[4].levels[17].absent && W[4].levels[18].tower && W[4].levels[18].absent && W[4].levels[19].outro === 'end', 'World 5: the narrator cuts off on 18, the tower on 19 is silent, he is back as the boss on 20'); }
const at = l => { let g = 0; for (const w of W) for (const x of w.levels) { if (x === l) return g; g++; } };
const run = (i, bot, secs) => { globalThis.__tiBot = bot; ti.start(i); const d0 = ti.deaths; let n = 0; while (n++ < 120 * secs && ti.state === 'play' && ti.li === i) ti.step(1); globalThis.__tiBot = null; return { won: ti.state !== 'play' && ti.state !== 'dead', deaths: ti.deaths - d0, secs: Math.round(n / 120) }; };
const out = [];
CL.world.forEach((t, w) => { for (const seed of [11, 12, 13]) {
  globalThis.__tiSeed = seed; const r = run(at(t.level), globalThis.towerBot(t), 1500); globalThis.__tiSeed = 0;
  assert(r.won && r.deaths === 0, `World ${w + 1} tower, layout ${seed}: the bot did not reach the top (${r.secs} s, ${r.deaths} deaths)`);
  out.push(`W${w + 1}#${seed} ${r.secs}s`);
} });
const still = (v, input) => { input.l = input.r = input.j = false; };
// the great fall: step off into the centre shaft from high up and land alive on the floor
{ const t = CL.world[3]; globalThis.__tiBot = still; ti.start(at(t.level)); const d = ti.deaths; ti.place(15.5 * T - 13, (t.FLOOR - 150) * T);
  for (let k = 0; k < 120 * 12; k++) ti.step(1);
  assert.strictEqual(ti.deaths, d, 'a great fall never kills'); assert(ti.hero.y > (t.FLOOR - 2) * T, 'the centre shaft drops you all the way to the floor'); }
// the wrong door at the top: no death, back on the floor
{ const t = CL.world[1]; assert(t.fakeAt, 'the World 2 tower ends in two doors'); globalThis.__tiBot = still; ti.start(at(t.level)); const d = ti.deaths; ti.place(t.fakeAt.tx * T + 7, (t.fakeAt.ty + 1) * T - 27);
  for (let k = 0; k < 120 * 3; k++) ti.step(1);
  assert.strictEqual(ti.deaths, d, 'a fake door in a tower never kills'); assert.strictEqual(ti.state, 'play', 'and the climb goes on'); assert(ti.hero.y > (t.FLOOR - 2) * T, 'it puts you back on the floor'); }
globalThis.__tiBot = null;
// the prop levels: whoever believes him and just runs right must die
const props = W.flatMap(w => w.levels.filter(l => l.i0 === undefined && !l.tower));
assert.strictEqual(props.length, 8, 'eight prop levels');
for (const l of props) { const r = run(at(l), (v, input) => { input.r = true; input.l = input.j = false; }, 14); assert(r.deaths === 1 && !r.won, `"${l.title}" must kill the player who just runs right`); }
// and nothing in them depends on when you start: the bot still wins after standing at the spawn for 0.75, 2.8 and 5.8 s
for (const l of props) for (const wait of [90, 333, 700]) { const i = at(l), real = globalThis.BOTS[W[ti.worldOf(i)].num || ti.worldOf(i) + 1][ti.subOf(i)]; let n = 0; const r = run(i, (v, input, s) => { if (n++ > wait) real(v, input, s); else input.l = input.r = input.j = input.jPressed = false; }, 40); assert(r.won && !r.deaths, `"${l.title}" must be beatable after waiting ${wait} steps at the start`); }
// a rolling ball presses the button the player jumped over
{ let pressed = ''; globalThis.__tiBot = still;
  ti.load({ title: 't', say: '', map: globalThis.build(m => { m.put(2, 12, 'P'); m.put(29, 12, 'O'); }), hazards: [{ type: 'roll', lethal: false, x0: 20, x1: 8, y: 13, speed: 6 }, { type: 'button', x: 12, y: 13, id: 'x' }], onButton(s, id) { pressed = id; } }, 'title');
  for (let k = 0; k < 120 * 3; k++) ti.step(1); globalThis.__tiBot = null;
  assert.strictEqual(pressed, 'x', 'a ball rolling over a button presses it'); }
// the outreach level (scripts/creator-level.js): any name gives a valid code, the route clears it, and trusting the first door kills
{ const C = globalThis.CUSTOM, cu = require('../scripts/creator-level.js')('Some Creator With A Long Name'), back = C.decode(C.encode(cu)); assert(back && back.title.length <= 24 && C.validate(back.rows).ok, 'creator level: code round trip');
  const L = C.compile(cu), play = bot => { globalThis.__tiBot = bot; const d = ti.deaths; ti.load(L, 'title'); let n = 0; while (n++ < 120 * 30 && ti.state === 'play') ti.step(1); globalThis.__tiBot = null; return { won: ti.state !== 'play' && ti.deaths === d, died: ti.deaths > d }; };
  const route = (v, i, s) => { i.j = true; if (!s.back && v.cx > 1125) s.back = 1; const at = (a, b) => v.onGround && v.cx >= a && v.cx <= b;
    if (!s.back) { i.r = true; i.l = false; if (at(240, 262) || at(590, 612)) i.jPressed = true; } else if (v.cx < 262 && v.onGround) { i.r = v.cx < 176; i.l = v.cx > 184; } else { i.l = true; i.r = false; if (at(966, 988) || at(732, 756) || at(338, 362)) i.jPressed = true; } };
  assert(play(route).won, 'creator level: the route clears it'); assert(play((v, i) => { i.r = true; i.l = i.j = false; }).died, 'creator level: the first door kills whoever trusts it'); }
console.log('ok: towers climbable on 3 extra layouts each (' + out.join(', ') + '); falls and fake doors never kill; all 8 prop levels kill a naive runner and are beatable from a late start; balls press buttons');
