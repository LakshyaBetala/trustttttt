// World 4 solver bots: one universal safe route per sublevel, valid for every variant.
// Levels expose ball/saw positions in s.hz (see levels/w4.js expose) so routes can wait for a gap; bullets come from the view.
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  // Wrecking ball: wait 150px before the pivot (facing `dir`) until the ball crosses the bottom swinging AWAY from you:
  // you run under while it rises on the far side (~17px clearance); going as it swings toward you skims it by ~5px.
  const ballWait = (v, i, s, dir) => {
    for (const b of s.hz || []) {
      if (b.spec.type !== 'ball') continue;
      const px = b.spec.x * 40, w = px - dir * 150, rel = (v.cx - w) * dir;
      if (rel < -30 || rel > 6) continue;
      const go = b.vx * dir > 0 && Math.abs(b.x - px) < 60;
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
      // Real bullets (cannon phase varies). Before the pit (x<555) and past x=800 hop bullets in place: a running
      // bullet jump there lands in the pit / past the portal (1020). Between, wait at the pit edge until the next
      // bullet is jumpable so one running jump clears both. s.bhop: the current jump is an in-place hop.
      const b = v.bullets.filter(q => q.x > v.cx).sort((a, c) => a.x - c.x)[0], d = b ? b.x - v.cx : 9999;
      const stay = v.cx > 800 || near(v, 340, 555);
      hold(i, near(v, 555, 575) && d > 330 && d < 700 ? 0 : 1);
      i.j = true;
      if (v.onGround && d >= 60 && d <= (stay ? 160 : 330)) { i.jPressed = true; s.bhop = stay; }
      else { jumpAt(v, i, [575, 590]); if (i.jPressed) s.bhop = false; }
      if (s.bhop && (i.jPressed || !v.onGround)) hold(i, 0);
    },
    (v, i, s) => { hold(i, s.inv ? -1 : 1); jumpAt(v, i, [410, 425], [660, 675]); },
    (v, i, s) => {
      if (!s.t) { hold(i, 1); jumpAt(v, i, [430, 445]); return; }
      if (ballWait(v, i, s, -1)) return;
      hold(i, -1); jumpAt(v, i, [585, 600]);
    },
    (v, i) => { hold(i, 1); jumpAt(v, i, [525, 550]); },
    (v, i, s) => {
      // Phase 2 (after the troll portal): walk the ceiling back to spawn, hopping the two spike pairs.
      if (s.t) { hold(i, s.inv ? 1 : -1); jumpAt(v, i, [740, 765], [300, 325]); return; }
      // Phase 1: each camera beam is cut by its shade block, so wait where the beam cannot reach until it swings in.
      const [A, B] = s.cam || [];
      const wait = (x0, x1, ok) => { if (near(v, x0, x1) && !ok) { hold(i, 0); return true; } return false; };
      if (A && (wait(180, 215, A.a > 0.4 && A.da > 0) || wait(515, 540, A.a < 0.3 && A.da < 0) || wait(740, 790, B.a < -0.4 && B.da < 0))) return;
      hold(i, 1); jumpAt(v, i, [520, 545]);
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
