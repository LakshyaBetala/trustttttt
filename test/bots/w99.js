// The tower climber, shared by test/climb.test.js (stand-alone towers) and the level runs (the summit that closes Worlds 1-4).
// It walks the tower's own list of ledges: jumps each gap from near the edge (from the last few pixels when the gap is three
// tiles), waits back from the edge while a saw is in the shaft it is about to cross, jumps a sweeper bar (or spike sled) that is in
// its way, and lets a piston punch and fall asleep before it runs past.
// A fall just puts it on a lower ledge (or the floor), and it carries on from there.
(function (root) {
  'use strict';
  const T = 40;
  root.towerBot = C => (v, input, s) => {
    const st = s.tb || (s.tb = { at: -1, runUp: true }); // per attempt
    input.l = input.r = input.j = false;
    if (v.onGround) st.at = C.steps.findIndex(q => q.row === Math.round((v.cy + 13) / T)); // every ledge (and its bridge) has a row of its own
    const at = st.at, last = C.steps.length - 1, next = C.steps[Math.min(at + 1, last)], cur = at >= 0 ? C.steps[at] : null;
    if (at === last) { const px = (next.x + (next.w > 2 ? 1.5 : 0.5)) * T; input.r = v.cx < px - 4; input.l = v.cx > px + 4; return; } // on the top ledge: walk into the portal
    if (at < 0 && v.onGround && !st.runUp) { if (v.cx > 150) { input.l = true; return; } st.runUp = true; } // fell to the floor: back to the left wall for the run-up
    if (at >= 0) st.runUp = false;
    const tx = (next.x + next.w / 2) * T, d = tx > v.cx ? 1 : -1;
    if (v.onGround) {
      const edge = cur ? (d > 0 ? (cur.x + cur.w) * T : cur.x * T) : (d > 0 ? next.x * T - 2 * T : 0), top = cur ? cur.row * T : C.FLOOR * T, far = d > 0 ? next.x * T : (next.x + next.w) * T, mid = (edge + far) / 2, wide = Math.abs(far - edge) > 2.5 * T;
      const saw = v.hazards.some(h => h.type === 'saw' && Math.abs(h.x - mid) < 90 && h.y < top + 50 && h.y > top - 215); // a saw inside the space the jump sweeps
      if (saw && cur && !cur.crumble) { const home = (cur.x + cur.w / 2) * T - d * 12; input.r = v.cx < home - 6; input.l = v.cx > home + 6; return; } // wait back from the edge
      const pis = v.hazards.find(h => h.pop && !h.rest && Math.abs(h.y - v.cy) < 34 && (h.home - v.cx) * d > 0); // an armed (or punching) piston ahead on this floor:
      if (pis) { const spot = pis.home - d * 2.5 * T; input.r = v.cx < spot - 5; input.l = v.cx > spot + 5; return; } // stand just out of its reach until it has punched and gone to sleep
      if (d > 0) input.r = true; else input.l = true;
      // a sweeper (or spike sled) ahead on this floor: hop it only while it is coming at you. Hop one that is travelling your way and
      // you land in front of it, and it walks you off the end. So hold back until it turns round.
      let bar = false, hold = false; st.px = st.px || {};
      v.hazards.forEach((h, k) => { if (h.type !== 'sweep' || h.pop || Math.abs(h.y - v.cy) >= 34 || (h.x - v.cx) * d <= 0) return; const mv = h.x - (st.px[k] === undefined ? h.x : st.px[k]), dist = Math.abs(h.x - v.cx); if (mv * d > 0 && !(cur && cur.crumble) && !C.rush) { if (dist < 160) hold = true; } else if (dist < 74) bar = true; }); // on a crumbling ledge there is no waiting: just go
      v.hazards.forEach((h, k) => { st.px[k] = h.x; });
      if (hold && !bar) { input.l = input.r = false; return; }
      const lead = wide ? 20 : 40, going = v.vx * d > 150 || (d > 0 ? v.cx > edge - 8 : v.cx < edge + 8); // never jump while still sliding the other way after a landing
      if (going && (bar || (d > 0 ? v.cx > edge - lead : v.cx < edge + lead))) input.j = input.jPressed = true; // a 3-tile gap is jumped from the last few pixels
    } else { v.hazards.forEach((h, k) => { (st.px = st.px || {})[k] = h.x; }); if (d > 0) input.r = true; else input.l = true; input.j = v.vy < 0; if (Math.abs(tx - v.cx) < 8) input.l = input.r = false; }
  };
  // the summit towers are the last level of Worlds 1-4
  if (root.CLIMB && root.BOTS) root.CLIMB.world.forEach((t, w) => { const wn = (root.WORLDS[w] || {}).num || w + 1; if (root.BOTS[wn]) root.BOTS[wn][root.WORLDS[w].levels.length - 1] = root.towerBot(t); });
})(typeof window !== 'undefined' ? window : globalThis);
