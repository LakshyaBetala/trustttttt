// World 5 solver bots: one universal safe route per sublevel, valid for every variant.
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const wallClimb = (v, i, side) => { if (!v.onGround && v.wall === side) i.jPressed = true; };
  // run right, but step back onto a portal at tile 29 if the landing overshot it
  const toEnd = (v, i) => hold(i, v.cx > 1195 ? -1 : 1);

  (root.BOTS = root.BOTS || {})[5] = [
    (v, i) => { toEnd(v, i); jumpAt(v, i, [955, 975]); },
    (v, i, s) => { if (s.t) { hold(i, -1); jumpAt(v, i, [870, 890], [565, 590]); return; } hold(i, 1); jumpAt(v, i, [405, 425]); },
    (v, i) => { toEnd(v, i); jumpAt(v, i, [255, 275], [495, 525], [765, 785]); },
    (v, i, s) => {
      const b = v.blocks[0];
      if (s.b) { toEnd(v, i); const bu = v.bullets.find(b => b.vx < 0 && b.x - v.cx > 30 && b.x - v.cx < 110); i.j = !!bu; if (bu && v.onGround) i.jPressed = true; return; }
      if (!b) { hold(i, 1); i.j = true; return; }
      if (b.st !== 'rest') { hold(i, v.cx > 200 ? -1 : 0); i.j = false; return; }
      hold(i, 1); jumpAt(v, i, [255, 285]);
    },
    (v, i) => { hold(i, 1); jumpAt(v, i, [590, 610], [995, 1034]); },
    (v, i) => { hold(i, v.ty >= 12 && v.cx > 700 ? -1 : 1); jumpAt(v, i, [735, 755]); },
    (v, i) => {
      if (v.onGround && v.ty <= 4) { toEnd(v, i); jumpAt(v, i, [870, 890]); return; }
      hold(i, 1); jumpAt(v, i, [700, 730]); wallClimb(v, i, 1);
    },
    (v, i, s) => { const d = s.inv ? -1 : 1; hold(i, (v.cx > 1195 ? -1 : 1) * d); jumpAt(v, i, [840, 870]); },
    (v, i, s) => { if (s.t) { hold(i, -1); jumpAt(v, i, [575, 600], [340, 380]); return; } hold(i, 1); i.j = true; },
    (v, i) => { toEnd(v, i); jumpAt(v, i, [655, 675], [965, 985]); },
    // 11: never stop (icicles over the flag and the belt), one jump over the end trap
    (v, i) => { toEnd(v, i); jumpAt(v, i, [905, 935]); },
    // 12: cameras are deterministic from attempt start (s.n counts sim steps), so wait at the mouth of each cone
    // until the beam stays out of the dash strip, hide under the block, dash out; climb the wall, troll portal,
    // then gravity flips: walk the ceiling back to the real portal at spawn (x 100).
    (v, i, s) => {
      s.n = (s.n || 0) + 1;
      const d = s.inv ? -1 : 1, go = dir => hold(i, dir * d);
      const beam = (cx, dt) => cx + 147 * Math.tan(0.5 * Math.sin((s.n - 1) / 120 + dt)); // beam x at hero height
      const clear = (cx, x0, x1, dur) => { for (let k = 0; k <= dur; k += 0.05) { const b = beam(cx, k); if (b > x0 && b < x1) return false; } return true; };
      if (s.t) { go(v.cx > 110 ? -1 : 1); return; }
      if (v.cy < 125 && v.cx > 1100) { go(-1); return; }
      if (v.cx > 1150) { go(1); jumpAt(v, i, [1150, 1195]); wallClimb(v, i, 1); return; }
      const wait = (a, b, cx, x0, x1, dur) => near(v, a, b) && !clear(cx, x0, x1, dur);
      if (wait(0, 170, 420, 300, 440, 0.8) || wait(390, 415, 420, 400, 540, 0.4) || wait(845, 870, 980, 870, 1000, 0.5) || wait(950, 975, 980, 960, 1100, 0.45)) { go(0); return; }
      go(1); jumpAt(v, i, [600, 625]);
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
