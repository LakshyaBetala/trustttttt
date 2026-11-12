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
    // 3 Cannon fodder: floor shots. Hop a close one in place; take each fixed jump only when its arc meets no shot.
    (v, i, s) => {
      const K = v.tempo || 1; i.j = true;
      if (!v.onGround) { hold(i, s._hop ? 0 : 1); return; }
      s._hop = 0;
      const arcHit = () => v.bullets.some(b => { for (let u = 0; u <= 0.75; u += 1 / 60) { const bx = b.x + b.vx * K * u, hx = v.cx + 330 * u, hy = 507 - (u < 0.69 ? Math.max(0, 820 * u - 1200 * u * u) : 0); if (Math.abs(bx - hx) < 28 && Math.abs(b.y - hy) < 28) return true; } return false; });
      const close = v.bullets.some(b => b.vx < 0 && b.x > v.cx && b.x - v.cx < 40 + 160 * K);
      const win = [[255, 275], [495, 525], [765, 785]].some(([a, c]) => near(v, a, c));
      if (win && !arcHit()) { toEnd(v, i); i.jPressed = true; return; }
      if (close) { s._hop = 1; hold(i, 0); i.jPressed = true; return; }
      if (win) { hold(i, 0); return; }
      toEnd(v, i);
    },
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
    // 8 "Escape arc": bottom → never stop long (the floor behind goes), hop the spikes; at the saw lane jump only when the
    // whole arc (and the run after it) clears the saw, else wait a beat. Spring (jump held), steer left over the middle
    // floor; hop the lava pit and the fake exit; single grip wall up, then right onto the top floor. Top → with the laser
    // behind: hop the spikes; upside down (hands swapped too) hop the ceiling spikes; three scaffold gaps, the last full
    // jump goes into the floating portal.
    (v, i, s) => {
      s.n = (s.n || 0) + 1;
      const K = v.tempo || 1, go = dir => hold(i, dir * (v.inv ? -1 : 1));
      i.j = true;
      if (!s.up) { // bottom floor
        if (v.vy < -900) { s.up = 1; go(-1); return; } // the spring fired
        go(1);
        if (near(v, 520, 630) && v.onGround) { // the saw reaches 618: jump from 560–590 only if the arc clears it
          const sawX = t => 640 + 80 * (1 - Math.cos(t * 2.6)), t0 = (s.n - 1) / 120 * K;
          let clear = v.cx >= 560 && v.cx <= 590;
          for (let u = 0, x = v.cx, vx = v.vx; clear && u <= 0.9; u += 1 / 120) { // the jump from here, and the run after landing
            vx = Math.min(330, vx + 2600 / 120); x += vx / 120;
            if (Math.abs(sawX(t0 + u * K) - x) < 44 && Math.max(0, 820 * u - 1200 * u * u) < 50) clear = false;
          }
          if (clear) i.jPressed = true; else if (v.cx >= 560) go(v.cx > 580 ? -1 : 0);
          return;
        }
        jumpAt(v, i, [300, 330], [870, 900]); return;
      }
      if (v.onGround && v.cy < 700) s.top = 1;
      if (!s.top) { // middle floor (leftwards), then up the grip wall and right onto the top floor
        if (v.cy < 660) { go(1); return; }
        go(-1);
        if (v.cx < 200) { jumpAt(v, i, [0, 160]); wallClimb(v, i, -1); return; }
        jumpAt(v, i, [900, 945], [555, 600]); return;
      }
      go(1); // top floor and the scaffold
      if (v.inv) { jumpAt(v, i, [760, 840]); return; } // upside down: hop the ceiling spikes
      jumpAt(v, i, [360, 400], [1435, 1470], [1715, 1755], [2035, 2070]);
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
      const d = s.inv || v.inv ? -1 : 1, go = dir => hold(i, dir * d); // hands flipped: timed or for good
      const K = v.tempo || 1, beam = (cx, dt) => cx + 147 * Math.tan(0.5 * Math.sin(((s.n - 1) / 120 + dt) * K)); // beam x at hero height (hazard time)
      const clear = (cx, x0, x1, dur) => { for (let k = 0; k <= dur; k += 0.05) { const b = beam(cx, k); if (b > x0 && b < x1) return false; } return true; };
      if (s.t) { go(v.cx > 110 ? -1 : 1); return; }
      if (v.cy < 125 && v.cx > 1100) { go(-1); return; }
      if (v.cx > 1150) { go(1); jumpAt(v, i, [1150, 1195]); wallClimb(v, i, 1); return; }
      const wait = (a, b, cx, x0, x1, dur) => near(v, a, b) && !clear(cx, x0, x1, dur);
      if (wait(0, 170, 420, 300, 440, 0.8) || wait(390, 415, 420, 400, 540, 0.4) || wait(845, 870, 980, 870, 1000, 0.5) || wait(950, 975, 980, 960, 1100, 0.45)) { go(0); return; }
      go(1); jumpAt(v, i, [600, 625]);
    },
    // 13 "Glass doors": bottom → a lit glass door blocks; the step a door releases us is the step the glass went dark
    // (dark 1.245 s, lit 1.611 s, period 2.856 s). Door one blocks or not; door two always blocks when door one did not
    // (13 tiles apart); once the phase is known the second door is hopped. Wait before the pit for a phase that lands on
    // the pane while lit, jump straight off it. Run the flag, hop onto the elevator as it comes down, ride up, ping-pong
    // up the two grip walls, bail left onto floor two. Belt → jump the lava; camera: wait at the mouth until a full dash
    // never meets the beam (it vanishes under the roof block for |angle| < 0.46), run the bridge, jump the gap; ping-pong
    // up shaft two; wings; double jump the basin; climb out; hop the spikes, hop the fake exit; real exit far right.
    (v, i, s) => {
      s.n = (s.n || 0) + 1;
      const m = v.movers[0], mUp = s.my !== undefined && m.y < s.my; s.my = m.y;
      const dashSafe = () => { // a run left from here (accelerating from rest) past x 640 never comes within 48 px of the beam
        for (let k = 0; k <= 1.1; k += 1 / 120) {
          const hx = v.cx - (k < 0.0786 ? 2100 * k * k : 330 * k - 13), ang = 0.6 * Math.sin(((s.n - 1) / 120 + k) * 2.5 * (v.tempo || 1));
          if (hx < 640) return true;
          if (Math.abs(ang) > 0.46 && Math.abs(780 + 180 * Math.tan(ang) - hx) < 48) return false;
        }
        return true;
      };
      const pingPong = (bailAt, bailDir) => { // climb between two grip walls, leave toward bailDir once high enough
        if (v.cy < bailAt) { hold(i, bailDir); return; }
        if (v.wall) { s.lw = v.wall; i.jPressed = true; }
        hold(i, s.lw ? -s.lw : -bailDir);
      };
      if (v.cy > 950 && v.cx < 1600) { // bottom corridor
        if (s.off === undefined) {
          hold(i, 1);
          if (v.onGround && v.vx === 0 && near(v, 265, 269)) s.b1 = 1;
          if ((s.b1 && v.cx > 272) || v.cx > 792) s.off = s.n;
          return;
        }
        const ph = ((s.n - s.off) / 120) % 2.856;
        if (near(v, 900, 960) && v.onGround && !(ph > 0.67 && ph < 1.9)) { hold(i, 0); return; }
        hold(i, 1); jumpAt(v, i, [700, 720], [945, 960], [1140, 1200]); return;
      }
      if (v.cx >= 1600 && v.cy > 400) { // shaft one: hop onto the elevator as it comes down, ride, climb, bail left
        if (v.riding) { s.rode = 1; hold(i, m.y > 1045 ? 0 : 1); if (m.y <= 1045) i.jPressed = true; return; }
        if (!s.rode) { hold(i, 1); if (v.onGround && v.cx > 1680 && m.y > 1130 && !mUp) i.jPressed = true; return; }
        pingPong(640, -1); return;
      }
      if (v.cy > 400) { // middle corridor (leftwards)
        if (v.cx < 230) { hold(i, -1); jumpAt(v, i, [0, 230]); wallClimb(v, i, -1); return; }
        if (near(v, 950, 985) && v.onGround && !dashSafe()) { hold(i, 0); return; }
        hold(i, -1); jumpAt(v, i, [1300, 1340], [570, 600]); return;
      }
      if (v.cx < 300) { // shaft two: the right wall only grips above y 480, so single-wall climb below that
        if (v.cy > 520) { hold(i, -1); wallClimb(v, i, -1); return; }
        pingPong(170, 1); return;
      }
      hold(i, 1); jumpAt(v, i, [640, 666], [1210, 1240], [1400, 1425], [1620, 1665]); // top corridor
      if (!v.onGround && v.vy > -60 && near(v, 700, 950) && !s.dj) { i.jPressed = true; s.dj = 1; }
      if (v.onGround) s.dj = 0;
    },
    // 14 "The long way round": the same doors/pane routine as 13, hop the fake exit into the drop shaft, basement: wings,
    // double jump the lake, run the crumble, elevator + two-wall climb, bail left; middle: belt → jump the lava, timed dash
    // under the camera roof over the crumble, climb shaft two (single wall below y 480, then ping-pong) and leave from the
    // right wall while low; top-right: never hold jump (cannon along the ceiling), one short hop over the spikes.
    (v, i, s) => {
      s.n = (s.n || 0) + 1;
      const m = v.movers[0], mUp = s.my !== undefined && m.y < s.my; s.my = m.y;
      const dashSafe = () => { // a run left from here (accelerating from rest) past x 1960 never comes within 48 px of the beam
        for (let k = 0; k <= 1.1; k += 1 / 120) {
          const hx = v.cx - (k < 0.0786 ? 2100 * k * k : 330 * k - 13), ang = 0.6 * Math.sin(((s.n - 1) / 120 + k) * 2.5 * (v.tempo || 1));
          if (hx < 1960) return true;
          if (Math.abs(ang) > 0.46 && Math.abs(2100 + 180 * Math.tan(ang) - hx) < 48) return false;
        }
        return true;
      };
      if (v.cy < 400 && v.cx < 1780) { // top-left corridor and the drop shaft
        if (s.off === undefined) {
          hold(i, 1);
          if (v.onGround && v.vx === 0 && near(v, 265, 269)) s.b1 = 1;
          if ((s.b1 && v.cx > 272) || v.cx > 792) s.off = s.n;
          return;
        }
        const ph = ((s.n - s.off) / 120) % 2.856;
        if (near(v, 900, 960) && v.onGround && !(ph > 0.67 && ph < 1.9)) { hold(i, 0); return; }
        hold(i, 1); jumpAt(v, i, [700, 720], [945, 960], [1140, 1200], [1400, 1425]); return;
      }
      if (v.cx < 1780 && v.cy < 950) { hold(i, 1); i.j = false; return; } // falling down the drop shaft
      if (v.cy > 950 && v.cx < 2720) { // basement
        hold(i, 1); jumpAt(v, i, [2040, 2066]);
        if (!v.onGround && v.vy > -60 && near(v, 2100, 2350) && !s.dj) { i.jPressed = true; s.dj = 1; }
        if (v.onGround) s.dj = 0;
        return;
      }
      if (v.cx >= 2720 && v.cy > 400) { // shaft one: hop onto the elevator as it comes down, ride, ping-pong up, bail left
        if (v.riding) { s.rode = 1; hold(i, m.y > 1045 ? 0 : 1); if (m.y <= 1045) i.jPressed = true; return; }
        if (!s.rode) { hold(i, 1); if (v.onGround && v.cx > 2800 && m.y > 1130 && !mUp) i.jPressed = true; return; }
        if (v.cy < 640) { hold(i, -1); return; }
        if (v.wall) { s.lw = v.wall; i.jPressed = true; }
        hold(i, s.lw ? -s.lw : 1); return;
      }
      if (v.cy > 400 && v.cx >= 1900) { // middle corridor (leftwards)
        if (near(v, 2260, 2300) && v.onGround && !dashSafe()) { hold(i, 0); return; }
        hold(i, -1); jumpAt(v, i, [2533, 2573]); return;
      }
      if (v.cx < 1940) { // shaft two: the right wall grips only above y 480; leave from the right wall while low
        if (v.cy > 520) { hold(i, -1); jumpAt(v, i, [0, 1900]); wallClimb(v, i, -1); return; }
        if (v.cy < 210 && v.cx > 1880) { hold(i, 1); i.j = false; return; }
        if (v.wall) { s.lw2 = v.wall; i.jPressed = true; }
        hold(i, s.lw2 ? -s.lw2 : -1); return;
      }
      hold(i, 1); if (v.onGround && near(v, 2165, 2195) && !s.hop) { i.jPressed = true; s.hop = s.n; } // top-right: one medium hop
      i.j = !!s.hop && s.n - s.hop < 10; // jump held 10 frames: ~95 px high, under the cannon line, ~160 px long
    },
    // 15: camera (deterministic beam, like 12) → wait at x≈485 until the ball is leaving its left extreme, full jump the
    // pit → ride the belt off onto plain floor, full jump the saw, never stop under the icicles → let a bullet pass,
    // climb the wall, troll portal → gravity flips: walk the ceiling home, hopping the two spike strips.
    (v, i, s) => {
      s.n = (s.n || 0) + 1;
      const d = s.inv || v.inv ? -1 : 1, go = dir => hold(i, dir * d); // hands flipped: timed (2.2 s) on the escape
      const beam = dt => 220 + 187 * Math.tan(0.35 * Math.sin(((s.n - 1) / 120 + dt) * (v.tempo || 1))); // cam beam x at hero height (hazard time)
      const clear = (x0, x1, dur) => { for (let k = 0; k <= dur; k += 0.05) { const b = beam(k); if (b > x0 && b < x1) return false; } return true; };
      if (s.t) { go(v.cx > 112 ? -1 : 1); jumpAt(v, i, [945, 975], [465, 490]); return; }
      const bub = (v.bubbles || []).find(q => v.cx > q.x - 18 && v.cx < q.x + q.w + 18); // the narrator's words: never stand under one
      if (bub && v.onGround && v.cy > 300) { go(v.cx < 120 ? 1 : -1); i.j = false; s.go = 0; return; } // step back the way you came
      const zap = v.hazards.filter(h => h.type === 'beam' && h.ex !== undefined); // his eye lasers: on you = step away, either side of you = stand still
      if (zap.length && v.onGround && v.cy > 300) { if (zap.some(h => Math.abs(h.ex - v.cx) < 40)) { go(v.cx < 120 ? 1 : -1); i.j = false; s.go = 0; return; } if (zap.some(h => Math.abs(h.ex - v.cx) < 115)) { go(0); return; } }
      if (v.cy < 125 && v.cx > 1100) { go(-1); return; }
      if (v.cx > 1150) { go(1); jumpAt(v, i, [1150, 1195]); wallClimb(v, i, 1); return; }
      const ball = v.hazards.find(h => h.type === 'ball'), bx = ball.x, pb = s.pb === undefined ? bx : s.pb; s.pb = bx;
      if (near(v, 0, 160) && !clear(120, 240, 0.5)) { go(0); return; }          // mouth of the cone
      if (near(v, 205, 230) && !clear(200, 320, 0.4)) { go(0); return; }        // under the hide block
      if (near(v, 470, 500) && v.onGround && !(bx < 400 && bx >= pb)) { go(0); return; } // ball still swinging over the pit
      // stop fully before the wall (the climb timing must not depend on arrival speed), go as a shot reaches the wall
      if (near(v, 1100, 1135) && v.onGround && !s.go) { if (Math.abs(v.vx) < 5 && v.bullets.some(b => b.x > 1060 && b.x < 1100)) s.go = 1; else { go(0); return; } } // a fresh shot just left the cannon: it passes before we reach its height
      go(1); jumpAt(v, i, [470, 500], [776, 795]);
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
