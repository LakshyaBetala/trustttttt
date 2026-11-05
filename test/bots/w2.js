// World 2 solver bots: one universal safe route per sublevel, valid for every variant.
// Hazards are not in the view, so timed crossings use a frame clock (hazard t = frames·STEP, same formula as game.js).
(function (root) {
  'use strict';
  const STEP = 1 / 120;
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const clock = s => (s._t = s._t === undefined ? 0 : s._t + STEP);
  // stand still just before x0 until open(t); once open, commit (s[key]) and run right.
  const gate = (v, i, s, key, x0, open) => {
    if (s[key]) return true;
    if (v.cx < x0 - 28) { hold(i, 1); return false; }
    if (open(s._t)) { s[key] = 1; hold(i, 1); return true; }
    hold(i, 0); return false;
  };
  const ball = (t, speed, amp = 1.1) => amp * Math.sin(t * speed); // pendulum angle; <0 = left of pivot
  const mod = (t, m) => ((t % m) + m) % m;
  // bullets of a cannon firing every `every` s from x=start towards -x; returns x positions still in flight (x > minX)
  const bullets = (t, every, start, minX) => {
    const out = [];
    for (let k = 1; k * every <= t; k++) { const x = start - 420 * (t - k * every); if (x > minX) out.push(x); }
    return out;
  };

  // would a full jump from cx (run speed `run`) cross any bullet (y = by) at hit distance? bullets move -420 px/s
  const jumpHits = (bs, cx, by, run = 330) => bs.some(x => {
    for (let t = 0; t <= 0.7; t += 0.01) { const h = 820 * t - 1200 * t * t; if (Math.abs(x - 420 * t - (cx + run * t)) < 24 && Math.abs(507 - Math.max(0, h) - by) < 21) return true; }
    return false;
  });

  (root.BOTS = root.BOTS || {})[2] = [
    // 1 Warm-up set: hop the pit, sprint the falling bridge, hop whatever appears at 25-26.
    (v, i, s) => { clock(s); hold(i, 1); jumpAt(v, i, [245, 265], [930, 950]); },
    // 2 Leg day: wait at the pit edge until the ball just passed its lowest point, then jump the pit; hop 22-23.
    (v, i, s) => {
      clock(s);
      if (!gate(v, i, s, '_go', 455, t => { const a = ball(t, 2); return a > 0.6; })) return;
      jumpAt(v, i, [455, 475], [840, 860]);
    },
    // 3 Spotter: onto the bench, wait for the vertical saw to rise, cross; jump off the bench end over 24-25.
    (v, i, s) => {
      clock(s);
      if (v.ty > 10 && v.cx < 400) { hold(i, 1); jumpAt(v, i, [285, 305]); return; }
      if (!gate(v, i, s, '_go', 470, t => { const u = (1 - Math.cos(t * 2.2)) / 2; return u > 0.9; })) return;
      jumpAt(v, i, [830, 860]);
    },
    // 4 Cannon fodder: chest-height bullets, so never jump in the open except to clear 22-23 (and only in a gap).
    (v, i, s) => {
      const t = clock(s), bs = bullets(t, 1.3, 1196, 680);
      i.j = true;
      if (v.cx < 700) { hold(i, 1); jumpAt(v, i, [245, 265], [560, 590]); return; }
      // on the block top (y 427): step off only when the drop (box crosses the bullet band) meets no bullet
      if (v.cx < 760 && v.onGround && v.ty <= 10) { hold(i, bs.every(x => x < v.cx || x - v.cx > 300) ? 1 : 0); return; }
      hold(i, 1);
      if (near(v, 835, 855) && v.onGround) { if (!jumpHits(bs, v.cx, 460)) i.jPressed = true; else hold(i, 0); }
    },
    // 5 Bench press: run+jump the plates when the ball swings right, wait on the bench, go when it swings left.
    (v, i, s) => {
      clock(s);
      i.j = true;
      if (!s._b) {
        if (!gate(v, i, s, '_a', 255, t => { const m = mod(t, 2 * Math.PI / 1.8); return m > 3.05 && m < 3.35; })) return;
        jumpAt(v, i, [255, 275], [470, 500]);
        if (v.onGround && v.cx > 620) s._b = 1;
        return;
      }
      if (!gate(v, i, s, '_c', 695, t => { const m = mod(t, 2 * Math.PI / 1.8); return m > 1.85 && m < 2.3; })) return;
      jumpAt(v, i, [680, 700], [890, 910], [1085, 1105]);
    },
    // 6 Cardio: same jump spots at either speed; the saw at 27-28 is simply flown over.
    (v, i, s) => { clock(s); hold(i, v.cx > 1200 ? -1 : 1); jumpAt(v, i, [230, 250], [650, 665], [1040, 1060]); },
    // 7 Deadlift: on the ceiling, jump "down" over the spikes, then over the saw when it is just ahead.
    (v, i, s) => {
      const t = clock(s);
      hold(i, 1); i.j = true;
      if (v.cy < 200) {
        const u = (1 - Math.cos(t * 2)) / 2, sx = 640 + 240 * u;
        if (v.onGround && (near(v, 395, 415) || (sx - v.cx > 50 && sx - v.cx < 110 && v.cx > 560))) i.jPressed = true;
      }
    },
    // 8 Protein shaker: time the ball over 14-15, hop the cover block into a bullet gap, jump floor bullets.
    (v, i, s) => {
      const t = clock(s), bs = bullets(t, 1.6, 1196, 840);
      i.j = true;
      if (!gate(v, i, s, '_a', 490, t => { const a = ball(t, 1.7); return a < -0.6; })) return;
      if (v.cx < 740) { jumpAt(v, i, [520, 545]); return; }
      if (!s._h) {
        // hop over the block at 20 only if no bullet meets the landing (~980) or the flight
        const ok = bs.every(x => { const xl = x - 420 * 0.68; return x < 900 || xl > 1060 || (x > 1100 && xl > 1040); }) && bs.every(x => Math.abs(x - 980) > 160 || x < 900);
        if (v.onGround && near(v, 745, 770)) { if (ok) { s._h = 1; i.jPressed = true; hold(i, 1); } else hold(i, 0); return; }
        hold(i, 1); return;
      }
      hold(i, 1);
      if (v.onGround && v.cx > 900) { const d = bs.map(x => x - v.cx).filter(d => d > 0); if (d.length && Math.min(...d) > 110 && Math.min(...d) < 330) i.jPressed = true; }
    },
    // 9 PR attempt: three ledge jumps ahead of the acid, wait at the top until the ball swings away, run.
    (v, i, s) => {
      clock(s);
      i.j = true;
      if (v.ty > 4) { hold(i, 1); jumpAt(v, i, [100, 120], [290, 305], [490, 505]); return; }
      if (!gate(v, i, s, '_go', 720, t => { const m = mod(t, Math.PI / 1.5); return m > 0.05 && m < 0.3; })) return;
      hold(i, 1);
    },
    // 10 Touch grass: ball-timed jump over 14-15, touch the troll portal, run home over 22-23 and the ball again.
    (v, i, s) => {
      clock(s);
      i.j = true;
      const safe = t => Math.abs(ball(t, 1.8)) > 0.5;
      if (!s.t) {
        if (!gate(v, i, s, '_a', 500, safe)) return;
        jumpAt(v, i, [500, 520]);
        return;
      }
      hold(i, -1);
      if (v.onGround && near(v, 1000, 1020)) i.jPressed = true;
      if (v.onGround && near(v, 660, 690)) { if (safe(s._t)) i.jPressed = true; else hold(i, 0); }
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
