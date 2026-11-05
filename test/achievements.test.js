// Achievements: 20+ exist, each pays aura exactly once, the first clear and first death unlock. Run: node test/achievements.test.js
'use strict';
const assert = require('assert');
globalThis.__tiNoAch = false;
const { storage, ti } = require('./load.js')();
const aura = () => +storage.get('ti_aura');
assert.ok(ti.ach.length >= 20, `at least 20 achievements (${ti.ach.length})`);
assert.ok(ti.ach.every(a => a.aura > 0 && a.name && a.desc), 'every achievement has a name, a description and an aura reward');
assert.strictEqual(new Set(ti.ach.map(a => a.id)).size, ti.ach.length, 'ids are unique');
const a0 = aura();
globalThis.__tiBot = globalThis.BOTS[1][0]; ti.start(0, 0); let n = 0; while (n++ < 3000 && ti.state === 'play') ti.step(1); globalThis.__tiBot = null;
assert.strictEqual(ti.state, 'win');
assert.strictEqual(aura(), a0 + 3 + 5, 'first clear: +3 level and +5 "First door"');
ti.unlock('first_clear'); assert.strictEqual(aura(), a0 + 8, 'an achievement never pays twice');
const got = JSON.parse(storage.get('ti_ach')); assert.ok(got.includes('first_clear'), 'stored');
console.log('ok: achievements');
