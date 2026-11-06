// World 2 solver bots: one universal safe route per sublevel, valid for every variant.
// Hazards are not in the view, so timed crossings use a frame clock (hazard t = frames·STEP, same formula as game.js).
(function (root) {
  'use strict';
  const STEP = 1 / 120;
  let K = 1; // world tempo (view.tempo): hazard time runs K× real time; the hero's own motion does not
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const clock = s => (s._t = s._t === undefined ? 0 : s._t + STEP * K); // hazard time
  // stand still just before x0 until open(t); once open, commit (s[key]) and run right.
  // d = -1 mirrors it for a leftward run.
  const gate = (v, i, s, key, x0, open, d = 1) => {
    if (s[key]) return true;
    if ((v.cx - x0) * d < -28) { hold(i, d); return false; }
    if ((v.cx - x0) * d > 20) { hold(i, -d); return false; } // overshot the spot (landing momentum): walk back first
    if (open(s._t)) { s[key] = 1; hold(i, d); return true; }
    hold(i, 0); return false;
  };
  const ball = (t, speed, amp = 1.1) => amp * Math.sin(t * speed); // pendulum angle; <0 = left of pivot
  const mod = (t, m) => ((t % m) + m) % m;
  // bullets of a cannon firing every `every` s from x=start towards -x: x positions in flight (x > minX) plus the next
  // two not yet fired (x > start), so a jump can be checked against bullets that will exist before it lands.
  const bullets = (t, every, start, minX) => {
    const out = [];
    for (let k = 1; k * every <= t + 2 * every; k++) { const x = start - 420 * (t - k * every); if (x > minX) out.push(x); }
    return out;
  };

  // would a full jump from cx (run speed `run`) cross any bullet (y = by) at hit distance? bullets move -420 px/s
  const jumpHits = (bs, cx, by, run = 330) => bs.some(x => {
    for (let t = 0; t <= 0.7; t += 0.01) { const h = 820 * t - 1200 * t * t; if (Math.abs(x - 420 * K * t - (cx + run * t)) < 24 && Math.abs(507 - Math.max(0, h) - by) < 21) return true; }
    return false;
  });

  (root.BOTS = root.BOTS || {})[2] = [
    // 1 Warm-up set: hop the pit, sprint the falling bridge, hop whatever appears at 25-26.
    (v, i, s) => { clock(s); hold(i, 1); jumpAt(v, i, [245, 265], [930, 950]); },
    // 2 Leg day: wait at the pit edge until the ball just passed its lowest point, then jump the pit; hop 22-23.
    (v, i, s) => {
      clock(s);
      // wait on solid ground before the falling run-up (x 330); the run to the jump spot takes ~0.42 s, so the ball window is shifted by that
      if (!gate(v, i, s, '_go', 330, t => { const m = mod(t + 0.42 * K, Math.PI / 2); return m > 0.05 && m < 0.5; })) return;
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
      if (!v.onGround && v.vy > 0 && near(v, 640, 735)) { hold(i, 0); return; } // land ON the block, never past it into the fire
      if (v.cx < 700) { hold(i, 1); if (near(v, 556, 590) && v.onGround && jumpHits(bs, v.cx, 460)) { hold(i, 0); i.j = false; return; } jumpAt(v, i, [245, 265], [556, 590]); return; } // the block jump waits for a gap in the fire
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
      if (!gate(v, i, s, '_c', 668, t => { const m = mod(t, 2 * Math.PI / 1.8); return m > 1.85 && m < 2.3; })) return;
      jumpAt(v, i, [670, 700], [845, 900], [1060, 1130]);
    },
    // 6 Cardio: same jump spots at either speed; the saw at 27-28 is simply flown over.
    (v, i, s) => { clock(s); hold(i, 1); jumpAt(v, i, [230, 250], [650, 665], [1040, 1060]); },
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
      if (!gate(v, i, s, '_a', 490, t => { const m = mod(t, Math.PI / 1.7); return m > 0.05 && m < 0.6; })) return;
      if (v.cx < 720) { jumpAt(v, i, [500, 520]); return; }
      // hop over the 1-tall block at x 800 only when a jump from here meets no floor bullet (none can reach x < 840 anyway)
      if (!s._h) {
        if (!gate(v, i, s, '_g', 760, () => !jumpHits(bs.map(x => x - 420 * 0.1), 770, 500))) return;
        jumpAt(v, i, [755, 790]);
        if (i.jPressed) s._h = 1;
        return;
      }
      hold(i, v.cx > 1192 ? -1 : 1); // past the portal (x 1180) after a bullet hop: walk back into it
      if (v.onGround && v.cx > 900 && v.cx <= 1192) {
        const d = bs.map(x => x - v.cx).filter(d => d > 0);
        if (d.length && Math.min(...d) < 330 && !jumpHits(bs, v.cx, 500)) i.jPressed = true;
      }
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
      // ball just passed its lowest point and is swinging away while the player crosses under the pivot (x 540)
      const safe = t => { const m = mod(t, Math.PI / 1.8); return m > 0.05 && m < 0.7; };
      if (!s.t) {
        if (!gate(v, i, s, '_a', 470, safe)) return;
        jumpAt(v, i, [470, 490]);
        return;
      }
      hold(i, -1);
      if (v.onGround && near(v, 1020, 1040)) i.jPressed = true;
      if (v.onGround && near(v, 650, 700)) { if (safe(s._t)) i.jPressed = true; else hold(i, 0); }
    },
    // 11 Rest day: jump the pit off the first treadmill, walk steadily under the ice packs, hop whatever appears at 28-29.
    (v, i, s) => { clock(s); hold(i, v.cx > 1225 ? -1 : 1); jumpAt(v, i, [360, 385], [1080, 1110]); },
    // 12 Form check: over the benches. Jump 1 while the ball swings right, jog in place on the treadmill bench until it
    // swings left, jump 2, drop off bench 3 and hop 28-29. Ball x = 560 + 410·sin(1.1·sin(1.6t)): right half when sin(1.6t) > 0.
    (v, i, s) => {
      clock(s); i.j = true;
      const P = 2 * Math.PI / 1.6;
      if (!s._b1) { hold(i, 1); jumpAt(v, i, [115, 150]); if (v.onGround && v.ty <= 9 && v.cx > 200) s._b1 = 1; return; }
      if (!s._b2) {
        if (!gate(v, i, s, '_g1', 320, t => { const m = mod(t, P); return m > 0.1 && m < 0.9; })) return;
        jumpAt(v, i, [320, 345]); if (v.onGround && v.cx > 480) s._b2 = 1; return;
      }
      if (!s._b3) {
        if (!gate(v, i, s, '_g2', 610, t => { const m = mod(t, P); return m > 2.1 && m < 2.9; })) return;
        jumpAt(v, i, [610, 640]); if (v.onGround && v.cx > 760) s._b3 = 1; return;
      }
      hold(i, v.cx > 1225 ? -1 : 1); jumpAt(v, i, [1080, 1110]);
    },
    // 13 Two-a-day. The glass runs on the global clock (not attempt time), so its phase is probed: hop in place under the
    // glass pane at spawn; a hop that bumps it (cy stays > 448) means lit, the first hop after that which rises past it means
    // the glass just went dark, so the bridge lights again in ~1.25 s and holds 1.6 s: run, land on it, hop straight off.
    // Then: shaft (jump onto the low elevator, wall-jump off the top), deck (hop 48-49), treadmill into the hole, wings,
    // double jump the basin leftwards, wait right of the camera until the bench shadows the beam, dash to the door.
    (v, i, s) => {
      clock(s); const m = v.movers[0];
      i.j = true;
      if (!s._go) {
        if (!v.onGround) { if (s._hop) { s._min = Math.min(s._min, v.cy); if (s._lit && v.vy < 0 && v.cy < 445) { s._go = 1; hold(i, 1); } } return; }
        if (s._hop) { if (s._min > 448) s._lit = 1; s._hop = 0; } // only hops the bot started count (spawn is airborne for a frame)
        if (v.cy > 500) { i.jPressed = true; s._hop = 1; s._min = 999; } // hop only from the floor (never from on top of the pane)
        hold(i, 0); return;
      }
      if (!s._up) {
        if (v.ty <= 5 && v.cx > 1200) { s._up = 1; return; }
        if (v.cx < 1150) { hold(i, 1); jumpAt(v, i, [395, 420], [600, 680]); return; }
        hold(i, 0);
        if (v.riding) { if (m.y <= 365) { hold(i, 1); i.jPressed = true; } return; }
        if (v.onGround) { if (m.y >= 420) i.jPressed = true; return; }
        if (v.wall) i.jPressed = true; else if (v.cy < 300) hold(i, 1); // wall-jump up the shaft, drift right over its lip
        return;
      }
      if (v.ty <= 5) { hold(i, 1); jumpAt(v, i, [1860, 1890]); return; }
      if (!s._w) { if (v.cy > 450) { hold(i, 1); if (v.cx > 2335 && v.onGround) s._w = 1; } return; } // down the hole, through the wings
      if (v.cx > 1950) {
        hold(i, -1); jumpAt(v, i, [2205, 2235]);
        if (!v.onGround && v.cx < 2190 && v.vy > -60 && v.vy < 150) i.jPressed = true; // the double jump, near the apex
        return;
      }
      if (!gate(v, i, s, '_cam', 1840, t => { const m = mod(t, 2 * Math.PI / 1.2); return m > 1.4 && m < 1.55; }, -1)) return;
      hold(i, -1);
    },
  ].map(f => (v, i, s) => { K = v.tempo || 1; return f(v, i, s); });
})(typeof window !== 'undefined' ? window : globalThis);
