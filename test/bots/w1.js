// World 1 solver bots: one universal safe route per sublevel, valid for every variant.
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const wallClimb = (v, i, side) => { if (!v.onGround && v.wall === side) i.jPressed = true; };

  (root.BOTS = root.BOTS || {})[1] = [
    // 1 No cap: gap, a 2-tall wall cleared with a plain running jump, collapse/spikes/saw at the end
    (v, i) => { hold(i, 1); jumpAt(v, i, [290, 310], [520, 545], [915, 935]); },
    // 2 Skill issue
    (v, i) => { hold(i, v.cx > 1160 ? -1 : 1); jumpAt(v, i, [205, 215], [445, 455], [735, 745], [965, 980]); },
    // 3 Ad break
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
    // 4 Hold it: spring 1 short hold, spring 2 full hold
    (v, i, s) => {
      hold(i, 1); s.ph = s.ph || 0;
      if (s.ph === 0) { i.j = false; if (v.vy < -1100) { s.ph = 1; s.n = 0; } }
      if (s.ph === 1) { s.n++; i.j = s.n <= 22; if (v.vy >= 0) s.ph = 2; }
      if (s.ph === 2) { i.j = false; if (v.vy < -1100) s.ph = 3; }
      if (s.ph === 3) i.j = true;
    },
    // 5 Sigma speed: short (cut) jumps only
    (v, i) => { hold(i, 1); i.j = false; if (v.onGround && (near(v, 325, 345) || near(v, 555, 575) || near(v, 810, 830))) i.jPressed = true; },
    // 6 Reconnecting
    (v, i, s) => { if (s.t) { hold(i, -1); i.j = false; return; } hold(i, 1); jumpAt(v, i, [195, 215], [390, 405], [630, 645], [870, 885]); },
    // 7 Main character walk: never stop. Jump gap one at its edge, run into the spring holding jump, walk through the flag,
    // hop the fake exit off the cliff lip, hop tiles 61–63 on the bridge, touch the far door; then home: hop 61–63 again,
    // run into the cliff to the real door.
    (v, i, s) => {
      if (s.t) { hold(i, -1); jumpAt(v, i, [2585, 2615]); return; }
      hold(i, 1); jumpAt(v, i, [775, 790], [1790, 1830], [2375, 2395]);
    },
    // 7 The hardest level: walk. if the door runs away, walk back.
    (v, i, s) => { hold(i, s.back && v.cx > 920 ? -1 : 1); i.j = false; },
    // 8 Nothing: walk. don't jump.
    (v, i) => { hold(i, 1); i.j = false; },
    // 9 No rush
    (v, i) => {
      const [m1, m2] = v.movers;
      i.j = true;
      if (v.riding && v.cy > 450) { hold(i, 0); if (m2.dir < 0 && m2.x - v.cx >= 250 && m2.x - v.cx <= 300) { hold(i, 1); i.jPressed = true; } return; }
      if (v.riding) { hold(i, 0); if (m2.dir > 0 && m2.x >= 700) { hold(i, 1); i.jPressed = true; } return; }
      hold(i, 1);
      if (v.onGround && v.tx <= 7 && v.cx >= 285 && m1.x >= 400 && m1.x <= 470) i.jPressed = true;
    },
    // 10 Honest
    (v, i, s) => {
      const m = v.movers[0];
      if (s.t) { hold(i, -1); i.j = true; if (v.onGround && v.cx <= 430) i.jPressed = true; wallClimb(v, i, -1); return; }
      i.j = true;
      if (v.riding) { hold(i, 0); if (m.x >= 660) { hold(i, 1); i.jPressed = true; } return; }
      if (v.onGround && v.ty <= 7 && v.cx < 385) { hold(i, m.x >= 410 && m.x <= 450 ? 1 : 0); return; }
      hold(i, 1); jumpAt(v, i, [230, 250]); wallClimb(v, i, 1);
    },
    // 11 Checkpoint: never stop under the icicles; full jump the 3-wide pit
    (v, i) => { hold(i, 1); i.j = v.cy < 500; if (v.onGround && near(v, 870, 905)) i.jPressed = true; },
    // 12 Caught in 4K: wait at spawn until the beam is on the far right and turning back, then run; the shelf hides
    // the beam while you cross. Pit, belt, wall-climb the H, run the plateau. After the troll: ceiling walk back, two hops.
    (v, i, s) => {
      if (s.t) { hold(i, -1); jumpAt(v, i, [825, 855], [585, 615]); return; }
      if (!s.go) { s.bf = (s.bf || 0) + 1; const t = s.bf / 120, a = 0.8 * Math.sin(t); if (a < 0.72 && Math.cos(t) < 0) s.go = 1; else { hold(i, 0); i.j = false; return; } }
      hold(i, 1); jumpAt(v, i, [475, 510], [755, 790]); wallClimb(v, i, 1);
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
