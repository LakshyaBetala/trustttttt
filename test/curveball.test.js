// World 5 is pinned to v2.3 (the owner's call: hard and unfair is the point, even when a curveball makes an attempt
// impossible). 1. The level file is the v2.3 file. 2. Curveballs follow the v2.3 rules: every attempt at a World 5 level
// schedules one, 1-4 s in, with no warning and no back-off however often you die; other worlds roll about 35%.
// Run: node test/curveball.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const w5src = fs.readFileSync(path.join(__dirname, '..', 'www', 'levels', 'w5.js'), 'utf8').replace(/\r/g, '');
assert.strictEqual(crypto.createHash('sha256').update(w5src).digest('hex'), '0cb1a190788467f8882fb63e4acca88f5a7f9feb03c8c60ba56ece0fd367cc79', 'www/levels/w5.js is no longer the v2.3 file (props, placement, boss): World 5 is pinned to v2.3');

const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]) });
const sec = n => { for (let i = 0; i < Math.round(n * 120); i++) ti.step(1); };
const w5 = ti.startOf(4), n5 = ti.sizeOf(4), die = () => { ti.place(ti.hero.x, 3000); sec(0.1); };
globalThis.__tiBot = null; // a human run: bots never get curveballs

let always = 0;
for (let i = w5; i < w5 + n5; i++) {
  let every = true;
  for (let k = 0; k < 6 && every; k++) { ti.start(i, -1); if (!(ti.spiceAt > 0)) every = false; else die(); } // six attempts, a death between each: still one every time
  if (every) always++;
}
assert(always >= n5 - 3, `only ${always} of ${n5} World 5 levels schedule a curveball on every attempt (v2.3: all but the story levels)`);

// it lands by itself between 1 and 4 s in, no countdown
let lvl = -1; for (let i = w5; i < w5 + n5 && lvl < 0; i++) { ti.start(i, -1); if (ti.spiceAt > 0) lvl = i; }
ti.start(lvl, -1); sec(0.9); assert(ti.spiceAt > 0 || ti.state !== 'play', 'never before 1 s');
ti.start(lvl, -1); sec(4.2); assert(ti.spiceAt === 0 || ti.state !== 'play', 'always fired by 4 s');

// World 1: a roll, not a rule
let on = 0, off = 0; for (let k = 0; k < 60; k++) { ti.start(2, -1); if (ti.spiceAt > 0) on++; else off++; }
assert(on > 5 && off > 20, `World 1 should roll about 35% (got ${on}/60)`);
console.log(`ok: World 5 is the v2.3 file, with a curveball on every attempt on ${always}/${n5} levels (no warning, no back-off)`);
