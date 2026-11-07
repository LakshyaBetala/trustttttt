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
      // 8 Touch grass (lava run). Bottom lane: hop the belt pit, run the crumble, hop onto the step and wait there (shots pass
      // under it) until a shot smashes into the step, then go: the next shot meets you mid-bridge, one jump clears it and lands
      // on the landing. Stop at the landing's far edge (past the checkpoint: its icicle falls behind you), walk onto the lift
      // while it is low, ride. Top lane: never stop, jump the pit off the belt and the crumble gap, wait at the edge until no
      // furnace shot is close, drop. Furnace: right, right, left (from a standstill, once no shot is about to cross), right.
      i.j = true;
      const m = v.movers[0], down = s.my !== undefined && m.y > s.my; s.my = m.y;
      const shot = (y, x0, x1) => v.bullets.some(b => Math.abs(b.y - y) < 20 && b.x > x0 && b.x < x1);
      if (v.riding) s.up = 1;
      if (!s.up) {
        if (v.cx < 850) { hold(i, 1); jumpAt(v, i, [360, 385], [700, 735]); return; }
        if (!s.go) {
          const b = shot(660, 1000, 1080);
          if (s.near && !b) s.go = 1; s.near = b;
          if (!s.go) { hold(i, v.cx < 960 ? 1 : 0); return; }
        }
        if (v.cx < 1380) { hold(i, 1); jumpAt(v, i, [1155, 1190]); return; }
        if (!s.board && v.onGround && ((down && m.y >= 615) || (!down && m.y >= 685))) s.board = 1;
        hold(i, v.cx < 1450 || s.board ? 1 : 0); return;
      }
      if (v.cx < 3000 || (v.cy < 400 && !s.drop)) { // the lift, the top lane, then the edge
        hold(i, 1);
        if (v.riding) return;
        if (v.cx < 3000) { jumpAt(v, i, [2030, 2065], [2700, 2745]); return; }
        hold(i, v.cx < 3040 ? 1 : 0); if (v.onGround && v.cx >= 3040 && !shot(380, 3040, 3450)) s.drop = 1; return;
      }
      if (v.onGround && v.cx > 3120) s.lv = v.cy > 600 ? 0 : v.cy > 500 ? 1 : v.cy > 400 ? 2 : v.cy > 280 ? 3 : 4; // furnace: floor, ledges A–D
      const lv = s.lv || 0;
      if (lv === 2) { // B → C: stop, then jump left from a standstill once no shot is about to cross
        if (!v.onGround) { hold(i, -1); return; }
        const go = v.vx <= 0 && !shot(380, v.cx - 40, v.cx + 200);
        hold(i, go ? -1 : 0); if (go) i.jPressed = true; return;
      }
      hold(i, 1);
      if (lv === 0) jumpAt(v, i, [3295, 3335]);
      else if (lv === 1) jumpAt(v, i, [3500, 3540]);
      else if (lv === 3 && v.onGround && v.vx >= 0) i.jPressed = true; // C → D (then walk into the exit on D)
    },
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
      // escape left under the ball: stand 150 px before its pivot (solid ground in every variant) until the whole run +
      // spike jump (from ~595) misses the predicted swing
      if (!s.go2) {
        const bl = (s.hz || []).find(h => h.spec.type === 'ball'), K = v.tempo || 1, wx = bl ? bl.spec.x * 40 + 150 : 740;
        if (v.cx > wx + 10) { hold(i, -1); return; }
        const clearPath = () => {
          if (!bl) return true; const h = bl.spec, t0 = (h.phase || 0) + s.ht - h.t0, uj = (v.cx - 595) / 330;
          for (let u = 0; u <= 1.7; u += 1 / 60) {
            const x = v.cx - 330 * u, w = u - uj, y = 507 - (w > 0 && w < 0.69 ? Math.max(0, 820 * w - 1200 * w * w) : 0);
            const an = (h.amp || 1.1) * Math.sin((t0 + u * K) * h.speed), bx = h.x * 40 + Math.sin(an) * h.len, by = h.y * 40 + Math.cos(an) * h.len;
            if (Math.hypot(bx - x, by - y) < 64) return false; // box vs ball + a standing start
          }
          return true;
        };
        if (v.onGround && Math.abs(v.vx) < 30 && clearPath()) s.go2 = 1; else { hold(i, v.cx < wx - 20 ? 1 : 0); return; }
      }
      hold(i, -1); jumpAt(v, i, [585, 600]);
    },
    (v, i) => { hold(i, 1); jumpAt(v, i, [525, 550]); },
    (v, i, s) => {
      // Phase 2 (after the troll portal): walk the ceiling back to spawn, hopping the two spike pairs.
      if (s.t) { hold(i, s.inv || v.inv ? 1 : -1); jumpAt(v, i, [740, 765], [300, 325]); return; } // hands flipped: timed or for good
      // Phase 1: the floor under each shade block (cx 423..501 and 779..857) is never lit. Beam A lights 253..409 while
      // a < 0.245 and 501..641 while a > 0.611; beam B lights 639..779 while a < -0.611 and 857..1188 while a > -0.245.
      // Pocket to pocket takes ~1 s, so leave A only when both beams are at least that far from those arcs.
      const [A, B] = s.cam || [];
      const wait = (x0, x1, ok) => { if (near(v, x0, x1) && !ok) { hold(i, 0); return true; } return false; };
      const aOk = A && A.a < 0.45 && A.da < 0, bOk = B && (B.da > 0 ? B.a > -0.55 : B.a > 0.1);
      if (A && (wait(180, 215, A.a > 0.4 && A.da > 0) || wait(440, 470, aOk && bOk) || wait(790, 820, B.a < -0.3 && B.da < 0))) return;
      hold(i, 1); jumpAt(v, i, [520, 545]);
    },
    (v, i, s) => {
      // Three screens. The window clock is global (never reset per attempt), so the phase is sensed at the glass door:
      // if the door blocks us, it opens exactly when the circuit goes dark (t0 = now - 31 steps of crossing); if we walk
      // straight through, dark started 27..149 steps ago (estimate 88). The bridge is lit from t0+149 to t0+342: wait on
      // the ledge so the hop lands around t0+245, jump straight off the glass, hop the fake exit, run the crumble, then
      // wait in the bridge's shade (the beam cannot reach left of x=2500) until the beam swings into the shade block: that
      // blinds it for 2.1 s, enough to clear the bridge and the floor beyond.
      s.n = (s.n || 0) + 1;
      const [A] = s.cam || [];
      i.j = true;
      if (v.cx < 700) { if (v.onGround && v.vx === 0 && near(v, 615, 632)) s.blk = 1; hold(i, 1); return; }
      if (!s.t0) s.t0 = s.n - (s.blk ? 31 : 88);
      if (near(v, 700, 770) && s.n < s.t0 + 130) { hold(i, 0); return; }
      if (near(v, 2400, 2440) && !(A.a < -0.165 && A.da < 0)) { hold(i, 0); return; }
      hold(i, 1);
      jumpAt(v, i, [775, 800], [1270, 1290], [2135, 2160], [3200, 3225]);
      if (near(v, 950, 1060)) i.jPressed = true;
    },
    (v, i, s) => {
      // Zig-zag. Bottom: hop the plateau, take the wings, jump the basin and double-jump once back at plateau height,
      // wait on the ledge until the lift is coming down to floor level, walk onto it. Up: jump to the shaft wall near the
      // lift's top, wall-jump up it, then bounce between it and the grip pillar (chimney), and from the shaft wall above
      // the pillar's top jump left over it onto the top floor. Top: hop the fake exit, run the crumble, hop the step
      // block, hop the lava pocket in the belt.
      const m = v.movers[0];
      i.j = true;
      if (s.top) { hold(i, -1); jumpAt(v, i, [2365, 2400], [2110, 2130], [1430, 1450], [900, 920]); return; }
      if (s.cl) {
        // shaft-wall contacts come ~200 px apart, so one lands at or above floor level: jump left over the pillar from
        // there (or, if a bounce landed on the pillar top, walk left and jump off it: the first s.top window)
        if ((v.wall === 1 && v.cy <= 600) || (v.onGround && v.cy < 540)) { s.top = 1; hold(i, -1); if (v.wall) i.jPressed = true; return; }
        if (v.wall) { i.jPressed = true; s.dir = v.cy < 780 ? -v.wall : 1; }
        if (v.onGround) i.jPressed = true; // dropped to the shaft floor: hop back onto the wall
        hold(i, s.dir || 1); return;
      }
      if (v.riding) { hold(i, v.cx < 2330 ? 1 : 0); if (m.y <= 1010) { s.cl = 1; hold(i, 1); i.jPressed = true; } return; }
      if (near(v, 2075, 2107)) {
        const down = m.y > (s.ly || 0); s.ly = m.y;
        if (!(m.y >= 1250 && (down || m.y >= 1272))) { hold(i, 0); return; }
      }
      hold(i, 1); jumpAt(v, i, [445, 462], [925, 945]);
      if (!s.dj && !v.onGround && near(v, 1000, 1300) && v.cy > 1120) { s.dj = 1; i.jPressed = true; }
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
