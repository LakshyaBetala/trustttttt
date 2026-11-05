// World 4 solver bots: one universal safe route per sublevel, valid for every variant.
// Levels expose hazard positions in s.hz / s.bul (see levels/w4.js expose/bullets) so routes can wait for a gap.
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  // Wrecking ball: wait 150px before the pivot (facing `dir`) until the ball crosses the bottom moving toward you:
  // it then swings high over your side and only returns to the floor a half period later. Returns true while waiting.
  const ballWait = (v, i, s, dir) => {
    for (const b of s.hz || []) {
      if (b.spec.type !== 'ball') continue;
      const px = b.spec.x * 40, w = px - dir * 150, rel = (v.cx - w) * dir;
      if (rel < -30 || rel > 6) continue;
      const go = b.vx * dir < 0 && Math.abs(b.x - px) < 60;
      if (!go) { hold(i, 0); return true; }
    }
    return false;
  };

  (root.BOTS = root.BOTS || {})[4] = [
    (v, i) => { hold(i, 1); jumpAt(v, i, [335, 350], [575, 595], [1000, 1020]); },
    (v, i) => { hold(i, 1); jumpAt(v, i, [485, 500]); },
    (v, i) => { hold(i, 1); jumpAt(v, i, [210, 228], [450, 468], [690, 708], [930, 948]); },
    (v, i, s) => { hold(i, s.inv ? -1 : 1); jumpAt(v, i, [215, 228], [455, 470], [735, 750], [1000, 1020]); },
    (v, i, s) => { if (ballWait(v, i, s, 1)) return; hold(i, 1); i.j = false; if (s.k) jumpAt(v, i, [960, 975]); },
    (v, i) => { hold(i, 1); i.j = v.cx < 700; },
    (v, i) => { hold(i, 1); jumpAt(v, i, [335, 350], [575, 590], [815, 830]); },
    (v, i, s) => {
      const b = (s.bul || []).filter(q => q.x > v.cx).sort((a, c) => a.x - c.x)[0], d = b ? b.x - v.cx : 9999;
      hold(i, near(v, 480, 570) && d > 300 && d < 650 ? 0 : 1);
      i.j = true;
      if (v.onGround && d >= 60 && d <= 330) i.jPressed = true;
      else jumpAt(v, i, [575, 590]);
    },
    (v, i, s) => { hold(i, s.inv ? -1 : 1); jumpAt(v, i, [410, 425], [660, 675]); },
    (v, i, s) => {
      if (!s.t) { hold(i, 1); jumpAt(v, i, [430, 445]); return; }
      if (ballWait(v, i, s, -1)) return;
      hold(i, -1); jumpAt(v, i, [585, 600]);
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
