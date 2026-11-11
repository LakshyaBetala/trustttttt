// Curveball fairness (World 5 / Daily): a game-changer never fires while you are airborne or near something lethal,
// always comes after a ~1 s chat-vote countdown, and once one has killed you on a level (or after 4 deaths there this
// session) that level only gets jokes, even though a W5 death reloads the level.
// Run: node test/curveball.test.js
'use strict';
const assert = require('assert');
const { ti } = require('./load.js')({ storage: new Map([['ti_seed', '1']]) });
const sec = n => { for (let i = 0; i < Math.round(n * 120); i++) ti.step(1); };
const w5 = ti.startOf(4), n5 = ti.sizeOf(4);

// a W5 level whose spawn is calm once the hero has landed
let lvl = -1;
for (let i = w5; i < w5 + n5 - 1 && lvl < 0; i++) { ti.start(i, 0); sec(0.4); if (ti.state === 'play' && ti.cb.safe()) lvl = i; }
assert(lvl >= 0, 'no World 5 level with a calm spawn to test on');

// 1. airborne: never fires, it waits for a calm beat
ti.start(lvl, 0); sec(0.4);
ti.place(ti.hero.x, ti.hero.y - 120); ti.step(1);
assert.strictEqual(ti.cb.safe(), false, 'airborne must not count as calm');
ti.cb.force(0);
assert(ti.cb.pending > 0, 'an unsafe moment reschedules the curveball');
assert.strictEqual(ti.lagT, 0, 'nothing fired mid-air');

// 2. calm: the countdown comes first, the lag lands about a second later
ti.start(lvl, 0); sec(0.4);
assert(ti.cb.safe(), 'spawn should be calm');
ti.cb.force(0);
sec(0.5); assert.strictEqual(ti.lagT, 0, 'no effect during the warning');
sec(0.7); assert(ti.lagT > 0 || ti.cb.at > 0, 'the curveball lands after the warning');

// 2b. the level moves first (its own gravity flip during the warning second): the curveball stands down
ti.start(lvl, 0); sec(0.4); { const at0 = ti.cb.at; ti.cb.force(2); sec(0.5); ti.cb.gravity(-1); sec(0.8); assert.strictEqual(ti.cb.at, at0, 'a curveball never lands on top of a level flip'); }
// 2c. a level flip during an UPSIDE DOWN curveball is permanent: the curveball's 2.2 s flip-back must not undo it
ti.start(lvl, 0); sec(0.4); ti.cb.force(2); sec(1.2);
if (ti.grav < 0) { ti.cb.gravity(-1); sec(2.6); if (ti.state === 'play') assert.strictEqual(ti.grav, -1, "the level's gravity outlives the curveball's timer"); }

// 3. die right after it: that level goes jokes-only, and stays so after the death reloads it
ti.place(ti.hero.x, 3000); sec(0.1);
assert(ti.deaths > 0 && ti.cb.hurt, 'a death within 4 s of a curveball marks the level');
ti.start(lvl, 0); sec(0.4);
assert(ti.cb.hurt, 'the mark survives a reload of the level');
const at0 = ti.cb.at; ti.cb.force(0); sec(1.3);
assert.strictEqual(ti.cb.at, at0, 'a marked level only gets jokes');
assert.strictEqual(ti.lagT, 0, 'no lag on a marked level');

// 4. every other attempt in World 5: a fresh level rolls one on attempt 1 (0 deaths) but not attempt 2
const other = lvl + 1 < w5 + n5 - 1 ? lvl + 1 : lvl - 1;
globalThis.__tiBot = null; ti.start(other, -1);
assert(ti.cb.pending > 0, 'attempt 1 in World 5 rolls a curveball');
ti.place(ti.hero.x, 3000); sec(0.1); ti.start(other, -1);
// attempt 2: only the 35% everyday joke roll can schedule one, so try a few loads and require at least one skip
let skipped = false; for (let k = 0; k < 12 && !skipped; k++) { ti.start(other, -1); if (!ti.cb.pending) skipped = true; }
assert(skipped, 'attempt 2 does not always roll a World 5 curveball');

// 5. four deaths on a level this session: jokes only
for (let k = 0; k < 4; k++) { ti.start(other, -1); ti.place(ti.hero.x, 3000); sec(0.1); }
ti.start(other, -1); sec(0.4); const at1 = ti.cb.at; ti.cb.force(0); sec(1.3);
assert.strictEqual(ti.cb.at, at1, 'after 4 deaths the level only gets jokes');
console.log('ok: curveballs wait for calm, warn first, back off after a hit or 4 deaths (survives reloads)');
