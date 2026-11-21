// The two views: each renders a run level frame by frame without throwing, SIDE (close) zooms in once the run starts (and only
// then), FIRST PERSON never zooms the side view, the view never leaves the level; and the one-time soft reset of view settings.
// Run: node test/camera.test.js
'use strict';
const assert = require('assert');
for (const cam of ['close', 'third', 'first']) {
  const { ti } = require('./load.js')({ parts: true, storage: new Map([['ti_cam', JSON.stringify(cam)], ['ti_viewVer', '1']]) });
  ti.cheat.god = true; // pits throw him back up: the walk always reaches the run
  let maxZ = 0, firstZ = 0, errs = 0;
  globalThis.__tiBot = (v, i, st) => { const b = globalThis.BOTS[1][ti.subOf(ti.li)]; if (b) b(v, i, st); }; // the level's own solver; past its first screen the game hands over to the run's
  ti.start(ti.startOf(0) + 4); // W1-5: its own screen, then a continuous run
  for (let k = 0; k < 120 * 12 && ti.state !== 'worldclear'; k++) {
    ti.step(1);
    try { ti.render(); } catch (e) { if (errs++ < 2) console.error(`${cam}: render threw`, e.message); }
    const c = ti.cam; if (k === 30) firstZ = c.z; maxZ = Math.max(maxZ, c.z);
    assert.ok(c.x > -0.5 && c.y > -0.5 && c.z >= 1, `${cam}: the view left the level (${JSON.stringify(c)})`);
  }
  globalThis.__tiBot = null;
  assert.strictEqual(errs, 0, `${cam}: ${errs} frames threw`);
  assert.ok(Math.abs(firstZ - 1) < 1e-6, `${cam}: the level's own first screen shows whole (zoom ${firstZ})`);
  if (cam === 'close') assert.ok(maxZ > 1.2, `close: the run zooms in (max ${maxZ.toFixed(3)})`);
  else assert.ok(maxZ < 1 + 1e-6, `${cam}: the side view never zooms (max ${maxZ})`);
}
{ // a save from the test builds (first person, 120 fps) comes back to the defaults once, and a later pick sticks
  const st = new Map([['ti_cam', JSON.stringify('first')], ['ti_saver', JSON.stringify('max')]]);
  require('./load.js')({ storage: st });
  assert.ok(st.get('ti_cam') === JSON.stringify('close') && st.get('ti_saver') === JSON.stringify('auto') && st.get('ti_viewVer') === '1', 'soft reset: ' + JSON.stringify([...st]));
  st.set('ti_cam', JSON.stringify('first')); const { ti } = require('./load.js')({ storage: st }); ti.start(ti.startOf(1) + 2); ti.step(1); ti.render();
  assert.strictEqual(st.get('ti_cam'), JSON.stringify('first'), 'after the reset a chosen view stays chosen');
}
console.log('ok: views (side zooms only on the run, 3rd person, 1st person) render a run level and stay inside it; view settings soft-reset once');
