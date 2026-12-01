// Bots for everything www/climb.js adds to the worlds: the tower climber (one tower per world) and the nine prop levels.
// Loaded after the world bots, it re-lists each world's bots in the order the levels now have.
(function (root) {
  'use strict';
  const T = 40;
  // The tower climber walks the tower's own list of ledges: jumps each gap from near the edge (from the last few pixels when the
  // gap is three tiles), hops a sweeper bar or a roller that is in its way, and lets a piston punch and fall asleep before it runs
  // past. A fall just puts it on a lower ledge (or the floor), and it carries on from there.
  root.towerBot = C => (v, input, s) => {
    const st = s.tb || (s.tb = { at: -1, runUp: true }); // per attempt
    input.l = input.r = input.j = false;
    if (v.onGround) st.at = C.steps.findIndex(q => q.row === Math.round((v.cy + 13) / T)); // every ledge (and its bridge) has a row of its own
    const at = st.at, last = C.steps.length - 1, next = C.steps[Math.min(at + 1, last)], cur = at >= 0 ? C.steps[at] : null;
    // a breather on solid ground after every fall, a different length each time: a climb-fall-climb loop cannot fall into step with a sweeper
    if (v.onGround) { if (st.seen !== undefined && at < st.seen) { st.falls = (st.falls || 0) + 1; st.wait = (st.falls % 6) * 20; } st.seen = at; if (st.wait > 0 && !(cur && cur.crumble)) { st.wait--; return; } }
    if (at === last) { const px = (next.x + (next.w > 2 ? 1.5 : 0.5)) * T; input.r = v.cx < px - 4; input.l = v.cx > px + 4; return; } // on the top ledge: walk into the portal
    if (at < 0 && v.onGround && !st.runUp) { if (v.cx > 150) { input.l = true; return; } st.runUp = true; } // fell to the floor: back to the left wall for the run-up
    if (at >= 0) st.runUp = false;
    const tx = (next.x + next.w / 2) * T, d = tx > v.cx ? 1 : -1;
    if (v.onGround) {
      const edge = cur ? (d > 0 ? (cur.x + cur.w) * T : cur.x * T) : (d > 0 ? next.x * T - 2 * T : 0), wide = Math.abs((d > 0 ? next.x * T : (next.x + next.w) * T) - edge) > 2.5 * T;
      const df = cur && v.hazards.find(h => h.type === 'fan' && Math.abs(h.x - (d > 0 ? (cur.x + cur.w) * T : cur.x * T)) < 2.5 * T && Math.abs(h.y + 7 * T - (cur.row - 0.5) * T) < 2 * T); // a downdraft over this jump
      if (df) { if (!df.live && df.u > 1.45) st.go = 1; if (df.live) st.go = 0; if (!st.go) { const back = d > 0 ? cur.x * T + 12 : (cur.x + cur.w) * T - 12; input.r = v.cx < back - 4; input.l = v.cx > back + 4; return; } } else st.go = 0;
      const pis = v.hazards.find(h => h.pop && !h.rest && Math.abs(h.y - v.cy) < 34 && (h.home - v.cx) * d > 0); // an armed (or punching) piston ahead on this floor:
      if (pis) { const spot = pis.home - d * 2.5 * T; input.r = v.cx < spot - 5; input.l = v.cx > spot + 5; return; } // stand just out of its reach until it has punched and gone to sleep
      // On the bridge, past the take-off point (a shove or a short hop put it there): the next ledge is overhead, and a jump needs
      // 90 px of run before its edge to clear it. Closer than that, walk back (hopping any bar on the way), then go.
      const toFar = ((d > 0 ? next.x * T : (next.x + next.w) * T) - v.cx) * d, onBridge = !!cur && (v.cx - edge) * d > 14;
      st.back = onBridge && (toFar < 90 || (st.back && toFar < 104));
      const md = st.back ? -d : d;
      if (md > 0) input.r = true; else input.l = true;
      // a sweeper or a roller ahead on this floor: hop it only while it is coming at you. Hop one that is travelling your way and
      // you land in front of it, and it walks you off the end. So hold back until it turns round.
      let bar = false, hold = false; st.px = st.px || {};
      v.hazards.forEach((h, k) => { if ((h.type !== 'sweep' && h.type !== 'roll') || h.pop || h.x < -900 || Math.abs(h.y - v.cy) >= 34 || (h.x - v.cx) * md <= 0) return; const mv = h.x - (st.px[k] === undefined ? h.x : st.px[k]), dist = Math.abs(h.x - v.cx); if (mv * md > 0 && Math.abs(mv) < 20 && !(cur && cur.crumble) && !st.back) { if (dist < 160) hold = true; } else if (dist < 74) bar = true; }); // on a crumbling ledge there is no waiting: just go
      v.hazards.forEach((h, k) => { st.px[k] = h.x; });
      if (hold && !bar) { input.l = input.r = false; return; }
      const lead = wide ? 20 : 40, atEdge = onBridge ? !st.back : d > 0 ? v.cx > edge - lead : v.cx < edge + lead; // a 3-tile gap is jumped from the last few pixels
      const going = onBridge ? v.vx * md > 60 : v.vx * d > 150 || (v.vx * d >= 0 && (d > 0 ? v.cx > edge - 8 : v.cx < edge + 8)); // never jump while still sliding the other way after a landing
      if (going && (bar || atEdge)) { input.j = input.jPressed = true; st.cut = st.back || !atEdge; } // a bar met before the take-off point gets a short hop (jump let go at once): a full jump from there comes in under the next ledge
    } else { v.hazards.forEach((h, k) => { (st.px = st.px || {})[k] = h.x; }); if ((st.back ? -d : d) > 0) input.r = true; else input.l = true; input.j = v.vy < 0 && !st.cut; if (!st.back && Math.abs(tx - v.cx) < 8) input.l = input.r = false; } // a hop made while walking back keeps going back
  };

  // ---------- the prop levels ----------
  const hold = (i, d) => { i.l = d < 0; i.r = d > 0; };
  const hop = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => v.cx >= a && v.cx <= b)) i.jPressed = true; };
  const haz = (v, type) => v.hazards.filter(h => h.type === type && h.x > -900);
  // comb walls: jump a moment before a high window arrives, stay on the floor for a low one. True while a wall is close.
  const walls = (v, i, s) => {
    s.wx = s.wx || {}; let busy = false;
    v.hazards.forEach((h, k) => {
      if (h.type !== 'wall' || h.x < -900) return; const rel = h.x - v.cx, prev = s.wx[k]; s.wx[k] = rel; if (prev === undefined) return;
      const c = (Math.abs(prev) - Math.abs(rel)) * 120, ttc = c > 0 ? (Math.abs(rel) - 25) / c : 9; if (ttc > 0.8) return; busy = true;
      if ((h.y1 + 1) * T < v.cy + 9) { i.j = true; if (v.onGround && ttc <= 0.2) i.jPressed = true; } else i.j = i.jPressed = false; // high window: through it. low window: feet on the floor
    });
    return busy;
  };
  // a door hovering over a pit: wait at the edge, jump when the arc will meet it (the hero is level with it 0.2-0.47 s into a jump)
  const leap = (v, i, s, edge) => {
    const d = haz(v, 'door')[0]; if (v.onGround) hold(i, v.cx < edge - 15 ? 1 : 0); if (!d) return;
    const vd = (d.x - (s.dx === undefined ? d.x : s.dx)) * 120; s.dx = d.x;
    if (!v.onGround) { hold(i, 1); i.j = true; return; }
    const t = (d.x - v.cx) / (330 - vd);
    if (v.cx > edge - 22 && Math.abs(v.vx) < 20 && d.y < v.cy - 60 && t > 0.24 && t < 0.42) { hold(i, 1); i.j = i.jPressed = true; }
  };
  const PROP = {
    // press the first button (it builds the bridge), hop the second (it takes the floor)
    'Do not press': (v, i) => { hold(i, 1); hop(v, i, [876, 898]); },
    // one ball at a time: stand and hop it, then make each run (over the button, over the spikes) while the lane is clear
    'Foam roller': (v, i) => {
      const ball = haz(v, 'roll').filter(h => h.x > v.cx - 20).sort((a, b) => a.x - b.x)[0], gap = ball ? ball.x - v.cx : 9999;
      i.j = true;
      if (gap < 300) { hold(i, 0); if (v.onGround && gap < 105) i.jPressed = true; return; }
      if (v.onGround && gap < 640 && ((v.cx > 140 && v.cx < 165) || (v.cx > 500 && v.cx < 525))) { hold(i, 0); return; } // wait before a run-up
      hold(i, 1); if (v.vx > 300) hop(v, i, [205, 222], [572, 590]);
    },
    // up onto the ledge, its pad, then hop the bait pad in the last room and walk back into the door
    'Forwarded many times': (v, i) => {
      if (v.cx < 800) { hold(i, 1); hop(v, i, [150, 176]); return; }
      if (v.cx > 1090 && v.onGround) { hold(i, v.cx < 1176 ? 1 : v.cx > 1184 ? -1 : 0); return; }
      hold(i, 1); hop(v, i, [985, 1025]);
    },
    'Mind the gap': (v, i, s) => { hold(i, 1); walls(v, i, s); },
    // let the spike sled lunge and go to sleep, hop it, then catch the door over the pit
    'Door dash': (v, i, s) => {
      const sled = v.hazards.find(h => h.pop);
      if (!s.past) { if (v.cx > 620) s.past = 1; else if (!(sled.rest && sled.x > 570)) { hold(i, v.cx < 395 ? 1 : v.cx > 405 ? -1 : 0); return; } hold(i, 1); hop(v, i, [500, 522]); return; }
      leap(v, i, s, 880);
    },
    // hop button a, press b (it makes the door at spawn and sends a wall: jump its window), run home, hopping a again
    'Press F': (v, i, s) => {
      if (!s.b && v.hazards.some(h => h.id === 'b' && h.down)) s.b = 1;
      hold(i, s.b ? -1 : 1); if (walls(v, i, s)) return;
      if (s.b) hop(v, i, [452, 474]); else hop(v, i, [366, 388]);
    },
    // floor pad, then in the ball room: wait for the lane, up onto the ledge, its pad; last room: hop the bait pad into the door
    'Wrong number': (v, i) => {
      i.j = true;
      if (v.cx < 320) { hold(i, 1); return; }
      if (v.cx < 660) { const ball = haz(v, 'roll').find(h => h.x < 660); if (v.onGround && v.cy > 480 && v.cx < 440 && ball) { hold(i, v.cx > 384 ? -1 : 0); return; } hold(i, 1); if (v.cy > 480) hop(v, i, [440, 468]); return; }
      hold(i, 1); hop(v, i, [1030, 1085]);
    },
    'Catch me outside': (v, i, s) => { hold(i, 1); if (!walls(v, i, s) && v.cx > 1150) leap(v, i, s, 1400); },
  };

  // re-list each world's bots in the order its levels now have (i0: where a level sat in its own world file)
  if (root.CLIMB && root.BOTS) root.WORLDS.forEach((w, k) => { const wn = w.num || k + 1, old = root.BOTS[wn]; if (old) root.BOTS[wn] = w.levels.map(l => (l.tower ? root.towerBot(l.tower) : l.i0 !== undefined ? old[l.i0] : PROP[l.title])); });
})(typeof window !== 'undefined' ? window : globalThis);
