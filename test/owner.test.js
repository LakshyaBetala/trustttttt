// The owner's session codes: invincible, restart on the same level, every world open. Off at MAIN MENU, never saved.
// Run: node test/owner.test.js
'use strict';
const assert = require('assert');
const g = require('./load.js')({ storage: new Map() }), ti = g.ti, c = ti.cheat, at = ti.startOf(0) + 2;
const run = n => { for (let k = 0; k < n; k++) ti.step(1); };
ti.redeem('not-a-code'); assert(!c.god && !c.level && !c.worlds, 'a wrong code turns something on');
ti.start(at, -1); run(60);
c.god = true; const d0 = ti.deaths; ti.kill('spike'); ti.kill('pit'); run(30);
assert(ti.state === 'play' && ti.deaths === d0, 'invincible, and still died');
c.god = false; c.level = true; ti.kill('spike'); assert.strictEqual(ti.state, 'dead'); run(120 * 7);
assert(ti.state === 'play' && ti.li === at, `same-level restart: back in play on level ${at}, got ${ti.state} on ${ti.li}`);
ti.toTitle(); assert(!c.god && !c.level && !c.worlds && ti.state === 'title', 'MAIN MENU leaves a code on');
assert.notStrictEqual(+g.storage.get('ti_unlocked'), 5, 'the open worlds were saved');
c.keep = true; c.god = true; c.pick = true; ti.toTitle(); assert(c.god && c.pick, 'test mode switched off at MAIN MENU'); c.keep = false; ti.toTitle(); assert(!c.god, 'without test mode, MAIN MENU still switches codes off');
console.log('owner codes: ok');
