// Structural checks for every level map. Run: node test/levels.test.js
const assert = require('assert');
const LEVELS = require('../www/levels.js');

assert.ok(LEVELS.length >= 10, 'expected at least 10 levels');
LEVELS.forEach((L, i) => {
  const n = `level ${i + 1}`;
  assert.strictEqual(L.map.length, 18, `${n}: needs 18 rows`);
  L.map.forEach((r, y) => assert.strictEqual(r.length, 32, `${n}: row ${y} must be 32 wide`));
  const find = c => L.map.flatMap((r, y) => [...r].map((ch, x) => (ch === c ? [x, y] : null))).filter(Boolean);
  const P = find('P'), O = find('O');
  assert.strictEqual(P.length, 1, `${n}: needs exactly one P`);
  assert.ok(O.length >= 1, `${n}: needs a portal`);
  const [px, py] = P[0];
  assert.strictEqual(L.map[py + 1][px], '#', `${n}: P must stand on solid ground`);
  (L.fake || []).forEach(f => assert.ok(f < O.length, `${n}: fake portal index ${f} out of range`));
  assert.ok((L.fake || []).length < O.length, `${n}: needs at least one real portal`);
  assert.ok(typeof L.say === 'string' && L.say.length > 0, `${n}: needs a narrator line`);
});
console.log(`ok: ${LEVELS.length} levels`);
