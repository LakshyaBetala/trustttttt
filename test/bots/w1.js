// World 1 solver bots: one universal safe route per sublevel, valid for every variant.
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const wallClimb = (v, i, side) => { if (!v.onGround && v.wall === side) i.jPressed = true; };

  (root.BOTS = root.BOTS || {})[1] = [
    (v, i) => { hold(i, 1); jumpAt(v, i, [290, 310], [565, 585], [915, 935]); wallClimb(v, i, 1); },
    (v, i) => { hold(i, v.cx > 1160 ? -1 : 1); jumpAt(v, i, [205, 215], [445, 455], [735, 745], [965, 980]); },
    (v, i, s) => {
      const b = v.blocks[0], edge = b ? b.x + b.w : 0;
      s.p = s.p || 0;
      if (s.b) s.p = 3;
      else if (s.p === 0 && b && b.st === 'rest' && v.cx > edge + 40) s.p = 1;
      else if (s.p === 1 && v.onGround && v.ty <= 10) s.p = 2;
      i.j = true;
      if (s.p === 0) hold(i, 1);
      else if (s.p === 1) { hold(i, -1); jumpAt(v, i, [edge - 10, edge + 36]); }
      else if (s.p === 2) { hold(i, 1); jumpAt(v, i, [edge - 40, edge - 8]); }
      else { hold(i, -1); i.j = false; }
    },
    (v, i) => { hold(i, 1); i.j = false; if (v.onGround && (near(v, 325, 345) || near(v, 555, 575) || near(v, 810, 830))) i.jPressed = true; },
    (v, i, s) => {
      hold(i, 1); s.ph = s.ph || 0;
      if (s.ph === 0) { i.j = false; if (v.vy < -1100) { s.ph = 1; s.n = 0; } }
      if (s.ph === 1) { s.n++; i.j = s.n <= 22; if (v.vy >= 0) s.ph = 2; }
      if (s.ph === 2) { i.j = false; if (v.vy < -1100) s.ph = 3; }
      if (s.ph === 3) i.j = true;
    },
    (v, i, s) => { if (s.t) { hold(i, -1); i.j = false; return; } hold(i, 1); jumpAt(v, i, [195, 215], [390, 405], [630, 645], [870, 885]); },
    (v, i) => {
      const [m1, m2] = v.movers;
      i.j = true;
      if (v.riding && v.cy > 450) { hold(i, 0); if (m2.dir < 0 && m2.x - v.cx >= 250 && m2.x - v.cx <= 300) { hold(i, 1); i.jPressed = true; } return; }
      if (v.riding) { hold(i, 0); if (m2.dir > 0 && m2.x >= 700) { hold(i, 1); i.jPressed = true; } return; }
      hold(i, 1);
      if (v.onGround && v.tx <= 7 && v.cx >= 285 && m1.x >= 400 && m1.x <= 470) i.jPressed = true;
    },
    (v, i) => { hold(i, 1); jumpAt(v, i, [535, 555], [790, 805]); },
    (v, i, s) => { hold(i, s.a ? -1 : 1); jumpAt(v, i, [165, 180], [405, 415], [660, 670], [895, 910]); },
    (v, i, s) => {
      const m = v.movers[0];
      if (s.t) { hold(i, -1); i.j = true; if (v.onGround && v.cx <= 430) i.jPressed = true; wallClimb(v, i, -1); return; }
      i.j = true;
      if (v.riding) { hold(i, 0); if (m.x >= 660) { hold(i, 1); i.jPressed = true; } return; }
      if (v.onGround && v.ty <= 7 && v.cx < 385) { hold(i, m.x >= 410 && m.x <= 450 ? 1 : 0); return; }
      hold(i, 1); jumpAt(v, i, [230, 250]); wallClimb(v, i, 1);
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
