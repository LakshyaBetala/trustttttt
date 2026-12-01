// v2.46: challenge links (?l=<level>&d=<their attempts>) and the World 3 fake crash's level. CLIP IT itself needs a browser
// (MediaRecorder); scratchpad check scripts cover it. Run: node test/clip.test.js
'use strict';
const assert = require('assert');
const g = require('./load.js')({ storage: new Map() }), ti = g.ti;
const run = n => { for (let k = 0; k < n; k++) ti.step(1); };
// the crash level is a normal World 3 level, not the tower
const ca = ti.crashAt; ti.start(ca, -1); run(30);
assert(ca >= ti.startOf(2) && ca < ti.startOf(3), 'the fake crash is not in World 3');
// a challenge link opens that level as a one-off: deaths are free and stay on the level
const lv = ti.startOf(1) + 2; ti.openCode(`@${lv}:23`); run(120 * 2);
assert.deepStrictEqual([ti.state, ti.li, ti.challenge && ti.challenge.d], ['play', lv, 23], 'the challenge level did not open');
const a0 = ti.aura; ti.kill('spike'); run(120 * 3);
assert.deepStrictEqual([ti.state, ti.li, ti.aura], ['play', lv, a0], 'a challenge death left the level or cost aura');
ti.winNow(); run(10); // no video in node: beating it goes back to the title with the score
assert(ti.state === 'title' && !ti.challenge, `beating the challenge: expected the title, got ${ti.state}`);
ti.openCode('@99999:3'); assert(!ti.challenge, 'a broken challenge link opened something');
console.log('clip: challenge links and the crash level ok');
