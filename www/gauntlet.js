// Trap runs. Levels come in three kinds, chosen level by level (KIND, near the end): most are one screen, as they always were; in some
// the door leads to a short second part of the same level; and some are one continuous level, walked from spawn to a far door: the
// level's own screen, then, through the wall its door stood by, a long run of traps (or, where no door stands by a wall, all run).
// The traps come from a library where the same prop means different things in different places: one button builds the bridge, the
// next one is a bomb, the next one runs away. Nothing is rolled at play time: a level is the same for everyone, every time, so each
// trap is unfair once and learnable after. Each trap carries its own solver (`bot`), and test/gauntlet.test.js proves every run
// can be beaten and that the traps marked lethal do kill a player who just runs right and jumps what he can see.
// Loaded after climb.js. Floor is row 13, the hero walks in row 12. Tile = 40 px; a full jump is 3.5 tiles high and 5.6 tiles long.
(function (root) {
  'use strict';
  const T = 40, B = root.build;
  // ---- solver helpers (tiles) ----
  const J = (v, i, a, b) => { if (v.onGround && v.cx >= a * T && v.cx < b * T) i.jPressed = true; };
  const stop = i => { i.l = i.r = false; }, left = i => { i.l = true; i.r = false; };
  const hz = (v, id) => v.hazards.find(h => h.id === id && h.type !== 'gone');
  const beam = (x0, y0, x1, y1, o) => ({ type: 'beam', x0, y0, x1, y1, ...o });
  const btn = (x, id) => ({ type: 'button', x, y: 13, id });
  // wait at tile `at` until the gate has fired and gone dark again, then go
  const gate = (v, i, s, id, at, key) => { const b = hz(v, id); if (s[key]) return; if (v.cx >= at * T) stop(i); if (b && b.live) s[key + 'on'] = 1; else if (s[key + 'on']) s[key] = 1; };

  // ---- the traps. SEG.name(x, k, id): x = left tile, k = which behaviour, id = makes hazard ids. lethal = kills the trusting runner ----
  const SEG = {
    // A red button in the way. You can walk over it (press) or jump it.
    btn(x, k, id) {
      const a = id('a'), z = id('z'), q = { w: 14, hazards: [btn(x + 3, a)] };
      if (k === 0) { q.map = m => m.pit(x + 6, x + 12); q.onButton = (s, n, G) => G.set(x + 6, x + 12, 13, '#'); q.bot = () => {}; } // it builds the bridge: press it
      else if (k === 1) { q.onButton = (s, n, G) => { G.boom(x + 3, 12, 2.2, 0.7); G.say('that one was mine.'); }; q.bot = () => {}; } // it lights a bomb: the circle shows where, keep moving and you are out of it before it goes off
      else if (k === 2) { q.lethal = 1; q.onButton = (s, n, G) => { G.collapse(x + 2, x + 8, 13, 17); G.say('that one was mine.'); }; q.bot = (v, i) => J(v, i, x + 1.5, x + 2.2); } // it drops the floor: jump it
      else if (k === 3) { q.hazards.push(beam(x + 9.5, 8, x + 9.5, 13, { id: z })); q.onButton = (s, n, G) => G.remove(z); q.bot = () => {}; } // it switches the laser off: press it
      else { // it runs away: press it, press it again further on, then it is back behind you, and only that one opens the laser
        q.lethal = 1; const b = id('b'), c = id('c');
        q.onButton = (s, n, G) => {
          if (n === 'a') { G.remove(a); G.hazard(btn(x + 8, b)); G.hazard(beam(x + 12.5, 8, x + 12.5, 13, { id: z })); G.say('it moved. buttons do that now.'); }
          else if (n === 'b') { G.remove(b); G.hazard(btn(x + 1, c)); } else G.remove(z);
        };
        q.bot = (v, i) => { const cc = hz(v, c); if (cc && !cc.down && hz(v, z)) left(i); };
      }
      return q;
    },
    // Lasers. Emitters always show; a dotted line shows where the beam will be.
    beam(x, k, id) {
      const a = id('a'), b = id('b'), q = { w: 10, lethal: 1 };
      if (k === 0) { q.hazards = [beam(x + 5.5, 8, x + 5.5, 13, { on: 0.9, off: 1.1, wake: 3, id: a })]; q.bot = (v, i, s) => gate(v, i, s, a, x + 3.2, 'g'); } // fires as you arrive: wait it out
      else if (k === 1) { q.hazards = [beam(x + 3, 12.55, x + 6, 12.55, { id: a })]; q.bot = (v, i) => J(v, i, x + 1.4, x + 2.1); } // a tripwire at shin height: jump it
      else if (k === 2) { // a bar that comes down on you as you walk under it: wait for it to rise
        q.hazards = [beam(x + 2, 11.8, x + 8, 11.8, { amp: 0.8, speed: 2.2, wake: 2, id: a })];
        q.bot = (v, i, s) => { const h = hz(v, a); if (s.go) return; if (v.cx >= (x + 0.6) * T) stop(i); if (h && h.live && s.py !== undefined && h.y < s.py && h.y <= 11.8 * T) s.go = 1; s.py = h ? h.y : undefined; };
      } else { // two gates, one after the other: there is a safe pocket between them
        q.w = 12; q.hazards = [beam(x + 3.5, 8, x + 3.5, 13, { on: 0.9, off: 1.1, wake: 3, id: a }), beam(x + 8.5, 8, x + 8.5, 13, { on: 0.9, off: 1.1, wake: 3, id: b })];
        q.bot = (v, i, s) => { gate(v, i, s, a, x + 1.2, 'g'); if (s.g) gate(v, i, s, b, x + 6.2, 'h'); };
      }
      return q;
    },
    // Buttons that change your size. Small walks under a low laser; big breaks a wall and is too heavy for a thin bridge.
    size(x, k, id) {
      const a = id('a'), b = id('b'), q = {};
      if (k === 0) { // the first button shrinks you (needed), the second one grows you back (the trap): press one, jump one
        q.w = 22; q.lethal = 1; q.hazards = [{ ...btn(x + 2, a), again: 1 }, { ...btn(x + 4, b), again: 1 }, beam(x + 10, 12.3, x + 18, 12.3, {})]; // both pop back up: press the wrong one and you can walk back and put it right
        q.onButton = (s, n, G) => G.size(n === 'a' ? 13 : 26);
        q.tick = (s, v, G) => { if (v.size < 26 && v.cx > (x + 19.5) * T && v.cx < (x + 23) * T) G.size(26); };
        q.bot = (v, i) => J(v, i, x + 2.6, x + 2.95);
      } else { // the button makes you big: walk through the wall. In the heavy version the bridge after it will not hold you: jump it whole
        q.w = k === 1 ? 16 : 20; q.lethal = k === 2 ? 1 : 0; q.hazards = [btn(x + 3, a)];
        q.map = m => { m.fill(x + 9, x + 9, 8, 12, '#'); if (k === 2) { m.pit(x + 12, x + 15); m.ledge(x + 12, x + 15, 13); } };
        q.onButton = (s, n, G) => G.size(38);
        q.tick = (s, v, G) => {
          if (!s.sm && v.size >= 38 && v.cx > (x + 9) * T - 22 && v.cx < (x + 10) * T) { s.sm = 1; G.collapse(x + 9, x + 9, 8, 12); }
          if (k === 2 && !s.br && v.size >= 38 && v.onGround && v.tx >= x + 12 && v.tx <= x + 15) { s.br = 1; G.collapse(x + 12, x + 15, 13, 13); }
          if (v.size > 26 && v.cx > (x + q.w - 2.5) * T && v.cx < (x + q.w + 1) * T) G.size(26);
        };
        q.bot = (v, i) => { if (k === 2) J(v, i, x + 10.7, x + 11.5); };
      }
      return q;
    },
    // A pillar in a wide pit.
    pillar(x, k, id) {
      const q = { w: 14, lethal: k, map: m => { m.pit(x + 2, x + 11); m.fill(x + 6, x + 7, 13, k ? 14 : 17, '#'); } };
      if (k === 0) { // it sinks under you: do not stand, jump straight on
        q.tick = (s, v, G, dt) => { if (v.onGround && v.tx >= x + 6 && v.tx <= x + 7) s.on = 1; if (s.on && (s.n || 0) < 5) { s.t = (s.t || 0) + dt; if (s.t > 0.3) { s.t = 0; G.set(x + 6, x + 7, 13 + (s.n || 0), '.'); s.n = (s.n || 0) + 1; } } };
        q.bot = (v, i) => { J(v, i, x + 1.35, x + 1.9); J(v, i, x + 6, x + 8); };
      } else { // it is not there. Walk off the edge instead: the real floor is lower down
        q.tick = (s, v, G) => {
          if (!s.c && v.onGround && v.tx >= x + 6 && v.tx <= x + 7 && v.ty <= 12) { s.c = 1; G.collapse(x + 6, x + 7, 13, 14); }
          if (!s.h && v.tx >= x + 2 && v.tx <= x + 4 && v.cy > 13.2 * T) { s.h = 1; G.set(x + 2, x + 11, 16, '#'); G.set(x + 9, x + 11, 15, '#'); G.set(x + 11, x + 11, 14, '#'); }
        };
        q.bot = (v, i) => { i.j = v.cy > 13 * T; if (v.cy > 13 * T && v.onGround && v.cx > (x + 7.4) * T) i.jPressed = true; };
      }
      return q;
    },
    // A saw.
    saw(x, k, id) {
      const a = id('a'), b = id('b'), c = id('c'), q = { w: 12, lethal: k >= 2 ? 1 : 0 }, saw = (x0, y0, x1, y1, speed, n) => ({ type: 'saw', x0, y0, x1, y1, speed, id: n });
      if (k === 0) { q.hazards = [saw(x + 6, 12.6, x + 6, 12.6, 1, a)]; q.bot = (v, i) => J(v, i, x + 3.6, x + 4.4); } // it does nothing: hop it
      else if (k === 1) { // up and down: go under when it is high
        q.hazards = [saw(x + 6, 9.3, x + 6, 12.5, 3, a)];
        q.bot = (v, i, s) => { const h = hz(v, a); if (s.go) return; if (v.cx >= (x + 3.4) * T) stop(i); if (h && v.cx >= (x + 2.6) * T && s.py !== undefined && h.y < s.py && h.y < 11 * T) s.go = 1; s.py = h ? h.y : undefined; };
      } else if (k === 2) { // asleep under a low roof (you cannot hop it there). It revs for half a second, then charges the whole floor: stand in the open and jump it as it comes
        q.hazards = [saw(x + 9, 12.3, x + 9, 12.3, 1, a)]; q.map = m => m.fill(x + 7, x + 10, 9, 11, '#');
        q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + 2) * T) { s.a = 1; G.remove(a); G.hazard(saw(x + 8.8, 12.3, x + 9.2, 12.3, 40, c)); G.later(0.55, () => { G.remove(c); G.hazard(saw(x + 9, 12.3, x - 7, 12.3, 3.5, b)); }); G.later(1.45, () => G.remove(b)); } };
        q.bot = (v, i, s) => { const h = hz(v, b); if (v.cx >= (x + 2.05) * T && !s.go) { stop(i); if (h && h.x - v.cx < 3.2 * T && v.onGround) { i.jPressed = true; s.go = 1; } } };
      } else if (k === 4) { // the same saw under the same roof. This one comes half way and blows up: back off the moment it revs
        q.hazards = [saw(x + 9, 12.3, x + 9, 12.3, 1, a)]; q.map = m => m.fill(x + 7, x + 10, 9, 11, '#');
        q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + 2) * T) { s.a = 1; G.remove(a); G.hazard(saw(x + 8.8, 12.3, x + 9.2, 12.3, 40, c)); G.later(0.55, () => { G.remove(c); G.hazard(saw(x + 9, 12.3, x + 4.5, 12.3, 7, b)); }); G.boom(x + 4, 12, 3, 1); G.later(1, () => G.remove(b)); } }; // the circle shows where it will go off, from the moment it revs
        q.bot = (v, i, s) => { if (v.cx >= (x + 2.05) * T) s.seen = 1; if (s.seen && !s.go) { s.n = (s.n || 0) + 1; if (v.cx > (x + 0.3) * T) left(i); else stop(i); if (s.n > 150) s.go = 1; } };
      } else { // it hangs high and slams down where you will be: stop, let it hit the floor, then go under it on the way up
        q.hazards = [saw(x + 6, 4, x + 6, 4, 1, a)];
        q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + 2.5) * T) { s.a = 1; G.remove(a); G.hazard(saw(x + 6, 4, x + 6, 12.5, 7, b)); } };
        q.bot = (v, i, s) => { const h = hz(v, b); if (s.go) return; if (v.cx >= (x + 3.2) * T) stop(i); if (h && h.y > 12.2 * T) s.go = 1; };
      }
      return q;
    },
    // An iron ball from behind, faster than you. It starts eight tiles back, in view, and he calls it: jump when it is at your heels.
    roll(x, k, id) {
      const a = id('a');
      return { w: 22, lethal: 1,
        tick: (s, v, G) => { if (!s.a && v.cx >= (x + 9) * T) { s.a = 1; G.hazard({ type: 'roll', x0: x + 1, x1: x + 21.4, y: 13, speed: 16, gap: 99, id: a }); G.say('behind you. no, really.'); } },
        bot: (v, i) => { const h = hz(v, a); if (h && h.x > -900 && v.cx - h.x > 0 && v.cx - h.x < 1.4 * T && v.onGround) i.jPressed = true; } };
    },
    // A sweeper bar going back and forth on the floor. It cannot hurt you. It shoves you back the way you came until you hop it.
    bar(x, k, id) {
      const a = id('a');
      return { w: 14, lethal: 0, hazards: [{ type: 'sweep', x0: x + 3, x1: x + 11, y: 13, speed: 1.6, id: a }],
        bot: (v, i) => { const h = hz(v, a); if (h && h.x > v.cx && h.x - v.cx < 1.7 * T && v.onGround) i.jPressed = true; } };
    },
    // A teleport pad in the way.
    tele(x, k, id) {
      const q = { w: 14, lethal: 1 - k };
      if (k === 0) { q.map = m => m.spikes(x + 10, x + 11); q.hazards = [{ type: 'tele', x: x + 5, y: 12, to: [x + 10, 12], id: id('a') }]; q.bot = (v, i) => { J(v, i, x + 3.2, x + 4); J(v, i, x + 8.4, x + 9.7); }; } // it drops you onto the spikes: jump the pad, then the spikes
      else { q.map = m => m.fill(x + 8, x + 8, 6, 12, '#'); q.hazards = [{ type: 'tele', x: x + 5, y: 12, to: [x + 10, 12], id: id('a') }]; q.bot = () => {}; } // it is the only way past the wall: take it
      return q;
    },
    // A power-up button: it makes you fast. Fast clears the pit and lands on the spikes after it. Jump the button, keep your own legs.
    boost(x, k, id) {
      return { w: 22, lethal: 1, hazards: [btn(x + 2, id('a'))], map: m => { m.pit(x + 9, x + 12); m.spikes(x + 16, x + 18); },
        onButton: (s, n, G) => { s.f = 1; G.speed(1.6); G.say('speed boost. you are welcome.'); },
        tick: (s, v, G) => { if (s.f && v.cx > (x + 19.5) * T) { s.f = 0; G.speed(1); } },
        bot: (v, i) => { J(v, i, x + 0.5, x + 1.2); J(v, i, x + 8, x + 8.9); J(v, i, x + 14.6, x + 15.4); } };
    },
    // The land moves. A pit too wide to jump: stand at its edge and the floor comes out to you. Jump, and it does not.
    bridge(x) {
      return { w: 14, lethal: 1, map: m => m.pit(x + 5, x + 11),
        tick: (s, v, G, dt) => { if (s.n >= 7) return; if (!s.go) { s.t = v.onGround && v.tx >= x + 3 && v.tx <= x + 4 ? (s.t || 0) + dt : 0; if (s.t > 0.8) { s.go = 1; s.t = 0; s.n = 0; } } else if ((s.t += dt) > 0.09) { s.t = 0; G.set(x + 5 + s.n, x + 5 + s.n, 13, '#'); s.n++; } },
        bot: (v, i, s) => { if (v.cx >= (x + 4.2) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 200) s.go = 1; } } };
    },
    // Stepping stones over a long drop. The honest ones (0) just sit there: land, jump, land, jump. On the other set (2) the far stone slides
    // two tiles away as you jump for it: the quick jump falls short, so walk to the edge of the first stone and jump from there.
    stones(x, k) {
      const q = { w: 20, lethal: 0, map: m => { m.pit(x + 2, x + 17); m.fill(x + 6, x + 8, 13, 14, '#'); m.fill(x + 12, x + 14, 13, 14, '#'); } };
      const move = (G, off, on) => { for (const y of [13, 14]) { G.set(off, off + 1, y, '.'); G.set(on, on + 1, y, '#'); } G.say('it moved. stones do that now.'); };
      if (k) q.tick = (s, v, G) => { if (!s.a && !v.onGround && v.cx > (x + 9.4) * T && v.cx < (x + 12) * T && v.ty <= 12) { s.a = 1; move(G, x + 12, x + 15); } };
      q.bot = k === 0 ? (v, i) => { J(v, i, x + 1.3, x + 1.9); J(v, i, x + 6, x + 9.4); J(v, i, x + 12, x + 15.4); }
        : (v, i) => { J(v, i, x + 1.3, x + 1.9); J(v, i, x + 8.3, x + 9.2); J(v, i, x + 13.7, x + 17.3); };
      return q;
    },
    // A door that is not the door.
    fakedoor(x) { return { w: 8, lethal: 1, door: x + 4, bot: (v, i) => J(v, i, x + 1.6, x + 2.4) }; },
    // Something hangs over the path ahead, shaking, its shadow on the floor, then falls where you would have been: stop, let it land, climb over it.
    crush(x) {
      return { w: 14, lethal: 1,
        tick: (s, v, G) => { if (!s.a && v.cx >= (x + 2) * T) { s.a = 1; G.crusher((x + 9.5) * T, 0.5); } },
        bot: (v, i, s) => { if (v.cx >= (x + 2.1) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 160) s.go = 1; } if (s.go) J(v, i, x + 6.4, x + 7.4); } };
    },
    // Four tiles of floor ahead crack, and a moment later they are gone: jump from the last solid tile, not at the first crack.
    collapse(x) {
      return { w: 14, lethal: 1,
        tick: (s, v, G) => { if (!s.a && v.cx >= (x + 1.5) * T) { s.a = 1; G.set(x + 5, x + 8, 13, 'C'); G.later(0.4, () => G.collapse(x + 5, x + 8, 13, 17)); } },
        bot: (v, i) => J(v, i, x + 4.3, x + 4.9) };
    },
    // Spikes that are not where they were: one tile of spikes ahead becomes three, toward you. Jump early.
    spikes(x) {
      return { w: 12, lethal: 1, map: m => m.spikes(x + 6, x + 6),
        tick: (s, v, G) => { if (!s.a && v.cx >= (x + 2.2) * T) { s.a = 1; G.spikes(x + 4, x + 5, 12); } },
        bot: (v, i) => J(v, i, x + 2.3, x + 3.2) };
    },
    // A wall of spikes with a window. From the front and low: walk. From the front and high: jump. From behind: jump when it arrives.
    walls(x, k, id) {
      const win = k ? [8, 11] : [11, 12], q = { w: 20, lethal: k ? 1 : 0, ceil: 1 };
      q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + (k === 2 ? 6 : 1)) * T) { s.a = 1; G.hazard({ type: 'wall', x0: k === 2 ? x - 4 : x + 19, x1: k === 2 ? x + 22 : x - 1, y0: win[0], y1: win[1], speed: k === 2 ? 16 : 5, id: id('a') }); if (k) G.say(k === 2 ? 'behind you.' : 'JUMP. jump jump jump.'); } };
      q.bot = (v, i) => { const h = hz(v, id('a')); if (!h || h.x < -900 || !k) return; const d = k === 2 ? v.cx - h.x : h.x - v.cx; if (d > 0 && d < (k === 2 ? 2.6 : 3.6) * T && v.onGround) i.jPressed = true; };
      return q;
    },
  };

  // ---- the door at the end of the run. e: 0 plain · 1 it runs once more · 2 it shuts and reopens behind you · 3 it blows up, the real one is
  //      further on · 4 there is no door until you have stood on the button for a moment. pi() is the door's number ----
  function exit(e, dx, pi) {
    const q = { e };
    if (e === 1) q.tick = (s, v, G) => { if (!s.a && v.cx > (dx - 2.5) * T) { s.a = 1; G.movePortal(pi(), dx + 6, 12); } };
    else if (e === 2) { q.tick = (s, v, G) => { if (!s.a && v.cx > (dx - 2.2) * T) { s.a = 1; G.killPortal(pi()); G.addPortal(dx - 7, 12); G.say('wrong door. the real one is behind you. obviously.'); } }; q.bot = (v, i, s) => { if (v.cx > (dx - 2.2) * T) s.back = 1; if (s.back) left(i); }; }
    else if (e === 3) { q.tick = (s, v, G) => { if (!s.a && v.cx > (dx - 3.2) * T) { s.a = 1; G.killPortal(pi()); G.boom(dx, 12, 2.7, 0.55); G.later(0.6, () => G.addPortal(dx + 6, 12)); } }; q.bot = (v, i, s) => { if (v.cx > (dx - 3.1) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 70) s.go = 1; } }; }
    else if (e === 4) { q.nodoor = 1; q.hazards = [{ ...btn(dx - 5, 'x:hold'), again: 1 }]; q.tick = (s, v, G, dt) => { const on = v.onGround && Math.abs(v.cx - (dx - 4.5) * T) < 18; s.t = on ? (s.t || 0) + dt : 0; if (!s.a && s.t > 1.1) { s.a = 1; G.addPortal(dx, 12); G.say('…ok. you waited. fine.'); } }; q.bot = (v, i, s) => { if (v.cx > (dx - 4.6) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 150) s.go = 1; } }; }
    return q;
  }

  // ---- a trap run: the traps in a row with breathing room between them, then the door. Alone it is a level of its own (the tests use
  //      that). Given `base` (a level's own map) it is built on to the right of that map and the two are one level:
  //      walk = true   the level's door stands by its right wall: touch it and it runs to the far end, the wall opens, you walk on;
  //      walk = false  the level's door is somewhere else (or does tricks): it takes you in and lets you out at the start of the run ----
  function stage(list, e = 0, base, walk, boss) {
    const x0 = base ? base[0].length : 0; let x = x0 + (boss ? 11 : base ? 6 : 8), pi = 0;
    const parts = list.map(([name, k], n) => { const q = SEG[name](x, k || 0, t => n + ':' + t); q.x0 = x; q.n = n; q.name = name; q.k = k || 0; x += q.w + (boss ? 7 : 3); return q; });
    const covers = boss ? [x0 + 5, ...parts.map(q => q.x0 + q.w + 2)] : []; // the boss's canvas: a three-tile shelter before the first trap and after every one
    if (boss) for (const q of parts) { // and he adds each trap's props only as you come to it
      const hzs = q.hazards || [], t0 = q.tick; q.hazards = [];
      q.tick = (s, v, G, dt) => { if (!s.shown && v.cx > (q.x0 - 13) * T) { s.shown = 1; hzs.forEach((h, k) => G.later(k * 0.14, () => G.hazard(h))); if (q.n % 4 === 3) { G.flipScreen(2); G.card(q.n === 3 ? 'HE TURNS THE STREAM OVER' : 'AND AGAIN', 'same level. other way up. two seconds.'); } } if (t0) t0(s, v, G, dt); };
    }
    const dx = x + 8; if (boss && e === 4) covers.push(dx - 6); // the last act: the button that ends the stream sits under the last shelter
    const COLS = dx + 11, ex = exit(e, dx, () => pi), all = [...parts, { ...ex, x0: dx - 6, w: 99, n: parts.length, name: 'exit' }], line = SAY[(x0 + dx) % SAY.length];
    const begin = (G, own) => { // the run wakes up: its fake doors appear, and the real door takes its place at the far end
      G.ext(); G.calm(); for (const q of parts) if (q.door) G.addPortal(q.door, 12, true);
      if (own === undefined) pi = ex.nodoor ? -1 : G.addPortal(dx, 12); else { pi = own; if (ex.nodoor) G.killPortal(own); else G.movePortal(own, dx, 12, 1.1); }
      if (boss) { G.bossCanvas(x0, dx); G.card('PHASE 3 · HIS CANVAS', 'he plants it as you run. eyes every 5 s: get under a shelter.'); }
    };
    let ox = 0; if (base) base.forEach(r => { const k = r.indexOf('O'); if (k >= 0) ox = k; });
    const start = { n: parts.length + 1, name: 'start', x0: -99, w: 0, tick: (s, v, G) => {
      if (s.a) return;
      if (!base) { s.a = 1; begin(G); }
      else if (walk && Math.abs(v.cx - (ox + 0.5) * T) < 70 && v.cy > 8.5 * T && v.cy < 13 * T) { s.a = 1; begin(G, 0); G.collapse(x0 - 1, x0 - 1, 9, 12); G.say(line); }
    } };
    all.push(start);
    if (boss) all.push({ n: parts.length + 2, name: 'finale', x0: -99, w: 0, tick: (s, v, G) => { if (!s.a && v.cx > (dx - 12) * T) { s.a = 1; G.card('END THE STREAM', 'the button. stand on it. hold. he will look at you once more.'); } } });
    const route = k => (s, id, G, v) => { const n = String(id).split(':'), q = n[0] === 'x' ? all[parts.length] : all[+n[0]]; if (q && q[k]) q[k](s[q.n] || (s[q.n] = {}), n[1], G, v); };
    const roof = parts.some(q => q.ceil); // spike walls need a roof to hang from
    let map = B(m => { if (roof && !base) m.ceiling(); if (!base) m.put(2, 12, 'P'); for (const q of parts) if (q.map) q.map(m); for (const c of covers) m.fill(c, c + 2, 9, 10, 'H'); }, COLS, 18);
    if (base) map = base.map((own, y) => own + (y >= 18 ? '.'.repeat(COLS - x0 - 1) + '#' : y === 0 && roof ? '#'.repeat(COLS - x0) : map[y].slice(x0))); // a tall level: the run is in its top 18 rows, with a drop under it
    return {
      title: 'trap run', say: 'everything ahead is safe. probably.', taunt: 'that was the same trap as last time. it will be the same next time.', parts: all, map,
      hazards: all.flatMap(q => q.hazards || []),
      tick(s, v, G, dt) { for (const q of all) if (q.tick) q.tick(s[q.n] || (s[q.n] = {}), v, G, dt); },
      onButton: route('onButton'), onTele: route('onTele'),
      onExit: base && !walk ? (s, G, q) => { if (s.ext) return false; q.dead = true; begin(G); G.warp(x0 + 2, 12); G.say(line); return true; } : null,
      bot(v, i, s) {
        const st = s.bot || (s.bot = {}); i.l = false; i.r = true; i.j = true; i.jPressed = false;
        for (const q of all) if (q.bot && v.cx >= (q.x0 - 2.5) * T && v.cx < (q.x0 + q.w + 1.5) * T) q.bot(v, i, st[q.n] || (st[q.n] = {}));
        if (boss && !st.raw) { // wait under every shelter until his eyes have fired once, then go: that leaves a full five seconds for the next trap
          const c = covers.find(c => v.cx > (c + 0.7) * T && v.cx < (c + 2.6) * T), bz = v.hazards.find(h => h.type === 'boss');
          if (c !== undefined && !st['c' + c]) { stop(i); i.jPressed = false; if (bz && bz.fire) st.f = c; else if (st.f === c) st['c' + c] = 1; }
        }
      },
    };
  }

  // ---- which traps go where. Fixed lists, written by a seeded shuffle: the same for every player, every time ----
  const LETHAL = [['btn', 2], ['btn', 4], ['beam', 0], ['beam', 1], ['beam', 2], ['beam', 3], ['size', 0], ['size', 2], ['pillar', 1], ['saw', 2], ['saw', 3], ['saw', 4], ['boost', 0], ['bridge', 0], ['roll', 1], ['tele', 0], ['fakedoor', 0], ['crush', 0], ['collapse', 0], ['spikes', 0], ['walls', 1], ['walls', 2]];
  const HONEST = [['btn', 0], ['btn', 1], ['btn', 3], ['size', 1], ['pillar', 0], ['saw', 0], ['saw', 1], ['bar', 0], ['tele', 1], ['walls', 0], ['stones', 0], ['stones', 2]];
  const SAY = ['oh. you thought that was the level.', 'the door left. follow it. everything on the way is safe.', 'it keeps going. press every button. buttons are friends.', 'door moved. not far. the lasers are decorative.', 'you are doing great. that is why i made it longer.', 'that was the lobby. the level starts now.'];
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // Which lethal traps a world may use (the honest ones are always allowed). World 1: the ones you can read at a glance. Each world adds harder ones.
  const FROM = { btn: [0, 0, 0, 0, 2], beam: [0, 0, 2, 2], size: [1, 9, 1], pillar: [9, 0], saw: [9, 9, 1, 0, 2], boost: [2], bridge: [0], roll: [9, 1], bar: [0], tele: [0], fakedoor: [0], crush: [0], collapse: [0], spikes: [0], walls: [9, 1, 2], stones: [0, 0, 0] }; // FROM[name][k] = first world (0-4) it appears in
  // A mixture, fixed per level: one in five is short (one or two traps), one in four is long (two more than usual), the rest are
  // 4 traps in World 1 rising to 6 in World 5. At most two honest ones, never two of a kind in a row.
  // Every world by hand. A new idea in each of a world's first levels, then they are combined; short and long mixed; the same prop with a
  // different answer sits near its twin; the door endings get meaner. A level not listed here falls back to the seeded shuffle below.
  const HAND = {
    '0:0': [[['saw', 0]], 1],                                                                             // a saw that does nothing, a door that takes one step back
    '0:1': [[['btn', 0], ['btn', 2]], 0],                                                                 // the first button is your friend. the second is not
    '0:2': [[['beam', 1], ['spikes', 0]], 0],                                                             // a tripwire; spikes that are not where they were
    '0:3': [[['btn', 0], ['saw', 0], ['btn', 1], ['collapse', 0], ['beam', 1], ['pillar', 0]], 1],        // long: everything so far, and a bomb you can outrun
    '0:4': [[['tele', 1], ['tele', 0]], 0],                                                               // the pad you must take, then the pad you must not
    '0:5': [[['stones', 0], ['crush', 0], ['saw', 3], ['fakedoor', 0]], 0],                               // honest stones; things that fall where you would have been
    '0:6': [[['pillar', 0], ['pillar', 1], ['btn', 2], ['beam', 0], ['bar', 0], ['stones', 2]], 2],      // long: the pillar that sinks, the pillar that is not there, the stone that moves
    '0:7': [[['fakedoor', 0]], 3],                                                                        // short: a door that is not the door, and a door that blows up
    '0:8': [[['btn', 3], ['btn', 1], ['btn', 2], ['beam', 1]], 0],                                        // three buttons in a row, three meanings
    '0:9': [[['saw', 0], ['saw', 3], ['crush', 0], ['collapse', 0], ['tele', 0], ['bridge', 0]], 4],      // long: wait for the land to come to you; wait for the door too
    '0:10': [[['beam', 0], ['saw', 1], ['btn', 2], ['pillar', 1]], 0],
    '0:11': [[['bar', 0], ['spikes', 0], ['fakedoor', 0], ['tele', 1]], 2],
    '0:12': [[['bridge', 0], ['stones', 2]], 0],                                                          // short: do not jump; then jump late
    '0:13': [[['btn', 0], ['beam', 0], ['crush', 0], ['pillar', 1], ['saw', 3], ['btn', 2], ['tele', 0]], 1], // long: the exam before the tower
    '1:0': [[['size', 1]], 0], // short: the button makes you big. walk through the wall
    '1:1': [[['size', 1], ['size', 2], ['saw', 0]], 1], // big again. this time the bridge will not hold you
    '1:2': [[['saw', 0], ['saw', 2]], 0], // the saw that sleeps; the saw that charges
    '1:3': [[['btn', 0], ['size', 0], ['bar', 0], ['walls', 0], ['walls', 1], ['spikes', 0]], 2], // long: shrink, a bar that only shoves, a wall you walk under, a wall you jump through
    '1:4': [[['roll', 1], ['collapse', 0], ['tele', 0]], 0],
    '1:5': [[['bridge', 0]], 4], // short: wait for the land, wait for the door
    '1:7': [[['stones', 0], ['stones', 2], ['saw', 3]], 0],
    '1:8': [[['size', 2], ['beam', 0], ['saw', 2], ['pillar', 1], ['btn', 2], ['roll', 1]], 3], // long
    '1:9': [[['walls', 1], ['crush', 0], ['fakedoor', 0], ['beam', 1]], 0],
    '1:10': [[['tele', 1], ['size', 0], ['saw', 1], ['saw', 2], ['bridge', 0], ['walls', 1], ['btn', 1]], 1], // long
    '1:11': [[['pillar', 0], ['pillar', 1], ['stones', 2], ['collapse', 0]], 2],
    '1:12': [[['saw', 2], ['saw', 3]], 0], // short
    '1:13': [[['btn', 3], ['btn', 2], ['size', 2], ['roll', 1]], 4],
    '1:14': [[['size', 1], ['size', 0], ['walls', 1], ['crush', 0], ['saw', 2], ['spikes', 0], ['tele', 0]], 2], // long: the exam before the tower
    '2:0': [[['btn', 4]], 0], // short: the button runs away
    '2:1': [[['beam', 0], ['beam', 3], ['beam', 2]], 1], // three lasers, three rhythms
    '2:2': [[['saw', 2], ['saw', 4], ['saw', 0]], 0], // it charges; it blows up; it sleeps
    '2:3': [[['boost', 0], ['btn', 0], ['btn', 4], ['walls', 2], ['beam', 1], ['pillar', 1], ['saw', 3]], 2], // long
    '2:4': [[['tele', 0], ['tele', 1], ['size', 0], ['beam', 2]], 0],
    '2:5': [[['walls', 2]], 3], // short
    '2:6': [[['stones', 2], ['bridge', 0], ['collapse', 0], ['crush', 0], ['saw', 4]], 4],
    '2:8': [[['beam', 3], ['size', 2], ['saw', 2], ['roll', 1], ['btn', 2], ['walls', 1], ['boost', 0]], 1], // long
    '2:9': [[['fakedoor', 0], ['btn', 4], ['spikes', 0], ['saw', 4], ['beam', 0]], 2],
    '2:10': [[['boost', 0], ['beam', 2]], 0], // short
    '2:11': [[['walls', 0], ['walls', 1], ['walls', 2], ['bar', 0], ['saw', 2]], 3], // three walls, three answers
    '2:12': [[['size', 0], ['size', 2], ['pillar', 1], ['beam', 3], ['roll', 1]], 4],
    '2:13': [[['btn', 3], ['btn', 2], ['btn', 4], ['saw', 4], ['tele', 0], ['bridge', 0], ['beam', 2]], 2], // long
    '2:15': [[['crush', 0], ['saw', 3], ['collapse', 0], ['stones', 2], ['walls', 2]], 1],
    '3:0': [[['saw', 4], ['beam', 2], ['btn', 4], ['walls', 2], ['boost', 0]], 1],
    '3:1': [[['size', 0], ['beam', 3], ['saw', 2], ['roll', 1], ['collapse', 0], ['pillar', 1], ['tele', 0]], 2], // long
    '3:2': [[['stones', 2], ['bridge', 0], ['saw', 4], ['crush', 0], ['walls', 1]], 3],
    '3:3': [[['btn', 4], ['btn', 2], ['boost', 0], ['beam', 2], ['size', 2], ['saw', 3], ['spikes', 0]], 4], // long
    '3:4': [[['walls', 2], ['walls', 1], ['beam', 0], ['saw', 2], ['fakedoor', 0]], 2],
    '3:5': [[['saw', 4]], 3], // short
    '3:6': [[['tele', 1], ['tele', 0], ['size', 0], ['beam', 3], ['roll', 1]], 1],
    '3:8': [[['pillar', 0], ['pillar', 1], ['stones', 2], ['bridge', 0], ['collapse', 0], ['btn', 4], ['beam', 2]], 4], // long
    '3:9': [[['boost', 0], ['saw', 2], ['saw', 4], ['walls', 2], ['crush', 0]], 2],
    '3:10': [[['beam', 3], ['size', 0]], 0], // short
    '3:11': [[['btn', 3], ['btn', 4], ['saw', 3], ['roll', 1], ['beam', 2]], 3],
    '3:12': [[['size', 1], ['size', 2], ['size', 0], ['walls', 1], ['saw', 4]], 1], // three size buttons, three answers
    '3:13': [[['fakedoor', 0], ['boost', 0], ['beam', 3], ['saw', 2], ['tele', 0], ['collapse', 0], ['walls', 2]], 2], // long
    '3:15': [[['bridge', 0], ['stones', 2], ['btn', 2], ['beam', 2], ['roll', 1]], 4],
    '3:16': [[['crush', 0], ['saw', 4], ['btn', 4], ['spikes', 0], ['beam', 3]], 3],
    '4:0': [[['beam', 3], ['saw', 4], ['btn', 4], ['walls', 2], ['size', 0], ['boost', 0]], 2],
    '4:1': [[['size', 2], ['beam', 2], ['saw', 2], ['roll', 1], ['collapse', 0], ['pillar', 1], ['tele', 0], ['btn', 2]], 3], // long
    '4:2': [[['stones', 2], ['bridge', 0], ['saw', 4], ['crush', 0], ['walls', 1], ['beam', 3]], 4],
    '4:3': [[['boost', 0]], 2], // short
    '4:4': [[['btn', 4], ['btn', 2], ['boost', 0], ['beam', 2], ['size', 0], ['saw', 3], ['spikes', 0], ['walls', 2]], 1], // long
    '4:5': [[['walls', 2], ['walls', 1], ['beam', 0], ['saw', 2], ['fakedoor', 0], ['roll', 1]], 3],
    '4:6': [[['tele', 1], ['tele', 0], ['size', 0], ['beam', 3], ['roll', 1], ['saw', 4], ['bridge', 0], ['pillar', 1]], 4], // long
    '4:8': [[['pillar', 0], ['pillar', 1], ['stones', 2], ['collapse', 0], ['btn', 4], ['beam', 2]], 2],
    '4:9': [[['boost', 0], ['saw', 2], ['saw', 4], ['walls', 2], ['crush', 0], ['size', 2], ['beam', 3], ['tele', 0]], 3], // long
    '4:10': [[['saw', 4], ['beam', 2]], 4], // short
    '4:11': [[['btn', 3], ['btn', 4], ['saw', 3], ['roll', 1], ['beam', 2], ['walls', 1], ['size', 0], ['collapse', 0]], 1], // long
    '4:12': [[['size', 1], ['size', 2], ['size', 0], ['saw', 2], ['beam', 3], ['btn', 2]], 2],
    '4:14': [[['fakedoor', 0], ['boost', 0], ['beam', 3], ['saw', 4], ['tele', 0], ['walls', 2]], 4],
    '4:15': [[['bridge', 0], ['stones', 2]], 3], // short
    '4:17': [[['beam', 3], ['saw', 4], ['size', 0], ['walls', 2], ['pillar', 1]], 2], // Signal lost: no narrator, so no warnings either
    '4:16': [[['crush', 0], ['saw', 4], ['btn', 4], ['spikes', 0], ['beam', 3], ['roll', 1], ['pillar', 1], ['boost', 0]], 2], // long: the last run before the boss
  };
  // The continuous levels: 8 to 10 traps in Worlds 1 and 2, 11 to 13 from World 3 on (about 300 tiles from spawn to door in World 5).
  const BIG = {
    '4:19': [[['saw', 2], ['btn', 2], ['walls', 1], ['beam', 0], ['pillar', 1], ['stones', 2], ['saw', 3], ['collapse', 0], ['tele', 0], ['spikes', 0], ['beam', 1], ['bridge', 0], ['fakedoor', 0], ['walls', 2]], 4], // the boss's canvas: fourteen traps he plants one by one (the longest level in the game), every one short enough to clear between two looks of his eyes
    '0:4': [[['tele', 1], ['tele', 0], ['saw', 0], ['btn', 0], ['btn', 2], ['stones', 0], ['crush', 0], ['beam', 1]], 0],
    '0:8': [[['btn', 3], ['btn', 1], ['btn', 2], ['beam', 1], ['bar', 0], ['pillar', 0], ['pillar', 1], ['saw', 3], ['collapse', 0]], 2],
    '0:9': [[['saw', 0], ['saw', 3], ['crush', 0], ['collapse', 0], ['tele', 0], ['bridge', 0], ['stones', 2], ['beam', 0], ['spikes', 0]], 4],
    '0:13': [[['btn', 0], ['beam', 0], ['crush', 0], ['pillar', 1], ['saw', 3], ['btn', 2], ['tele', 0], ['stones', 2], ['bar', 0], ['fakedoor', 0]], 1],
    '1:2': [[['btn', 0], ['size', 1], ['size', 2], ['bar', 0], ['walls', 0], ['walls', 1], ['spikes', 0], ['saw', 0], ['saw', 2]], 2],
    '1:5': [[['bridge', 0], ['stones', 0], ['stones', 2], ['crush', 0], ['roll', 1], ['beam', 1], ['size', 0], ['pillar', 1], ['tele', 0]], 4],
    '1:8': [[['walls', 1], ['crush', 0], ['fakedoor', 0], ['beam', 0], ['saw', 2], ['saw', 3], ['btn', 2], ['size', 2], ['collapse', 0], ['roll', 1]], 0],
    '1:11': [[['saw', 2], ['saw', 3], ['pillar', 0], ['pillar', 1], ['size', 1], ['size', 0], ['walls', 1], ['btn', 1], ['bridge', 0], ['tele', 0]], 3],
    '1:14': [[['size', 1], ['size', 0], ['walls', 1], ['crush', 0], ['saw', 2], ['spikes', 0], ['tele', 1], ['tele', 0], ['stones', 2], ['roll', 1]], 2],
    '2:0': [[['btn', 4], ['beam', 0], ['beam', 3], ['beam', 2], ['saw', 0], ['saw', 2], ['saw', 4], ['bar', 0], ['stones', 2], ['collapse', 0], ['walls', 2]], 1],
    '2:4': [[['tele', 0], ['tele', 1], ['size', 0], ['beam', 2], ['boost', 0], ['btn', 0], ['btn', 4], ['pillar', 1], ['crush', 0], ['saw', 4], ['roll', 1]], 0],
    '2:5': [[['stones', 0], ['stones', 2], ['bridge', 0], ['collapse', 0], ['crush', 0], ['saw', 4], ['walls', 0], ['walls', 1], ['walls', 2], ['btn', 2], ['beam', 3]], 4],
    '2:10': [[['saw', 2], ['saw', 4], ['saw', 3], ['bar', 0], ['size', 1], ['size', 2], ['spikes', 0], ['fakedoor', 0], ['beam', 2], ['boost', 0], ['tele', 0]], 3],
    '2:11': [[['size', 0], ['size', 2], ['pillar', 0], ['pillar', 1], ['beam', 3], ['roll', 1], ['btn', 3], ['btn', 2], ['btn', 4], ['bridge', 0], ['walls', 2]], 2],
    '3:2': [[['btn', 4], ['btn', 2], ['boost', 0], ['beam', 2], ['size', 2], ['saw', 3], ['spikes', 0], ['stones', 2], ['walls', 2], ['crush', 0], ['tele', 0], ['saw', 4]], 4],
    '3:5': [[['tele', 1], ['tele', 0], ['size', 0], ['beam', 3], ['roll', 1], ['pillar', 1], ['saw', 2], ['bridge', 0], ['collapse', 0], ['walls', 1], ['btn', 4], ['beam', 0]], 1],
    '3:9': [[['beam', 3], ['size', 0], ['saw', 4], ['boost', 0], ['fakedoor', 0], ['stones', 2], ['crush', 0], ['walls', 2], ['beam', 2], ['pillar', 1], ['btn', 2], ['roll', 1]], 0],
    '3:11': [[['size', 1], ['size', 2], ['size', 0], ['walls', 1], ['saw', 4], ['saw', 2], ['bridge', 0], ['beam', 3], ['tele', 0], ['collapse', 0], ['btn', 4], ['spikes', 0]], 2],
    '3:15': [[['crush', 0], ['saw', 4], ['btn', 4], ['spikes', 0], ['beam', 3], ['boost', 0], ['walls', 2], ['pillar', 1], ['size', 2], ['roll', 1], ['tele', 0], ['beam', 2]], 3],
    '4:1': [[['fakedoor', 0], ['stones', 2], ['bridge', 0], ['saw', 4], ['crush', 0], ['walls', 1], ['beam', 3], ['btn', 4], ['boost', 0], ['size', 0], ['pillar', 1], ['roll', 1], ['tele', 0]], 2],
    '4:2': [[['boost', 0], ['beam', 3], ['saw', 4], ['btn', 4], ['walls', 2], ['size', 0], ['collapse', 0], ['pillar', 1], ['roll', 1], ['tele', 0], ['stones', 2], ['beam', 2], ['crush', 0]], 2],
    '4:3': [[['btn', 4], ['btn', 2], ['boost', 0], ['beam', 2], ['size', 0], ['saw', 3], ['spikes', 0], ['walls', 2], ['saw', 2], ['bridge', 0], ['fakedoor', 0], ['beam', 3], ['roll', 1]], 1],
    '4:8': [[['saw', 2], ['saw', 4], ['walls', 2], ['crush', 0], ['size', 2], ['beam', 3], ['tele', 0], ['boost', 0], ['pillar', 1], ['btn', 4], ['collapse', 0], ['stones', 2], ['beam', 0]], 3],
    '4:11': [[['size', 1], ['size', 2], ['size', 0], ['saw', 2], ['beam', 3], ['btn', 2], ['walls', 1], ['walls', 2], ['saw', 4], ['bridge', 0], ['roll', 1], ['tele', 0], ['beam', 2]], 4],
  };
  function plan(w, i) {
    const k = w + ':' + i, long = kind(w, i) !== 'door';
    if (long && BIG[k]) return { list: BIG[k][0], e: BIG[k][1] };
    if (HAND[k]) return { list: HAND[k][0].slice(0, 5), e: HAND[k][1] }; // a second part is short: five traps at most
    const r = rng((w + 1) * 7919 + i * 104729 + 1299709), mix = r(), base = 4 + Math.floor(w / 2), n = mix < 0.2 ? 1 + Math.floor(r() * 2) : mix > 0.75 ? base + 2 : base, list = [], pick = pool => pool[Math.floor(r() * pool.length)];
    const lethal = LETHAL.filter(([name, k]) => (FROM[name][k] || 0) <= w);
    while (list.length < n) { const c = pick(r() < 0.28 && list.length > 0 && list.filter(q => HONEST.includes(q)).length < (n >= 5 ? 2 : 1) ? HONEST : lethal), prev = list[list.length - 1]; if (prev && prev[0] === c[0]) continue; if (c[0] === 'fakedoor' && list.some(q => q[0] === 'fakedoor')) continue; list.push(c); }
    return { list, e: Math.floor(r() * 5) };
  }
  // Which level is which kind (numbers as the player sees them). Not listed = one screen, as the level always was.
  //   long   one continuous level: the level's own screen, then, through the wall its door stood by, the run. Every one of these was
  //          checked in every variant: the stretch from its door to its wall can be walked.
  //   mario  one continuous level that is all run (World 3 and World 5 have too few doors by a wall to walk on from)
  //   door   the door leads to a second part of the same level
  //   boss   the last level: after his screen, its door drops you into his canvas (see stage)
  const KIND = [
    { long: [5, 9, 10, 14], door: [3, 7, 11, 13] },
    { long: [3, 6, 9, 12, 15], door: [2, 5, 8, 11, 14] },
    { long: [1], mario: [5, 6, 11, 12], door: [2, 4, 9, 13, 16] },
    { long: [3, 6, 10, 12, 16], door: [2, 5, 9, 13, 17] },
    { long: [3, 4, 9, 12], mario: [2], door: [5, 7, 11, 15, 17, 18], boss: [20] }, // 19 is the tower: 216 m in one piece already
  ];
  function kind(w, i) { const k = KIND[w] || {}; return ['long', 'mario', 'door', 'boss'].find(n => (k[n] || []).includes(i + 1)); }
  // Give a level a run: mode 'long' (walked into), 'door' or 'boss' (behind its door), 'mario' (the level is all run).
  function attach(l, p, mode, where) {
    if (l.tower || l.props || !l.map || l.map.length < 18 || (mode === 'long' && l.map.length !== 18)) throw new Error(`gauntlet: ${where} cannot carry a run`);
    const walk = mode === 'long', runs = new Map(), own = id => !String(id).includes(':');
    if (mode === 'mario') { // the whole level is the run
      const run = stage(p.list, p.e);
      l.long = { traps: p.list, e: p.e, kind: mode, walk: true, runOf: () => run };
      l.ext = A => ({ title: A.title, say: 'one straight line to the door. nothing in the way. trust.', taunt: run.taunt, map: run.map, hazards: run.hazards, tick: run.tick, onButton: run.onButton, onTele: run.onTele, extBot: (v, i, s) => run.bot(v, i, s) });
      return;
    }
    const runOf = base => runs.get(base) || (runs.set(base, stage(p.list, p.e, base, walk, mode === 'boss')), runs.get(base)); // a variant with its own map gets the same run built on to that map
    l.long = { traps: p.list, e: p.e, kind: mode, walk, runOf };
    l.ext = A => { const run = runOf(A.map); return Object.assign({}, A, {
      map: run.map, ownW: A.map[0].length * T, hazards: [...(A.hazards || []), ...run.hazards], extBot: (v, i, s) => run.bot(v, i, s), onExit: run.onExit,
      tick(s, v, G, dt) { if (A.tick && !(s.ext && !walk)) A.tick(s, v, G, dt); run.tick(s, v, G, dt); }, // behind a door the level's own screen is sealed off: its script rests
      onButton(s, id, G, v) { if (own(id)) { if (A.onButton) A.onButton(s, id, G, v); } else run.onButton(s, id, G, v); },
      onTele(s, id, G) { if (own(id)) { if (A.onTele) A.onTele(s, id, G); } else run.onTele(s, id, G); },
    }); };
  }
  if (root.WORLDS && root.WORLDS.length >= 5 && !root.WORLDS[0].levels.some(l => l.ext)) root.WORLDS.forEach((W, w) => W.levels.forEach((l, i) => { const mode = kind(w, i); if (mode) attach(l, plan(w, i), mode, `W${w + 1}-${i + 1}`); }));

  // ---- a run as a level of its own: the quick builder, a friend's code, Chaos ----
  // The catalogue: every trap behaviour, in an order that never changes (codes depend on it: only ever add at the end, up to 36).
  const CAT = [['btn', 0], ['btn', 1], ['btn', 2], ['btn', 3], ['btn', 4], ['beam', 0], ['beam', 1], ['beam', 2], ['beam', 3], ['size', 0], ['size', 1], ['size', 2], ['pillar', 0], ['pillar', 1],
    ['saw', 0], ['saw', 1], ['saw', 2], ['saw', 3], ['saw', 4], ['boost', 0], ['bridge', 0], ['roll', 1], ['bar', 0], ['tele', 0], ['tele', 1], ['fakedoor', 0], ['crush', 0], ['collapse', 0], ['spikes', 0],
    ['walls', 0], ['walls', 1], ['walls', 2], ['stones', 0], ['stones', 2]];
  const NAMES = ['Bridge button', 'Bomb button', 'Trapdoor button', 'Laser switch', 'Runaway button', 'Laser gate', 'Tripwire', 'Falling laser', 'Double gate', 'Shrink buttons', 'Grow and smash', 'Heavy bridge', 'Sinking pillar', 'Fake pillar',
    'Sleeping saw', 'Bobbing saw', 'Charging saw', 'Slam saw', 'Bomb saw', 'Speed boost', 'Shy bridge', 'Ball from behind', 'Shove bar', 'Spike pad', 'Door pad (next part)', 'Fake door', 'Crusher', 'Cracking floor', 'Moving spikes',
    'Wall: walk under', 'Wall: jump through', 'Wall from behind', 'Stepping stones', 'Shy stone'];
  const TIPS = ['press it: it builds the bridge.', 'lights a bomb. keep moving and you are out of the circle.', 'drops the floor. jump the button.', 'switches the laser off. press it.', 'it runs away: press it three times, the last one is behind you.',
    'fires as you arrive. wait it out.', 'a laser at shin height. jump it.', 'a laser bar that comes down on you. wait for it to rise.', 'two gates with a safe pocket between.', 'first button shrinks you, second grows you back. you need to stay small.',
    'the button makes you big: walk through the wall.', 'big breaks the wall, but the bridge after it will not hold you.', 'it sinks under you: do not stand on it.', 'it is not there. walk off the edge instead.',
    'does nothing. just hop it.', 'goes up and down. pass when it is high.', 'revs, then charges the whole floor: stand in the open and jump it.', 'slams down where you were going. stop, then go.', 'revs, comes half way and blows up: back off.',
    'makes you fast. fast lands on the spikes.', 'a gap too wide: stand at the edge and the floor comes to you.', 'an iron ball from eight tiles back. jump when it is at your heels.', 'cannot hurt you. shoves you back until you hop it.',
    'a pad that drops you on the spikes. jump the pad.', 'a wall with a pad through it: this is how you make a level in parts.', 'looks like the exit. it is not.', 'hangs, shakes, falls where you would have been.', 'the floor cracks, then goes. jump from the last tile.',
    'one spike becomes three, toward you. jump early.', 'a spike wall with a low window: walk.', 'a spike wall with a high window: jump.', 'a spike wall from behind: jump when it arrives.', 'honest stones. land, jump, land, jump.', 'the far stone slides away as you jump: jump late.'];
  const ENDS = ['Plain door', 'It runs once', 'It is behind you', 'It blows up', 'Hold the button'];
  const A32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', MAXRUN = 16, N = n => BigInt(n);
  const idx = q => CAT.findIndex(c => c[0] === q[0] && c[1] === q[1]);
  const digits = v => { let sum = 0n; for (let t = v; t > 0n; t /= 32n) sum += t % 32n; return sum % 8n; }; // three bits that catch a typo
  // Ten characters for up to eight traps, twenty for up to sixteen: the traps (base 36), how many, which door, the check.
  function encode(list, e) {
    const long = list.length > 8; let v = 0n; for (let k = list.length - 1; k >= 0; k--) v = v * 36n + N(idx(list[k]));
    v = (v * (long ? 17n : 9n) + N(list.length)) * 5n + N(e); v = v * 8n + digits(v);
    let out = ''; for (let k = 0; k < (long ? 20 : 10); k++) { out = A32[Number(v % 32n)] + out; v /= 32n; } return out;
  }
  function decode(code) {
    const c = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V'); if (c.length !== 10 && c.length !== 20) return null;
    const long = c.length === 20; let v = 0n; for (const ch of c) { const d = A32.indexOf(ch); if (d < 0) return null; v = v * 32n + N(d); }
    const chk = v % 8n; v /= 8n; if (digits(v) !== chk) return null;
    const e = Number(v % 5n); v /= 5n; const n = Number(v % (long ? 17n : 9n)); v /= long ? 17n : 9n; if (n < 1 || n > (long ? 16 : 8) || (long && n < 9)) return null;
    const list = []; for (let k = 0; k < n; k++) { const q = CAT[Number(v % 36n)]; if (!q) return null; list.push(q); v /= 36n; }
    return v === 0n && list.filter(q => q[0] === 'fakedoor').length < 2 ? { list, e } : null;
  }
  function custom(list, e, title) { const L = stage(list, e); L.title = title || 'Trap run'; L.say = 'a friend made this. so: a trap.'; L.code = encode(list, e); L.run = { list, e }; return L; }
  const fromCode = code => { const d = decode(code); return d ? custom(d.list, d.e) : null; };
  const allowed = w => [...LETHAL.filter(([name, k]) => (FROM[name][k] || 0) <= w), ...HONEST];
  const draw = (r, pool, n) => { const list = []; while (list.length < n) { const c = pool[Math.floor(r() * pool.length)], prev = list[list.length - 1]; if ((prev && prev[0] === c[0]) || (c[0] === 'fakedoor' && list.some(q => q[0] === 'fakedoor'))) continue; list.push(c); } return list; };
  // The Daily: its two screens, and behind its door four traps picked by the day (the same for everyone that day).
  function daily(level, n) { const r = rng(n * 2654435761 + 97); attach(level, { list: draw(r, allowed(4), 4), e: Math.floor(r() * 5) }, 'door', 'the Daily'); return level; }
  // Chaos: a quarter of the rooms are a trap room rolled from the run's seed (two traps at first, up to six deep down), and a quarter
  // are a world level with two or three traps behind its door (chaosDoor: null when that level cannot carry a run).
  function chaosDoor(l, seed, depth, w) {
    if (l.tower || l.props || l.outro || l.absent || !l.map || l.map.length !== 18 || (l.variants || []).some(v => v.map && v.map.length !== 18)) return null;
    const r = rng(seed + depth * 104729 + 5), copy = Object.assign({}, l, { ext: undefined, long: undefined, chaosExt: true });
    attach(copy, { list: draw(r, allowed(Math.min(4, Math.max(w, Math.floor(depth / 4)))), 2 + Math.min(1, Math.floor(depth / 8))), e: Math.floor(r() * 5) }, 'door', 'a Chaos room'); return copy;
  }
  function chaosRun(seed, depth, w) { const r = rng(seed + depth * 7919), L = stage(draw(r, allowed(Math.min(4, Math.max(w, Math.floor(depth / 4)))), 2 + Math.min(4, Math.floor(depth / 5))), Math.floor(r() * 5)); L.title = 'Trap room'; L.say = 'i made this one just now. for you.'; return L; }
  root.GAUNTLET = { SEG, stage, plan, kind, LETHAL, HONEST, CAT, NAMES, TIPS, ENDS, MAXRUN, encode, decode, custom, fromCode, daily, chaosRun, chaosDoor };
})(typeof window !== 'undefined' ? window : globalThis);
