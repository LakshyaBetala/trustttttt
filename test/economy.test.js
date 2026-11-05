// Aura rules, enforced: start at 10, first launch pays no login, death −1 (never below −50), first clear +2,
// first deathless clear +1 (never again), editor tests are free, friend levels +5 capped at 3/day.
// Run: node test/economy.test.js
'use strict';
const assert = require('assert');
const { storage, ti } = require('./load.js')();
const aura = () => +storage.get('ti_aura');
const bot1 = globalThis.BOTS[1][0];
const play = (i, bot, maxSteps = 120 * 20) => { globalThis.__tiBot = bot; ti.start(i, 0); let n = 0; while (n < maxSteps && ti.state === 'play' && ti.li === i) { ti.step(1); n++; } globalThis.__tiBot = null; return ti.state; };
// custom levels hand out aura on the clear screen, 0.9s after the win animation starts
const finish = () => { let n = 0; while (n < 200 && ti.state === 'win') { ti.step(1); n++; } return ti.state; };

assert.strictEqual(aura(), 10, `first launch balance is exactly 10 (got ${aura()})`);
assert.strictEqual(play(0, bot1), 'win', 'bot clears W1-1');
assert.strictEqual(aura(), 13, 'first clear +2 and first deathless clear +1');
assert.strictEqual(play(0, bot1), 'win');
assert.strictEqual(aura(), 13, 'replaying a cleared sublevel deathless pays nothing');
const d0 = ti.deaths;
play(0, (v, i) => { i.r = true; }); // walks into the pit
assert.strictEqual(ti.deaths, d0 + 1, 'walking into the pit dies');
assert.strictEqual(aura(), 12, 'a death costs 1');

// editor tests are free
const C = globalThis.CUSTOM, rows = C.blank().map(r => r.split('')); rows[12][2] = 'P'; rows[12][6] = '^'; rows[12][29] = 'O';
const lvl = C.compile({ title: 't', say: '', rows: rows.map(r => r.join('')) }); lvl.rows = rows.map(r => r.join(''));
globalThis.__tiBot = (v, i) => { i.r = true; }; ti.load(lvl, 'editor'); for (let n = 0; n < 600 && ti.state === 'play'; n++) ti.step(1); globalThis.__tiBot = null;
assert.strictEqual(aura(), 12, 'dying while testing your own level is free');

// friend levels: +5 once per level, 3 per day
const friend = (seed) => { const r = C.blank().map(x => x.split('')); r[12][2] = 'P'; r[12][20 + seed] = 'O'; const L = C.compile({ title: 'f' + seed, say: '', rows: r.map(x => x.join('')) }); L.rows = r.map(x => x.join('')); return L; };
for (let s = 0; s < 4; s++) { globalThis.__tiBot = (v, i) => { i.r = true; }; ti.load(friend(s), 'title'); for (let n = 0; n < 900 && ti.state === 'play'; n++) ti.step(1); globalThis.__tiBot = null; assert.strictEqual(finish(), 'worldclear', 'friend level ' + s + ' cleared'); }
assert.strictEqual(aura(), 12 + 15, 'three friend levels pay +5 each, the fourth pays nothing');
globalThis.__tiBot = (v, i) => { i.r = true; }; ti.load(friend(0), 'title'); for (let n = 0; n < 900 && ti.state === 'play'; n++) ti.step(1); globalThis.__tiBot = null; finish();
assert.strictEqual(aura(), 27, 'the same friend level never pays twice');

// debt floor
storage.set('ti_aura', '-50'); play(0, (v, i) => { i.r = true; });
assert.ok(+storage.get('ti_aura') >= -50, 'debt never goes below -50');
console.log('ok: economy rules');
