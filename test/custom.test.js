// Custom-level pipeline: validate → compile → share code round-trip → the compiled level is playable in the real engine.
// Run: node test/custom.test.js
'use strict';
const assert = require('assert');
const C = require('../www/custom.js');

const rows = C.blank().map(r => r.split(''));
const put = (x, y, c) => { rows[y][x] = c; };
put(2, 12, 'P'); put(8, 12, '!'); put(12, 12, 'Z'); put(14, 13, 'T'); put(18, 12, 'B'); put(18, 8, '#'); put(22, 12, 'o'); put(28, 12, 'O'); put(25, 12, 'W');
const custom = { v: 1, title: 'unit', say: 'hi', rows: rows.map(r => r.join('')) };
assert.ok(C.validate(custom.rows).ok, 'valid level');
assert.ok(!C.validate(C.blank()).ok, 'blank level is invalid (no start/portal)');
assert.ok(C.PROPS.length >= 20, `at least 20 props (have ${C.PROPS.length})`);

const code = C.encode(custom);
assert.ok(code.startsWith('TI1.') && code.length < 600, 'share code is short');
const back = C.decode(code);
assert.deepStrictEqual(back.rows, custom.rows, 'round trip');
assert.strictEqual(C.decode('garbage'), null);
assert.strictEqual(C.hashRows(custom.rows), C.hashRows(back.rows));

const L = C.compile(custom);
assert.strictEqual(L.map.length, 18);
assert.ok(L.map[12].includes('O') && !L.map[12].includes('o') && !L.map[12].includes('!'), 'things and zones are stripped from the tile map');
assert.deepStrictEqual(L.fake, [0], 'the fake portal is portal index 0');
assert.strictEqual(L.hazards.length, 2, 'ball + saw');
assert.strictEqual(L.map[13][14], '#', 'trapdoor is solid floor');

console.log('ok: custom pipeline');
