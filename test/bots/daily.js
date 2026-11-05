// Bots for the Daily Trap templates (same order as DAILY.TEMPLATES).
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };

  (root.BOTS = root.BOTS || {}).daily = [
    // Chain gang: pit 7-8, ball pivot (18.5, 8.5) sweeping x 597..883 at floor height; wait at 500 until it heads back left, then go
    // The ball only reaches floor height while |swing| is small (x 645..835, y > 468): wait just outside that zone and
    // sprint the moment the ball lifts out of it (≈0.86s of safety for a 0.66s crossing).
    (v, i, s) => {
      const ball = v.hazards[0];
      if (!s.go && v.cx >= 612) { hold(i, 0); i.j = false; if (ball && s.py !== undefined && s.py >= 468 && ball.y < 468) s.go = 1; s.py = ball ? ball.y : 0; return; }
      hold(i, 1); jumpAt(v, i, [250, 265], [885, 900]);
    },
    // Saw mill: saw patrols 420..580 (jump the whole patrol from its left edge), spikes 16-17, fake door 23, cannon 26 firing left
    (v, i) => {
      hold(i, 1); jumpAt(v, i, [365, 380], [600, 612], [855, 870]);
      if (v.onGround && v.cx > 1090 && v.bullets.some(b => b.vx < 0 && b.x > v.cx && b.x - v.cx < 150)) i.jPressed = true;
    },
    // Fall guy: run the falling bridge, gravity flips at 18, ceiling spikes 25-26, flips back at 29 (ceiling row 1)
    (v, i) => { hold(i, 1); jumpAt(v, i, [255, 270], [945, 962]); },
    // Rizz check: ad drops ahead (keep running), crusher at 15 (keep running), pit 18-19, fake door 25, spike 27
    (v, i) => { hold(i, 1); jumpAt(v, i, [675, 690], [930, 945]); },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
