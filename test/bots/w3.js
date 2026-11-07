// World 3 solver bots: one universal safe route per sublevel, valid for every variant.
// Timed hazards are identical across variants, so bots predict them from elapsed time; popups are read from view.blocks.
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const wallClimb = (v, i, side) => { if (!v.onGround && v.wall === side) i.jPressed = true; };
  let K = 1; // world tempo (view.tempo): hazards run K× real time, the hero does not
  const clock = s => (s._n = (s._n || 0) + 1) / 120 * K; // hazard time since the attempt started (bot runs once per 120 Hz step)
  // stand clear of a dropping block: step out if under it, else freeze until it rests. Returns true while a block is dropping.
  const dropping = (v, i) => {
    const b = v.blocks.find(b => b.st !== 'rest');
    if (!b) return false;
    if (!v.onGround) return true; // mid-air: keep the current input, a stopped hop lands on whatever was being dodged
    if (v.cx + 40 > b.x && v.cx - 40 < b.x + b.w) hold(i, v.cx < b.x + b.w / 2 ? -1 : 1); else hold(i, 0);
    return true;
  };
  const hug = b => (b ? [b.x - 30, b.x - 5] : [-9, -9]); // jump window pressed against a resting block's left face (climbs it)
  const bulletNear = (t, cannons, lo, hi) => cannons.some(c => {
    const x0 = (c.x + 0.5) * 40 + c.dir * 24;
    for (let ts = c.every - (c.phase || 0); ts <= t; ts += c.every) { const x = x0 + c.dir * c.speed * (t - ts); if (x >= lo && x <= hi) return true; }
    return false;
  });
  const ballLow = (t, b, dur, thr) => { // true if the ball's centre dips below y=thr during the next `dur` seconds
    for (let u = 0; u <= dur; u += 1 / 60) { const a = 1.1 * Math.sin((t + u * K + (b.phase || 0)) * b.speed); if (b.y * 40 + Math.cos(a) * b.len > thr) return true; }
    return false;
  };
  const sawX = (t, h) => h.x0 * 40 + (h.x1 - h.x0) * 40 * (1 - Math.cos(t * h.speed)) / 2;
  const sawHit = (t, h, v) => { for (let u = 0; u <= 0.3; u += 1 / 60) if (Math.abs(sawX(t + u * K, h) - (v.cx + v.vx * u)) < 48) return true; return false; };

  const C2 = [{ x: 30, y: 12, dir: -1, every: 1.5, speed: 380 }];
  const C7 = [{ x: 30, y: 1, dir: -1, every: 1.6, speed: 380, phase: 0.2 }];
  const BA = { x: 11, y: 1, len: 454, speed: 1.5 }, BB = { x: 21, y: 1, len: 454, speed: 1.5, phase: 0.7 };
  const SAW4 = { x0: 14, y0: 12.45, x1: 18, y1: 12.45, speed: 2.5 };
  const B8 = { x: 16, y: 0, len: 420, speed: 1.5 };
  const B10 = { x: 6, y: 1, len: 454, speed: 1.5 };
  const SAW14 = { x0: 9, y0: 4.45, x1: 18, y1: 4.45, speed: 1.2 };

  (root.BOTS = root.BOTS || {})[3] = [
    // 1 Seen: hop the pit, wait for the bubble to land, cross it, clear whatever the end throws.
    (v, i) => {
      if (dropping(v, i)) return;
      hold(i, 1); jumpAt(v, i, [160, 180], [400, 440], [925, 945], hug(v.blocks[1]));
    },
    // 2 Pinged: hop bullets, jump the step, wait for the popup, climb it to the moved portal.
    (v, i, s) => {
      const t = clock(s), b = v.blocks[0];
      i.j = true;
      if (s._hop && !v.onGround && t - s._hop < 0.7 * K) { hold(i, 0); return; } // 0.7 s of real time
      if (!dropping(v, i)) { hold(i, 1); jumpAt(v, i, [500, 540], hug(b)); }
      // past the step, hop in place: a running hop would carry the player under the dropping popup
      if (v.onGround && v.cy > 450 && !i.jPressed && bulletNear(t, C2, v.cx + 60, v.cx + 150)) { i.jPressed = true; if (v.cx > 650) { s._hop = t; hold(i, 0); } } // floor shots only: on top of the ad they pass underneath
    },
    // 3 Left on read: wait on solid ground for each ball to swing clear, sprint the crumble gates, finish past the end trap.
    (v, i, s) => {
      const t = clock(s), b = v.blocks[0];
      i.j = true;
      if (v.cx < 240) { hold(i, 1); return; }
      if (v.cx < 262) { hold(i, ballLow(t, BA, 1.15, 440) ? 0 : 1); return; } // the dash to the island takes ~1.15 s
      // island stop at cx~640: the only spot both balls clear by 15px standing still (each ball reaches the rest of the island).
      // Wait there for the right ball and for the v1 popup to land (the left ball only gets further away from here), then commit.
      if (!s._go && v.onGround && near(v, 628, 652)) {
        if (ballLow(t, BB, 1.0, 440) || v.blocks.some(k => k.st !== 'rest')) { hold(i, 0); return; } // ~1 s to the end
        s._go = 1;
      }
      hold(i, 1); jumpAt(v, i, [945, 965], hug(b));
    },
    // 4 Muted: spring over the wall, land short of the saw lane, hop the saw when it is about to hit, hug-jump the wall.
    (v, i, s) => {
      const t = clock(s);
      if (dropping(v, i)) return;
      i.j = true;
      if (!v.onGround && v.cy < 350) { hold(i, v.cx < 453 ? 1 : 0); return; } // spring flight: clear the wall, then drop short of the saw lane
      hold(i, 1); jumpAt(v, i, [820, 845]);
      if (v.onGround && near(v, 460, 760) && sawHit(t, SAW4, v)) i.jPressed = true;
    },
    // 5 Spam: board the low mover as it leaves its left end (between bullets), hop to the high mover, drop onto the ledge.
    (v, i, s) => {
      const t = clock(s), [m1, m2] = v.movers, b = v.blocks[0];
      i.j = true;
      if (v.riding && v.cy > 400) { hold(i, 0); if (m1.x >= 520) { hold(i, 1); i.jPressed = true; } return; }
      const shot = v.bullets.some(q => q.vx < 0 && q.x > v.cx - 30 && q.x - v.cx < 360); // a shot coming down the landing lane
      if (v.riding) { hold(i, m2.x >= 820 && !shot ? 1 : 0); return; }
      if (v.onGround && v.cx > 950) s._f = 1; // landed past the pit: the mover-flight rule below no longer applies
      if (!s._f && v.ty <= 11 && !v.onGround) { hold(i, v.cy < 400 && v.cx > 900 ? 0 : 1); return; }
      if (v.cx < 320) { hold(i, v.cx < 290 ? 1 : 0); if (v.onGround && v.cx >= 280 && m1.x <= 335 && m1.dir > 0) { hold(i, 1); i.jPressed = true; } return; }
      if (dropping(v, i)) return;
      hold(i, 1); if (v.ty === 12) jumpAt(v, i, [955, 1075], hug(b));
      if (v.onGround && v.bullets.some(q => q.vx < 0 && q.x > v.cx && q.x - v.cx < 110 && Math.abs(q.y - v.cy) < 40)) i.jPressed = true; // hop a shot at head height
    },
    // 6 Read receipts: take the troll portal, then wall-climb the right wall to the real one.
    (v, i, s) => {
      i.j = true;
      if (!s.t) { hold(i, 1); return; }
      if (v.cy < 110) { hold(i, -1); return; }
      hold(i, 1); jumpAt(v, i, [1170, 1195]); wallClimb(v, i, 1);
    },
    // 7 Group call: walk on the ceiling, run-jump the ceiling spikes, hop bullets in place, finish on the floor.
    (v, i, s) => {
      const t = clock(s), b = v.blocks[0];
      i.j = true;
      if (!s.g) { hold(i, 1); return; }
      if (s.g === 1) {
        if (s._hop && t - s._hop < 0.7) { hold(i, 0); return; }
        hold(i, 1); jumpAt(v, i, [430, 470], [690, 740]);
        if (v.onGround && !i.jPressed && bulletNear(t, C7, v.cx + 60, v.cx + 150)) { i.jPressed = true; s._hop = t; hold(i, 0); }
        return;
      }
      if (v.onGround) s._f = 1;
      if (!s._f) { hold(i, v.cx < 900 ? 1 : 0); return; } // falling after the flip-back: land before the end trap
      if (dropping(v, i)) return;
      hold(i, 1); jumpAt(v, i, [955, 1075], hug(b));
    },
    // 8 Jump to latest: the glass clock starts at the attempt reset, before the load panel lifts, so the bot first hops under the
    // glass step at spawn until it stands on it and notes when it drops it (the off edge); every pane is timed from that. Floor 1
    // waits on solid ground (never on the crumble) for the long glass pane, crosses it and drops into the hole (the exit past it
    // is fake). Floor 2: runs the quiet half without stopping (the checkpoint is the trap: crumble, icicle or
    // spikes past it, so one jump at x 32) and stops against the cover block, where shots die. It leaves when a simulated hop over the
    // block lands clear, hops shots on the run, hops in place near the shaft, steps off between shots and lets go (spike wall on the
    // left). Floor 3: waits before the falling floor for the glass, crosses, jumps at x 36 over the last trap, holds right.
    (v, i, s) => {
      const n = (s._n = (s._n || 0) + 1), tg = n / 120;
      i.j = true;
      if (s._off === undefined) { // probe the glass step
        if (v.onGround && v.cy < 400) { s._on = 1; hold(i, 0); return; }
        if (s._on && !v.onGround) { s._off = tg; return; }
        if (!s._hop) { s._hop = 1; i.jPressed = true; } // a running hop from spawn lands on the step while it is still lit
        hold(i, v.cx < 190 ? 1 : 0); if (v.cx >= 190 && v.onGround) i.jPressed = true; return; // missed: hop under it until it catches us
      }
      // sin(t·2.2) drops through -0.2 at phase π + 0.2014: the panes are lit while sin((t − off)·2.2 + 3.343) > -0.2
      const lit = (a, b) => { for (let u = a; u <= b; u += 0.01) if (Math.sin((tg + u - s._off) * 2.2 + 3.343) <= -0.2) return false; return true; };
      if (v.cy < 460) { // floor 1
        if (!s._g0) { if (v.onGround) s._down = 1; hold(i, s._down ? 1 : 0); jumpAt(v, i, [150, 232]); if (v.cx > 380) s._g0 = 1; return; } // the short gap is dark right after the probe: jump it
        if (!s._g1) {
          if (v.cx < 495) { hold(i, 1); return; }
          hold(i, 0); if (v.onGround && lit(0.5, 1.55)) s._g1 = 1; else return;
        }
        hold(i, v.onGround || v.cx < 1560 ? 1 : 0); return;
      }
      if (v.cy < 740) { // floor 2
        const sp = 380 * K, now = (n - 1) / 120; // shot speed in px per real second
        const shotsAt = u => {
          const xs = v.bullets.filter(b => b.vx > 0 && Math.abs(b.y - 700) < 20).map(b => b.x + sp * u);
          for (let k = 1; k < 60; k++) { const f = 2 * k / K - now; if (f > 0 && f < u) xs.push(124 + sp * (u - f)); }
          return xs.filter(x => x < 995);
        };
        const clear = (dur, jump) => { // run left from here (jumping now if asked): does a shot touch us before 0.15 s past the landing?
          let x = v.cx, vx = v.vx, y = 0, vy = jump ? 820 : 0, end = dur;
          for (let u = 1 / 120; u <= end; u += 1 / 120) {
            const a = (y !== 0 ? 2600 : 4200) / 120; vx = Math.max(-330, vx - a); x += vx / 120;
            if (vy || y !== 0 || x < 347) { vy -= 2400 / 120; y += vy / 120; if (y < 0 && x >= 347) { y = 0; vy = 0; if (jump) end = Math.min(end, u + 0.15); } }
            if (y < 36 && y > -36 && shotsAt(u).some(b => Math.abs(b - x) < 28)) return false;
          }
          return true;
        };
        const hopIn = () => { hold(i, 0); if (v.onGround && v.bullets.some(b => b.vx > 0 && Math.abs(b.y - v.cy) < 30 && v.cx - b.x > 20 && v.cx - b.x < 110)) i.jPressed = true; };
        const st = s._s2 || 0;
        if (st === 0) { // landed under the hole: one jump at x 32, then stop against the cover block
          if (!v.onGround && v.cx > 1500) { hold(i, 0); return; }
          hold(i, -1); jumpAt(v, i, [1270, 1300]);
          if (v.onGround && v.cx < 1100 && v.vx === 0) s._s2 = 1;
          return;
        }
        if (st === 1) { hold(i, 0); if (v.onGround && clear(1.2, true)) { s._s2 = 2; hold(i, -1); i.jPressed = true; } return; }
        if (st === 2) { // the gauntlet: hop shots on the run; close to the shaft, hop in place instead of carrying into it
          if (v.onGround && v.cx <= 480) { s._s2 = 3; hold(i, 0); return; }
          const shot = v.bullets.some(b => b.vx > 0 && Math.abs(b.y - v.cy) < 30 && v.cx - b.x > 25 && v.cx - b.x < (v.cx > 640 ? 200 : 260));
          if (shot && v.cx <= 640) { hopIn(); return; }
          hold(i, -1); if (shot && v.onGround) i.jPressed = true; return;
        }
        if (st === 3) { hopIn(); if (v.onGround && Math.abs(v.vx) < 5 && clear(0.9)) s._s2 = 4; else return; }
        hold(i, v.onGround ? -1 : 0); return; // step off, then let go: the shaft's left side is spikes
      }
      if (!s._f3) { hold(i, 0); if (v.onGround) s._f3 = 1; else return; } // floor 3 and the basement
      if (!s._g3) {
        if (v.cx < 470) { hold(i, 1); return; }
        hold(i, 0); if (v.onGround && lit(0.4, 1.45)) s._g3 = 1; else return;
      }
      hold(i, 1); jumpAt(v, i, [1430, 1465]);
    },
    // 9 Typing: wait for the bubble, climb it, wait out the ball, jump off its far end, finish past the end trap.
    (v, i, s) => {
      const t = clock(s);
      if (dropping(v, i)) return;
      i.j = true;
      if (!s.a) { hold(i, 1); return; }
      if (v.ty === 11 && v.onGround) {
        if (v.cx < 548) { hold(i, ballLow(t, B8, 1.0, 390) ? 0 : 1); return; }
        hold(i, 1); jumpAt(v, i, [750, 800]); return;
      }
      if (!v.onGround) { hold(i, 1); return; }
      hold(i, 1); jumpAt(v, i, [425, 455], [955, 1075], hug(v.blocks[1]));
    },
    // 10 Unsend: climb the falling platforms; once the level flips the controls, flip the held direction.
    (v, i, s) => { hold(i, s.i ? -1 : 1); jumpAt(v, i, [180, 215], [370, 387], [610, 627], [850, 867]); },
    // 11 Admin: take the middle (troll) portal, step out from under the bubble, wait for the ball, run back to spawn.
    (v, i, s) => {
      const t = clock(s);
      i.j = false;
      if (!s.t) { hold(i, 1); return; }
      const tt = t - (s._t0 || (s._t0 = t));
      if (v.cx > 452) { hold(i, -1); return; } // stop just left of the resting bubble (x>=460): further left is closer to the ball's pivot
      if (!s._go && ballLow(tt, B10, 1.2, 440)) { hold(i, 0); return; }
      s._go = 1; hold(i, -1); // committed: never stop inside the swing
    },
    // 12 Pinned: hop both pits, run straight through the fake checkpoint (the icicle only kills a stopper), clear the end trap.
    (v, i) => {
      if (dropping(v, i)) return;
      hold(i, 1); jumpAt(v, i, [290, 340], [700, 725], [1020, 1045], hug(v.blocks[0]));
    },
    // 13 Screenshotted: both cameras share the attempt clock (a0 -0.8, a1 0.65, speed 1.2) and stab the floor through the roof gap
    // while a is in [0.22, 0.65]. Wait before each tunnel, go once the beam has left the gap, let the belt carry you through.
    (v, i, s) => {
      const t = clock(s), a = -0.075 + 0.725 * Math.sin(1.2 * t), rising = Math.cos(1.2 * t) > 0;
      i.j = false;
      const z = v.cx < 700 ? 0 : 1, w0 = z ? 820 : 300, w1 = z ? 850 : 330, key = '_go' + z;
      if (s[key]) { hold(i, 1); return; }
      hold(i, v.cx < w0 ? 1 : v.cx > w1 ? -1 : 0);
      if (near(v, w0, w1) && ((!rising && a < 0.15) || (rising && a < -0.55))) s[key] = 1;
    },
    // 14 Doomscroll: the window clock is global (not per attempt), so the bot probes the glass step by the spawn: hop under it until
    // standing on it, note when it drops you (T_off), then hit the lava window 0.3 s into its next lit phase (off 1.25 s, on 1.61 s,
    // period 2.856 s). The camera is per attempt: run to the roof shadow while the beam is far right, leave once it has swept left.
    (v, i, s) => {
      const t = clock(s);
      i.j = true;
      if (!s._off) {
        if (v.onGround && v.cy < 450) { s._on = 1; hold(i, 0); return; }
        if (s._on && !v.onGround) { s._off = t; return; }
        if (v.cx < 190) { hold(i, 1); return; }
        hold(i, 0); if (v.onGround) i.jPressed = true; return;
      }
      if (!s._go) {
        const ph = (((t - s._off - 0.87) % 2.856) + 2.856) % 2.856;
        hold(i, v.cx < 195 ? 1 : v.cx > 215 ? -1 : 0);
        if (v.onGround && near(v, 190, 220) && ph < 0.05) s._go = 1; else return;
      }
      const sn = Math.sin(1.2 * t), cs = Math.cos(1.2 * t);
      if (!s._leg1) {
        if (v.onGround && near(v, 800, 880)) { hold(i, v.cx < 830 ? 1 : v.cx > 850 ? -1 : 0); if (sn >= 0.85 && cs > 0) s._leg1 = 1; else return; }
      }
      if (s._leg1 && !s._leg2) {
        if (v.onGround && v.cx >= 1150) { s._sh = 1; hold(i, 0); if (sn < -0.15 && cs < 0) s._leg2 = 1; return; }
        if (s._sh) { hold(i, 0); return; }
      }
      hold(i, 1);
      jumpAt(v, i, [185, 230], [340, 460], [600, 640], [875, 905], [1200, 1225], [1420, 1460], [1680, 1715], [2135, 2170]);
      if (!v.onGround && v.vy > 0 && v.cx > 2180 && v.cy > 540) i.jPressed = true; // wings: second jump over the basin
    },
    // 15 Thread: hop the islands (the belt one keeps full speed in the air), jump the foot-height fake exit, wait for the elevator at
    // the bottom, ride up, wall-climb the grip wall and step off left onto the top floor once the feet clear it, then run left:
    // falling platforms are chained, the saw is hopped when it is about to hit.
    (v, i, s) => {
      const t = clock(s), e = v.movers[0];
      i.j = true;
      if (v.riding) { if (e.y <= 740) s._up = 1; hold(i, s._up ? 1 : 0); return; }
      if (v.cy > 1000) {
        if (v.onGround && v.cx > 1500) {
          hold(i, v.cx < 1520 ? 1 : v.cx > 1545 ? -1 : 0);
          if (near(v, 1515, 1550) && e.y >= 1130) { hold(i, 1); i.jPressed = true; }
          return;
        }
        if (!v.onGround && v.cx > 1500) { hold(i, 1); return; }
        hold(i, 1); jumpAt(v, i, [270, 290], [480, 530], [740, 760], [975, 1015], [1190, 1240]); return;
      }
      if (s._up && !s._topped) { // off the elevator (its turnaround drops the rider for a frame), onto the ledge, up the wall
        if (v.onGround && v.cy < 200) s._topped = 1;
        else {
          if (s._fin && (v.onGround || v.wall)) s._fin = 0; // the committed jump fell short: climb again
          if (s._fin) { hold(i, -1); return; } // committed: this wall jump, held left, carries over the top floor
          hold(i, 1); if (v.onGround) i.jPressed = true;
          if (!v.onGround && v.wall === 1) { i.jPressed = true; if (v.cy <= 290) s._fin = 1; }
          return;
        }
      }
      hold(i, -1);
      if (!s._top) { // wait on the floor edge until the saw is at its left end heading right
        if (v.onGround && near(v, 1110, 1160)) { hold(i, v.cx > 1150 ? -1 : v.cx < 1120 ? 1 : 0); if (sawX(t, SAW14) < 400 && Math.sin(1.2 * t) > 0) s._top = 1; else return; }
        else if (v.onGround && v.cx > 1160) return;
      }
      jumpAt(v, i, [1110, 1150], [870, 975]);
      if (v.onGround && near(v, 340, 800) && sawHit(t, SAW14, v)) i.jPressed = true;
    },
  ].map(f => (v, i, s) => { K = v.tempo || 1; return f(v, i, s); });
})(typeof window !== 'undefined' ? window : globalThis);
