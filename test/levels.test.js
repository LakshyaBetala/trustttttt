// Structural checks for every sublevel map in every world. Run: node test/levels.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const { WORLDS } = require('../www/levels/core.js');
const dir = path.join(__dirname, '..', 'www', 'levels');
for (const f of fs.readdirSync(dir).filter(n => /^w\d+\.js$/.test(n)).sort()) require(path.join(dir, f));

assert.ok(WORLDS.length >= 1, 'expected at least one world');
const checkMap = (map, n) => {
  assert.strictEqual(map.length, 18, `${n}: needs 18 rows`);
  map.forEach((r, y) => assert.strictEqual(r.length, 32, `${n}: row ${y} must be 32 wide`));
  const find = c => map.flatMap((r, y) => [...r].map((ch, x) => (ch === c ? [x, y] : null))).filter(Boolean);
  const P = find('P'), O = find('O');
  assert.strictEqual(P.length, 1, `${n}: needs exactly one P`);
  assert.ok(O.length >= 1, `${n}: needs a portal`);
  const [px, py] = P[0];
  assert.ok('#HCF'.includes(map[py + 1][px]), `${n}: P must stand on solid ground`);
  return O.length;
};
let total = 0;
WORLDS.forEach((w, wi) => {
  assert.ok(w.levels.length >= 10 && w.levels.length <= 14, `world ${wi + 1} (${w.name}) must have 10–14 sublevels (has ${w.levels.length})`);
  w.levels.forEach((L, i) => {
    const n = `W${wi + 1}-${i + 1}`;
    const nO = checkMap(L.map, n);
    assert.ok(typeof L.say === 'string' && L.say.length > 0, `${n}: needs a narrator line`);
    const variants = L.variants || [];
    [L, ...variants].forEach((V, vi) => {
      const m = V.map ? checkMap(V.map, `${n} v${vi}`) : nO;
      (V.fake || []).forEach(f => assert.ok(f < m, `${n} v${vi}: fake portal index out of range`));
      (V.troll || []).forEach(f => assert.ok(f < m, `${n} v${vi}: troll portal index out of range`));
      assert.ok((V.fake || []).length + (V.troll || []).length < m || (V.onTroll || L.onTroll), `${n} v${vi}: needs a real portal or an onTroll that adds one`);
      for (const h of V.hazards || []) assert.ok(['ball', 'saw', 'cannon', 'flag', 'drop', 'cam', 'npc'].includes(h.type), `${n} v${vi}: unknown hazard ${h.type}`);
    });
    total++;
  });
});
console.log(`ok: ${WORLDS.length} worlds, ${total} sublevels`);
