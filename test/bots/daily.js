// Bots for the Daily Trap templates (same order as DAILY.TEMPLATES).
(function (root) {
  'use strict';
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const clock = s => (s._n = (s._n || 0) + 1) / 120; // seconds since the attempt started (one bot call per 120 Hz step)
  const wallClimb = (v, i, side) => { if (!v.onGround && v.wall === side) i.jPressed = true; };
  // stand still just before x0 until open(t); once open, commit (s[key]) and run right.
  const gate = (v, i, s, key, x0, open) => {
    if (s[key]) return true;
    if (v.cx < x0 - 28) { hold(i, 1); return false; }
    if (v.cx > x0 + 20) { hold(i, -1); return false; }
    if (open(s._n / 120)) { s[key] = 1; hold(i, 1); return true; }
    hold(i, 0); return false;
  };
  // true when the hero path(u) = [x, y] never meets the moving circle obs(t + u) = [x, y, r] during the next dur seconds
  const clear = (t, dur, path, obs) => { for (let u = 0; u <= dur; u += 1 / 120) { const [px, py] = path(u), [ox, oy, r] = obs(t + u); const dx = Math.max(0, Math.abs(ox - px) - 10), dy = Math.max(0, Math.abs(oy - py) - 10); if (dx * dx + dy * dy < r * r) return false; } return true; };
  const jumpPath = cx => u => [cx + 330 * u, 507 - (u < 0.69 ? Math.max(0, 820 * u - 1200 * u * u) : 0)];
  const runPath = cx => u => [cx + 330 * Math.max(0, u - 0.04), 507];
  const SAW1 = t => [420 + 160 * (1 - Math.cos(t * 3)) / 2, 500, 30]; // saw at 10: patrols 10.5..14.5 at floor height
  const SAW5 = t => [740 + 160 * (1 - Math.cos(t * 3)) / 2, 500, 30]; // saw at 18: patrols 18.5..22.5 at floor height (r 22 + margin)
  const BALL6 = t => { const a = 1.1 * Math.sin(t * 2.2); return [660 + 160 * Math.sin(a), 340 + 160 * Math.cos(a), 34]; }; // pivot (16.5, 8.5)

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
    // (timed: wait short of the patrol until a running jump from here never meets the saw, so it works from any arrival time)
    (v, i, s) => {
      const t = clock(s); i.j = true;
      if (!s._s1) {
        if (v.cx < 330) { hold(i, 1); return; }
        if (v.onGround && v.cx <= 385 && clear(t, 0.85, jumpPath(v.cx), SAW1)) { s._s1 = 1; hold(i, 1); i.jPressed = true; return; }
        hold(i, v.cx > 372 ? -1 : v.cx < 352 ? 1 : 0); return;
      }
      hold(i, 1); jumpAt(v, i, [600, 612], [855, 870]);
      if (v.onGround && v.cx > 1090 && v.bullets.some(b => b.vx < 0 && b.x > v.cx && b.x - v.cx < 150)) i.jPressed = true;
    },
    // Fall guy: run the falling bridge, gravity flips at 18, ceiling spikes 25-26, flips back at 29 (ceiling row 1)
    (v, i) => { hold(i, 1); jumpAt(v, i, [255, 270], [945, 962]); },
    // Rizz check: ad drops ahead (keep running), crusher at 15 (keep running), pit 18-19, fake door 25, spike 27
    (v, i) => { hold(i, 1); jumpAt(v, i, [675, 690], [930, 945]); },
    // Belt and suspenders: belt-boosted hop over the pit, bounce before the saw belt until a full jump clears the saw
    // and lands ahead of it, then buffered jumps: over the hidden spike + trapdoor, then over the fake portal into the wall.
    (v, i, s) => {
      const t = clock(s); i.j = true;
      if (v.cx < 560) { hold(i, 1); jumpAt(v, i, [330, 375]); return; }
      if (!s._saw) { // wait on solid floor at ~600, then a short run-up so the jump leaves at full speed from ~640
        if (s._go) { hold(i, 1); if (v.onGround && v.cx >= 636) { s._saw = 1; i.jPressed = true; } return; }
        if (v.onGround && near(v, 585, 615) && Math.abs(v.vx) < 60 && clear(t + 0.15, 0.8, jumpPath(640), SAW5) && SAW5(t + 0.87)[0] < 640 + 185) { s._go = 1; hold(i, 1); return; }
        hold(i, v.cx > 612 ? -1 : v.cx < 588 ? 1 : 0); return;
      }
      hold(i, 1);
      if (near(v, 845, 885) || near(v, 1050, 1125)) i.jPressed = true; // buffered: fires the frame the hero lands
    },
    // Lights out: hop the hidden spikes (fly over at ty 10, they never pop), wait at 530 for a clean ball window, sprint
    // past the crusher, wall-climb the grip pillar, jump off its top (walking off drops you onto the fake portal).
    (v, i, s) => {
      const t = clock(s); i.j = true;
      if (v.cx < 500) { hold(i, 1); jumpAt(v, i, [250, 265]); return; }
      if (!gate(v, i, s, '_ball', 530, t => clear(t, 0.9, runPath(530), BALL6))) return;
      hold(i, 1); jumpAt(v, i, [925, 950]); wallClimb(v, i, 1);
      if (v.cy < 380 && v.cx > 955) i.jPressed = true;
    },
    // Upside down and inverted: inverted hold after the I zone; floor bullets from the right cannon are hopped (running
    // when the landing is solid, in place otherwise); pit jumps wait out a bullet that would meet the landing; the troll
    // portal at 27 flips the route back to the marker at 3.
    (v, i, s) => {
      i.j = true;
      const inv = s.z && s.z[396] ? -1 : 1, go = x => hold(i, Math.sign(x) * inv);
      if (!s._back && v.onGround && v.cx > 1080) s._back = 1;
      const d = s._back ? -1 : 1;
      const wins = d > 0 ? [[190, 265], [550, 615], [790, 885]] : [[975, 1050], [733, 800], [375, 450]];
      const bad = d > 0 ? [[40, 150], [402, 508], [733, 748], [1000, 1300]] : [[1092, 1198], [852, 958], [492, 598]]; // a running jump from here lands in a pit (or past the cannon)
      const inW = wins.some(([a, b]) => near(v, a, b)), inBad = bad.some(([a, b]) => near(v, a, b));
      const D = Math.min(9e9, ...v.bullets.filter(b => b.x > v.cx).map(b => b.x - v.cx)); // nearest bullet on the right: ahead going right, catching up going left
      if (!v.onGround) { go(s._hop ? 0 : d); return; }
      s._hop = 0;
      const park = () => { const x = s._px || (s._px = v.cx); go(Math.abs(v.cx - x) > 15 ? x - v.cx : 0); };
      const hop = () => { s._hop = 1; i.jPressed = true; park(); };
      const run = () => { s._px = 0; go(d); };
      if (d > 0) {
        if (inW && !(D >= 440 && D <= 600)) { run(); i.jPressed = true; return; }
        if (D <= 150 && !inBad && !inW) { run(); i.jPressed = true; return; }
        if (D <= 130) { if (D >= 35 && D <= 90) hop(); else park(); return; }
      } else {
        if (inW && !(D >= 38 && D <= 91)) { run(); i.jPressed = true; return; }
        if (D <= 130) { if (D <= 90) hop(); else park(); return; }
      }
      if (inW) { park(); return; }
      run();
    },
  ];
  // Two-screen dailies: template A's bot until the seam, then template B's bot with the world shifted back 30 tiles, its
  // own scratch (clock synced to the attempt) and the level's zone memory remapped to B's 32-column keys.
  const SEAM_PX = 31 * 40, SHIFT = 30 * 40;
  root.BOTS.dailyPair = ([a, b]) => {
    const A = root.BOTS.daily[a], B = root.BOTS.daily[b];
    return (v, i, s) => {
      s._steps = (s._steps || 0) + 1;
      if (!s._inB && v.cx < SEAM_PX + 8) { A(v, i, s); return; }
      if (!s._inB) { s._inB = 1; s._bs = { _n: s._steps - 1 }; }
      const sb = s._bs, sh = o => ({ ...o, x: o.x - SHIFT });
      if (s.z) { sb.z = {}; for (const k in s.z) { const y = Math.floor(k / 62), x = (k % 62) - 30; if (x >= 0) sb.z[y * 32 + x] = s.z[k]; } }
      B({ ...v, cx: v.cx - SHIFT, tx: v.tx - 30, hazards: v.hazards.filter(h => h.tile >= SEAM_PX / 40 - 1).map(sh), bullets: v.bullets.map(sh), movers: v.movers.map(sh), blocks: v.blocks.map(sh) }, i, sb);
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
