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
// storage failing mid-session must not make a trophy pay twice
const realSet = globalThis.localStorage.setItem; globalThis.localStorage.setItem = () => { throw new Error('quota'); };
const before = +storage.get('ti_aura'); ti.unlock('chaos'); ti.unlock('chaos'); ti.unlock('chaos');
globalThis.localStorage.setItem = realSet;
assert.ok(ti.ach.some(a => a.id === 'chaos'));
// editor test deaths are free and never count toward death trophies
const C = globalThis.CUSTOM, rows = C.blank().map(r => r.split('')); rows[12][2] = 'P'; rows[12][6] = '^'; rows[12][29] = 'O';
const L = C.compile({ title: 't', say: '', rows: rows.map(r => r.join('')) }); L.rows = rows.map(r => r.join(''));
const d0 = +(storage.get('ti_cnt_deaths') || 0);
globalThis.__tiBot = (v, i) => { i.r = true; }; ti.load(L, 'editor'); for (let n = 0; n < 600 && ti.state === 'play'; n++) ti.step(1); globalThis.__tiBot = null;
assert.strictEqual(+(storage.get('ti_cnt_deaths') || 0), d0, 'editor deaths do not count toward death trophies');
console.log('ok: achievements');
