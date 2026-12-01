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
      const a = id('a'), z = id('z'), q = { w: 14, hazards: [{ ...btn(x + 3, a), lie: k === 1 || k === 2 ? 1 : 0 }] }; // lie: the bomb and the floor-drop (Ghost stamps them TRAP)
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
      return { w: 22, lethal: 1, hazards: [{ ...btn(x + 2, id('a')), lie: 1 }], map: m => { m.pit(x + 9, x + 12); m.spikes(x + 16, x + 18); },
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
    // A button wired to a crusher: the cable runs to where it will fall. 0: a wall too high to jump stands ahead, and the crusher lands
    // between you and it. It is your step up: press, get out from under it, climb it. 1: it slams down behind you and that is all.
    press(x, k, id) {
      const a = id('a');
      if (k) return { w: 10, lethal: 0, hazards: [{ ...btn(x + 5, a), cable: [x + 2.5, 0] }], onButton: (s, n, G) => G.crusher((x + 2.5) * T, 0.5), bot: () => {} };
      return { w: 16, lethal: 1, hazards: [{ ...btn(x + 5, a), cable: [x + 9, 0] }], map: m => m.fill(x + 10, x + 10, 9, 12, '#'),
        onButton: (s, n, G) => { G.crusher((x + 9) * T, 0.6, true); G.say('step back. or do not. your call.'); },
        bot: (v, i, s) => { const b = hz(v, a); if (b && b.down && !s.go) { if (v.cx > (x + 6.3) * T) left(i); else stop(i); s.n = (s.n || 0) + 1; if (s.n > 170) s.go = 1; } if (s.go) { J(v, i, x + 6.2, x + 7.2); J(v, i, x + 7.7, x + 9.9); } } };
    },
    // A button wired to a bomb at the foot of a wall. Here the bomb is the key: it takes the wall down. Stand outside its circle.
    blastdoor(x, k, id) {
      const a = id('a');
      return { w: 16, lethal: 1, hazards: [{ ...btn(x + 4, a), cable: [x + 9.6, 12.6] }], map: m => m.fill(x + 10, x + 10, 9, 12, '#'),
        onButton: (s, n, G) => { G.boom(x + 10, 11, 2.4, 1.1); G.later(1.1, () => G.collapse(x + 10, x + 10, 9, 12)); G.say('that wall was load-bearing. stand back.'); },
        bot: (v, i, s) => { const b = hz(v, a); if (b && b.down && !s.go) { if (v.cx > (x + 6.4) * T) left(i); else stop(i); s.n = (s.n || 0) + 1; if (s.n > 165) s.go = 1; } } };
    },
    // A button wired to an iron ball on the far side of a wall. The ball takes the wall down and keeps coming: jump it.
    smash(x, k, id) {
      const a = id('a'), b = id('b');
      return { w: 18, lethal: 0, hazards: [{ ...btn(x + 4, a), cable: [x + 16.5, 12.6] }], map: m => m.fill(x + 10, x + 10, 9, 12, '#'),
        onButton: (s, n, G) => { s.on = 1; G.hazard({ type: 'roll', x0: x + 17, x1: x + 0.5, y: 13, speed: 9, gap: 99, id: b }); G.say('incoming. it is on your side. mostly.'); },
        tick: (s, v, G) => { if (s.on && !s.br) { const h = hz(v, b); if (h && h.x > -900 && h.x < (x + 11.4) * T) { s.br = 1; G.collapse(x + 10, x + 10, 9, 12); } } },
        bot: (v, i, s) => { const h = hz(v, b), d = hz(v, a); if (d && d.down && !s.go) { if (v.cx > (x + 7) * T) left(i); else stop(i); if (h && h.x > -900 && h.x - v.cx < 1.5 * T && v.onGround) { i.jPressed = true; s.go = 1; } } } };
    },
    // A bridge of glass over a long drop. The panes are only there while they are lit, and they flicker before they go: wait at the edge for
    // them to come on, then cross in one go. 1: with a pillar in the middle that looks like a place to rest and sinks if you do.
    glass(x, k, id) {
      const far = k ? 11 : 10, q = { w: far + 4, lethal: 1, map: m => { m.pit(x + 3, x + far); m.fill(x + 3, x + far, 13, 13, 'w'); if (k) m.fill(x + 7, x + 8, 13, 17, '#'); } };
      if (k) q.tick = (s, v, G, dt) => { if (v.onGround && v.tx >= x + 7 && v.tx <= x + 8) s.on = 1; if (s.on && (s.n || 0) < 5) { s.t = (s.t || 0) + dt; if (s.t > 0.3) { s.t = 0; G.set(x + 7, x + 8, 13 + (s.n || 0), '.'); s.n = (s.n || 0) + 1; } } };
      q.bot = (v, i, s) => { if (s.go) return; if (v.cx >= (x + 2.3) * T) stop(i); if (v.cx >= (x + 1.5) * T) { if (v.win && s.off) s.go = 1; if (!v.win) s.off = 1; } }; // go only on a light that came on while he stood there: a full lit spell ahead of him
      return q;
    },
    // Coins. They all look the same. 0: an arc of real ones over a pit: they are the jump. 1: the same arc over flat floor, and spikes
    // come up where it sets you down: leave them, walk under. 2: fakes at walking height: they pop and nothing happens. 3: one real coin
    // that is also a bomb's trigger: the circle shows, keep moving.
    coin(x, k, id) {
      const c = (cx, cy, n, fake) => ({ type: 'coin', x: cx, y: cy, id: id(n), fake }), arc = [c(x + 4, 10.1, 'a'), c(x + 5.5, 8.7, 'b'), c(x + 7, 9.3, 'c')];
      if (k === 0) return { w: 12, lethal: 0, map: m => m.pit(x + 4, x + 7), hazards: arc, bot: (v, i) => J(v, i, x + 3, x + 3.9) };
      if (k === 1) return { w: 14, lethal: 0, hazards: arc, bot: () => {},
        tick: (s, v, G) => { if (!s.a && !v.onGround && v.cx > (x + 2.4) * T && v.cx < (x + 6) * T && v.cy < 12 * T) { s.a = 1; G.spikes(x + 8, x + 11, 12); G.say('for three coins? really?'); } } };
      if (k === 2) return { w: 10, lethal: 0, hazards: [c(x + 4, 11.9, 'a', true), c(x + 5.5, 11.9, 'b', true), c(x + 7, 11.9, 'c', true)], bot: () => {} };
      if (k === 3) return { w: 12, lethal: 0, hazards: [{ ...c(x + 5, 11.9, 'a'), lie: 1 }], onButton: (s, n, G) => { G.boom(x + 5, 12, 2.2, 0.7); G.say('that one was a deposit.'); }, bot: () => {} };
      // 4: a pit far too wide to jump, coins hanging over it. The last one is solid: it is the stepping stone. Land on it, jump off it.
      return { w: 15, lethal: 0, map: m => m.pit(x + 4, x + 10), hazards: [c(x + 5, 10.2, 'a'), c(x + 6.5, 9.3, 'b'), { type: 'coin', x: x + 8, y: 11, id: id('c'), solid: 1 }],
        bot: (v, i) => { J(v, i, x + 3.5, x + 3.95); J(v, i, x + 8, x + 9.3); } };
    },
    // A wall like the others: four tiles tall, too high to jump, and nothing to open it with. It is not a wall. Run at it. 1: the same,
    // with a button in front whose cable runs to the wall. The button is the trap (a crusher, on the button); the wall still just breaks.
    softwall(x, k, id) {
      const q = { w: 12, lethal: 0, map: m => m.fill(x + 7, x + 7, 9, 12, '#'), bot: () => {},
        tick: (s, v, G) => { if (!s.b && v.cx > (x + 7) * T - 16 && v.cx < (x + 8) * T && v.cy > 8.5 * T) { s.b = 1; G.collapse(x + 7, x + 7, 9, 12); G.say('oh. that one was drywall.'); } } };
      if (k) { q.hazards = [{ ...btn(x + 3, id('a')), cable: [x + 6.6, 12.6] }]; q.onButton = (s, n, G) => G.crusher((x + 3.5) * T, 0.5); }
      return q;
    },
    // A chain. The first button lets a rubber ball go from behind you. The second button sits between two spikes, where you would not
    // stand, and the ball rolls over it: that one builds the bridge. Press, hop the ball, wait for the bridge.
    domino(x, k, id) {
      const a = id('a'), b = id('b'), r = id('r');
      return { w: 22, lethal: 0, map: m => { m.spikes(x + 7, x + 7); m.spikes(x + 9, x + 9); m.pit(x + 12, x + 18); },
        hazards: [{ ...btn(x + 3, a), cable: [x - 1.5, 12.6] }, { ...btn(x + 8, b), cable: [x + 12, 12.6] }],
        onButton: (s, n, G) => { if (n === 'a') { G.hazard({ type: 'roll', lethal: false, x0: x - 2, x1: x + 11, y: 13, speed: 8, gap: 99, id: r }); G.say('it is rubber. it only wants the other button.'); } else G.set(x + 12, x + 18, 13, '#'); },
        bot: (v, i, s) => { const p1 = hz(v, a), p2 = hz(v, b), h = hz(v, r);
          if (p1 && p1.down && !(p2 && p2.down)) { if (v.cx > (x + 5) * T) left(i); else stop(i); if (h && h.x > -900 && h.x < v.cx && v.cx - h.x < 1.4 * T && v.onGround) i.jPressed = true; }
          if (p2 && p2.down) J(v, i, x + 5.6, x + 6.4); } };
    },
    // A bed of spikes too wide to jump, and a button wired to a crusher above the middle of it. The crusher is the island: press, let it
    // land in the spikes, jump on to it, jump off the far side.
    island(x, k, id) {
      const a = id('a');
      return { w: 17, lethal: 1, hazards: [{ ...btn(x + 3, a), cable: [x + 10, 0] }], map: m => m.spikes(x + 6, x + 12),
        onButton: (s, n, G) => { G.crusher((x + 10) * T, 0.6, true); G.say('you are welcome. this once.'); },
        bot: (v, i, s) => { const b = hz(v, a); if (b && b.down && !s.go) { if (v.cx > (x + 4.6) * T) left(i); else stop(i); s.n = (s.n || 0) + 1; if (s.n > 170) s.go = 1; } if (s.go) { J(v, i, x + 4.8, x + 5.7); J(v, i, x + 9.3, x + 10.9); } } };
    },
    // A button, a low roof and a bed of spikes too wide to jump. The button turns gravity over for a moment: you fall up, walk along the
    // roof over the spikes, and come down on the far side. Keep walking: stop, and you come down in the middle.
    flipwalk(x, k, id) {
      return { w: 20, lethal: 0, hazards: [{ ...btn(x + 3, id('a')), again: 1 }], map: m => { m.fill(x, x + 17, 7, 8, '#'); m.spikes(x + 6, x + 12); }, // the button pops back up: come down on the wrong side and you can press it again
        onButton: (s, n, G) => { s.up = (s.up || 0) + 1; const mine = s.up; G.gravity(-1); G.later(1.25, () => { if (s.up === mine) { s.up = 0; G.gravity(1); } }); G.say('up is a suggestion. keep walking.'); },
        tick: (s, v, G) => { if (s.up && v.cx < (x + 0.8) * T) { s.up = 0; G.gravity(1); } }, bot: () => {} }; // walk back off the end of the roof and gravity returns at once: you land where you started, not in the sky
    },
    // A button that stretches you to twice your height for three seconds, and a laser ahead that you were walking under all along.
    // Tall, your head is in it. Jump the button, or wait until you are yourself again.
    stretch(x, k, id) {
      return { w: 17, lethal: 1, hazards: [btn(x + 3, id('a')), beam(x + 9, 10.9, x + 13, 10.9, {})],
        onButton: (s, n, G) => { G.tall(3); G.say('you look taller. it suits you. mind your head.'); }, bot: (v, i) => J(v, i, x + 1.6, x + 2.4) };
    },
    // Three saws hang still, just above your head, and a button sits on the floor under the middle one. The button does nothing. The
    // habit of hopping buttons is the trap: jump here and you are in the saws. Walk.
    wake(x, k, id) {
      const saw = (sx, n) => ({ type: 'saw', x0: sx, y0: 10.3, x1: sx, y1: 10.3, speed: 1, id: id(n) });
      const q = { w: 14, lethal: 0, hazards: [saw(x + 5, 'a'), saw(x + 7.5, 'b'), saw(x + 10, 'c'), btn(x + 7, id('z'))], bot: () => {} };
      if (!k) { q.onButton = (s, n, G) => G.say('that one does nothing. honestly.'); return q; } // the first time: it really does nothing
      // Every time after, the same three saws and button answer differently (one twist per appearance, never twice in a world):
      const hang = (sx, n, o) => ({ type: 'saw', x0: sx, y0: 10.3, x1: sx, y1: 10.3, speed: 1, id: id(n), ...o });
      const swap = (G, n, h) => { G.remove(id(n)); G.hazard(h); };
      if (k === 1) { // FOLLOW: each saw wakes once you have walked past it, drops and rolls after you. Keep walking.
        const wake = (G, n, sx) => swap(G, n, hang(sx, n + 'w', { x1: x + 13, y1: 12.3, speed: 0.75 }));
        q.onButton = (s, n, G) => { if (s.on) return; s.on = 1; wake(G, 'a', x + 5); G.say('oh. this one does something. keep walking.'); };
        q.tick = (s, v, G) => { if (!s.on) return; if (!s.b && v.cx > (x + 8.8) * T) { s.b = 1; wake(G, 'b', x + 7.5); } if (!s.c && v.cx > (x + 11.3) * T) { s.c = 1; wake(G, 'c', x + 10); } };
      } else if (k === 2) { // LIFT: it really helps. The narrator hates it.
        q.onButton = (s, n, G) => { if (s.on) return; s.on = 1; for (const [m, sx] of [['a', x + 5], ['b', x + 7.5], ['c', x + 10]]) swap(G, m, hang(sx, m + 'u', { y1: 5.5, speed: 1.2 })); G.say('that one lifts them. a gift. do not get used to it.'); };
      } else if (k === 3) { // BREATHE: the last saw starts bobbing down to the floor and back. Wait for it to rise, then walk under.
        q.onButton = (s, n, G) => { if (s.on) return; s.on = 1; swap(G, 'c', hang(x + 10, 'cb', { y1: 12.3, speed: 2.1 })); G.say('the last one is hungry. watch it breathe.'); };
        q.bot = (v, i, s) => { const h = hz(v, id('cb')); if (!h) return; const up = h.y < (s.py === undefined ? h.y : s.py); s.py = h.y; if (v.cx > (x + 8.2) * T && v.cx < (x + 9.4) * T && !(h.y < 11 * T && up)) stop(i); }; // go when it is high and rising
      } else if (k === 4) { // CARDBOARD: all three pop. They were never real. (Hop the button and you still meet them first.)
        q.onButton = (s, n, G) => { if (s.on) return; s.on = 1; for (const m of ['a', 'b', 'c']) G.remove(id(m)); G.say('cardboard. all three. i ran out of budget.'); };
      } else { // GAP: the floor just past the saws drops. Jump it, but only once you are out from under the last saw.
        q.lethal = 1;
        q.onButton = (s, n, G) => { if (s.on) return; s.on = 1; G.collapse(x + 11, x + 12, 13, 17); G.say('that one was the floor. jump AFTER the saws.'); };
        q.bot = (v, i) => J(v, i, x + 10.7, x + 11.1);
      }
      return q;
    },
    // Something heavy hangs over the path, shaking, and does not fall. Everything so far says: wait for it. The floor you are waiting on
    // cracks and goes. Here the answer is to keep moving: it only comes down long after you have gone under it.
    crack(x, k, id) {
      return { w: 14, lethal: 0, bot: () => {},
        tick: (s, v, G, dt) => {
          if (!s.a && v.cx > (x + 0.5) * T) { s.a = 1; G.crusher((x + 9) * T, 9); }
          s.t = v.onGround && Math.abs(v.vx) < 25 && v.cx > (x + 1.5) * T && v.cx < (x + 7.5) * T ? (s.t || 0) + dt : 0;
          if (s.t > 0.55 && !(s.c > 0)) { const tx = v.tx; s.c = 1.2; G.set(tx - 1, tx + 1, 13, 'C'); G.later(0.3, () => G.collapse(tx - 1, tx + 1, 13, 17)); G.say('still waiting? ok.'); }
          if (s.c > 0) s.c -= dt;
        } };
    },
    // A strip of pink gum with a tripwire in the middle of it. You cannot jump while you stand on gum, so you cannot hop the wire from
    // there. The gum is the floor you never touch: jump from before it and clear the whole strip.
    gum(x, k, id) {
      if (k === 1) { // the other answer: a saw bobs at the far end of the strip. You would hop it, but you are stuck to the gum, so stand on
        // the pink and walk under it as it rises. The gum is where you wait, not what you avoid.
        const c = id('c');
        return { w: 14, lethal: 1, hazards: [{ type: 'gum', x0: x + 3, x1: x + 7, y: 13, id: id('g') }, { type: 'saw', x0: x + 9, y0: 10.2, x1: x + 9, y1: 12.3, speed: 1.6, id: c }],
          bot: (v, i, s) => { const h = hz(v, c); if (!h) return; const up = h.y < (s.py === undefined ? h.y : s.py); s.py = h.y; if (v.cx > (x + 6.9) * T && v.cx < (x + 7.7) * T && !(h.y < 11 * T && up)) stop(i); } };
      }
      return { w: 14, lethal: 1, hazards: [{ type: 'gum', x0: x + 4, x1: x + 8, y: 13, id: id('g') }, beam(x + 5.6, 12.55, x + 7.4, 12.55, { id: id('a') })], bot: (v, i) => J(v, i, x + 3.4, x + 3.95) };
    },
    // A pit far too wide to jump, with a fan at the bottom. 0: it is running. Jumping into the pit looks like the end, and is the way: it
    // carries you across. 1: it is off, and the button before the pit, the kind you have learned to hop, is what starts it.
    fan(x, k, id) {
      const f = on => ({ type: 'fan', x: x + 5, y: 17, w: 6, h: 6.5, on, id: id(on ? 'f' : 'o') }), q = { w: 16, lethal: 0, map: m => m.pit(x + 4, x + 11), hazards: [f(!k)], bot: (v, i) => J(v, i, x + 3.4, x + 3.95) };
      if (k) { q.hazards.push(btn(x + 1, id('a'))); q.onButton = (s, n, G) => { G.remove(id('o')); G.hazard(f(true)); G.say('fine. the fan is on. this once.'); }; }
      return q;
    },
    // A crate. 0: a laser gate that only stays off while its button is held down. Stand on the button and it opens; step off and it shuts.
    // The crate holds it for you: push it along until the stop, hop over both. 1: a wall too high to jump. Push the crate to its foot,
    // climb the crate, jump the wall.
    crate(x, k, id) {
      const a = id('a'), z = id('z'), q = { w: 16, lethal: 1 };
      q.tick = (s, v, G) => { if (!s.c && v.cx > (x - 6) * T) { s.c = 1; G.crate(x + 4, 12); } if (!k) { const b = hz(v, a), on = !!(b && b.down); if (on && !s.off) { s.off = 1; G.remove(z); } else if (!on && s.off) { s.off = 0; G.hazard(beam(x + 12.5, 8, x + 12.5, 13, { id: z })); } } };
      q.bot = (v, i) => { if (v.onGround && Math.abs(v.vx) < 20 && v.cx > (x + (k ? 8.3 : 6.4)) * T && v.cx < (x + (k ? 10 : 7.3)) * T) i.jPressed = true; };
      if (k) q.map = m => m.fill(x + 10, x + 10, 9, 12, '#');
      else { q.map = m => m.fill(x + 8, x + 8, 12, 12, '#'); q.hazards = [{ ...btn(x + 7, a), again: 1 }, beam(x + 12.5, 8, x + 12.5, 13, { id: z })]; }
      return q;
    },
    // Icicles you cannot see. They hang under a roof and only show, trembling and dripping, when you are almost under them; then they fall.
    // 0: four in a row. Keep running and each one lands behind you; hesitate and one lands on you. 1: one hangs over the spot where you
    // would wait for the glass bridge. Stop a step short when you hear it crack, let it fall, then go and wait.
    ice(x, k, id) {
      const drop = (dx, n, dud) => ({ type: 'drop', x: dx, y: 8, id: id(n), dud });
      if (!k) return { w: 16, lethal: 0, map: m => m.fill(x + 2, x + 13, 7, 7, '#'), hazards: [drop(x + 4, 'a'), drop(x + 6, 'b', 1), drop(x + 8, 'c'), drop(x + 10, 'd'), drop(x + 12, 'e', 1)], bot: () => {} };
      return { w: 15, lethal: 1, map: m => { m.fill(x, x + 3, 7, 7, '#'); m.pit(x + 4, x + 11); m.fill(x + 4, x + 11, 13, 13, 'w'); }, hazards: [drop(x + 3, 'a')],
        bot: (v, i, s) => { if (s.go) return; if (!s.w) { if (v.cx >= (x + 1.9) * T) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 80) s.w = 1; } return; } if (v.cx >= (x + 3.3) * T) stop(i); if (v.cx >= (x + 2.5) * T) { if (v.win && s.off) s.go = 1; if (!v.win) s.off = 1; } } };
    },
    // A wall of spikes with a window. From the front and low: walk. From the front and high: jump. From behind: jump when it arrives.
    walls(x, k, id) {
      const win = k ? [8, 11] : [11, 12], q = { w: 20, lethal: k ? 1 : 0, ceil: 1 };
      q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + (k === 2 ? 6 : 1)) * T) { s.a = 1; G.hazard({ type: 'wall', x0: k === 2 ? x - 4 : x + 19, x1: k === 2 ? x + 22 : x - 1, y0: win[0], y1: win[1], speed: k === 2 ? 16 : 5, id: id('a') }); if (k) G.say(k === 2 ? 'behind you.' : 'JUMP. jump jump jump.'); } };
      q.bot = (v, i) => { const h = hz(v, id('a')); if (!h || h.x < -900 || !k) return; const d = k === 2 ? v.cx - h.x : h.x - v.cx; if (d > 0 && d < (k === 2 ? 2.6 : 3.6) * T && v.onGround) i.jPressed = true; };
      return q;
    },
    // ===== world signatures (2026-11-28): one idea per world, taught alone, then twisted, then mixed with that world's other traps =====
    // World 1, Warm-up: DRYWALL. Hairline cracks drawn into the floor: there if you look, invisible if you run. k 0: the cracked strip is
    // a slab over a pit and drops when you stand on it: jump it. k 1 (World 5, the betrayal): the cracks lie now. The cracked tiles hold;
    // the clean strip after them is the one that drops. k 2: a cracked wall in your way: the crack means it breaks, walk through it.
    drywall(x, k, id) {
      if (k === 2) return { w: 12, lethal: 0, map: m => m.fill(x + 6, x + 6, 9, 12, '#'), bot: () => {},
        tick: (s, v, G) => { if (!s.h) { s.h = 1; G.hairline(x + 6, x + 6, 9, 12); } if (!s.b && v.cx > (x + 6) * T - 18 && v.cx < (x + 7) * T && v.cy > 8.5 * T) { s.b = 1; G.collapse(x + 6, x + 6, 9, 12); G.say('cracked wall. cracked unc. you match.'); } } };
      const a = k ? x + 8 : x + 5, b = a + 3; // the strip that drops
      return { w: k ? 15 : 12, lethal: 1, map: m => { m.pit(a, b); m.fill(a, b, 13, 13, '#'); },
        tick: (s, v, G) => {
          if (!s.h) { s.h = 1; if (k) G.hairline(x + 3, x + 5, 13, 13); else G.hairline(a, b, 13, 13); }
          if (!s.d && v.onGround && v.cx > a * T + 4 && v.cx < (b + 1) * T - 4 && v.cy < 13 * T) { s.d = 1; G.collapse(a, b, 13, 13); G.say(k ? 'the crack was decor. the clean floor was the lie.' : 'it had a crack. you had a schedule.'); }
        },
        bot: (v, i) => J(v, i, a - 1.4, a - 0.6) };
    },
    // World 2, Touch grass: the SPRINKLER. Water that shoves and never kills: what kills is where it shoves you. k 0: it sits past a pit
    // and sprays back at you. Jump while it is on and you land in the pit: wait for it to stop. k 1, the twin: a pit too wide to jump and a
    // sprinkler behind you spraying forward. Jump while it is off and you fall: wait for the water and let it carry you.
    sprinkler(x, k, id) {
      const a = id('a');
      if (!k) return { w: 15, lethal: 1, map: m => m.pit(x + 6, x + 9), hazards: [{ type: 'jet', id: a, x: x + 11, y: 12, dir: -1, len: 6, hgt: 5, on: 1.5, off: 1.7, wake: 8.5, force: 600 }],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 3) * T) { s.a = 1; G.say('stay hydrated. it is good for you.'); } },
        bot: (v, i, s) => { const h = hz(v, a); if (!s.go) { if (v.cx > (x + 3.5) * T) stop(i); if (h && h.live) s.on = 1; else if (s.on) s.go = 1; } else J(v, i, x + 4.4, x + 5.4); } };
      return { w: 22, lethal: 1, map: m => m.pit(x + 6, x + 14), hazards: [{ type: 'jet', id: a, x: x + 3, y: 12, dir: 1, len: 14, hgt: 4, on: 1.8, off: 1.6, wait: 1.2, wake: 2, force: 460 }],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 2) * T) { s.a = 1; G.say('that gap is too wide. jump anyway. i believe in you.'); } },
        bot: (v, i, s) => { const h = hz(v, a); if (!s.go) { if (v.cx > (x + 4.6) * T) stop(i); if (h && h.live) s.go = 1; } else J(v, i, x + 4.6, x + 5.7); } };
    },
    // World 3, Group chat: the CHAT. Messages pop up over a pit as you come ("typing…" first) and you hop across them. Each is unsent a
    // moment after you land on it, so keep moving. k 0: honest. k 1: one of them already says it was deleted. It was. Hop past it.
    chat(x, k, id) {
      const msg = (x0, x1, text, o) => ({ type: 'msg', x0, x1, y: 13, from: x + 1, text, life: 1.2, ...o });
      const say = line => (s, v, G) => { if (!s.a && v.cx > (x + 2) * T) { s.a = 1; G.say(line); } };
      if (!k) return { w: 24, lethal: 0, map: m => m.pit(x + 4, x + 18), tick: say('new messages. hop on. they do not last.'),
        hazards: [msg(x + 7, x + 9, 'u up?', { at: 0.2 }), msg(x + 13, x + 15, 'trust me', { at: 0.5, me: 1 }), msg(x + 18, x + 18, 'k', { at: 0.8 })],
        bot: (v, i) => { J(v, i, x + 3.3, x + 3.9); J(v, i, x + 9.3, x + 9.9); J(v, i, x + 15.3, x + 15.9); } };
      return { w: 25, lethal: 0, map: m => m.pit(x + 4, x + 20), tick: say('read the chat. all of it.'), // the runner jumps far enough to clear it; a hopper lands on it
        hazards: [msg(x + 7, x + 9, 'omw', { at: 0.2 }), msg(x + 12, x + 13, 'deleted', { at: 0.4, del: 1 }), msg(x + 15, x + 17, 'lol', { at: 0.6, me: 1 }), msg(x + 20, x + 20, 'seen', { at: 0.8 })],
        bot: (v, i) => { J(v, i, x + 3.3, x + 3.9); J(v, i, x + 9.3, x + 9.9); J(v, i, x + 17.3, x + 17.9); } };
    },
    // World 4, Cooked: the FIRE VENT. A grate in the floor that smokes, then fires a column of flame. k 0: one vent that wakes as you come:
    // wait for the flame, then walk. k 1: three vents firing one after another, a rolling wave: go the moment the first goes dark and walk
    // right behind the wave.
    flame(x, k, id) {
      const a = id('a'), vent = (vx, o) => beam(vx + 0.5, 13, vx + 0.5, 9.6, { fire: 1, fw: 12, ...o });
      if (!k) return { w: 11, lethal: 1, hazards: [vent(x + 6, { id: a, on: 1.0, off: 1.7, wake: 5 })], bot: (v, i, s) => gate(v, i, s, a, x + 3.6, 'g'),
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 1) * T) { s.a = 1; G.say('that smoke is decorative. walk.'); } } };
      return { w: 16, lethal: 1, hazards: [vent(x + 5, { id: a, on: 0.9, off: 1.9, wake: 3 }), vent(x + 8, { on: 0.9, off: 1.9, wait: 0.32, wake: 6 }), vent(x + 11, { on: 0.9, off: 1.9, wait: 0.64, wake: 9 })], // all three wake as you reach x + 2.5: the wave starts on you
        bot: (v, i, s) => gate(v, i, s, a, x + 2.8, 'g') };
    },
    // World 5, Final boss: the ECHO. Your own shadow. Cross the red line and it walks your exact path a beat behind you, to the far side.
    // Stop and it catches up. k 0: spikes to hop, keep moving. k 1: a fire vent in the middle. Wait for it BEFORE the line, then go and
    // do not stop: inside the line, waiting is the trap.
    echo(x, k, id) {
      const e = { type: 'echo', x0: x + 3, x1: x + (k ? 16 : 22), lag: k ? 1.1 : 1.4 };
      const say = line => (s, v, G) => { if (!s.a && v.cx > (x + 3) * T) { s.a = 1; G.say(line); } };
      if (!k) return { w: 24, lethal: 0, map: m => { m.spikes(x + 7, x + 7); m.spikes(x + 13, x + 13); m.spikes(x + 19, x + 19); }, hazards: [e], tick: say('that is your replay. it copies you, a second late. stop and it walks into you.'),
        bot: (v, i) => { J(v, i, x + 5.7, x + 6.3); J(v, i, x + 11.7, x + 12.4); J(v, i, x + 17.7, x + 18.4); } };
      const a = id('a'); return { w: 18, lethal: 1, hazards: [e, beam(x + 9.5, 13, x + 9.5, 9.6, { fire: 1, fw: 12, id: a, on: 1.4, off: 2.0, wait: 0.6, wake: 8 })], tick: say('your replay is back. it is faster now. keep moving.'),
        bot: (v, i, s) => gate(v, i, s, a, x + 1.6, 'g') };
    },
    // ===== more props per world (2026-11-28, second pass): each with its own tell, look and sound =====
    // World 1: PIGEONS. A flock sits on the floor ahead. Pigeons never stand on a floor that is not there: the tiles they leave empty are
    // a slab over a pit that drops when you land. k 0: read the birds, jump the empty stretch. k 1 (World 5): they learned too. They sit
    // ONLY on the fake stretch now (they are light), and fly off when you come: remember where they were.
    pigeons(x, k, id) {
      const a = x + 6, b = x + 8, birds = k ? [a, a + 1, b] : [x + 2, x + 3, x + 4, x + 5, x + 9, x + 10, x + 11, x + 12];
      return { w: 15, lethal: 1, map: m => { m.pit(a, b); m.fill(a, b, 13, 13, '#'); }, hazards: [{ type: 'birds', at: birds }],
        tick: (s, v, G) => { if (!s.d && v.onGround && v.cx > a * T + 4 && v.cx < (b + 1) * T - 4 && v.cy < 13 * T) { s.d = 1; G.collapse(a, b, 13, 13); G.say(k ? 'the birds sat there because it is light. you are not light.' : 'the pigeons knew. pigeons always know.'); } },
        bot: (v, i) => J(v, i, a - 1.4, a - 0.6) };
    },
    // World 1: the FAKE WIN. Mid-run, LEVEL COMPLETE: confetti, a fanfare, "you can stop now". Everyone stops on a win screen. Two
    // crushers shake overhead where you would stop. There is no door. Keep walking.
    fakewin(x, k, id) {
      return { w: 12, lethal: 0, bot: () => {},
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 3) * T) { s.a = 1; G.card('LEVEL COMPLETE', 'gg. you can stop running now.'); G.confetti(x + 6, 9); G.crusher((x + 4.6) * T, 1.05); G.crusher((x + 6.9) * T, 1.05); G.later(1.6, () => G.say('the door is that way. also: there was no level complete.')); } } };
    },
    // World 2: the RAKE. A gap to jump, then grass, and in the grass a rake lying tines-up: only the tines show. Step on it and the
    // handle smacks you straight back into the gap you just cleared. Hop the tuft with the metal in it.
    rake(x, k, id) {
      return { w: 16, lethal: 1, map: m => m.pit(x + 3, x + 5), hazards: [{ type: 'rake', x: x + 10, force: 1150 }],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 6) * T) { s.a = 1; G.say('touch grass. go on. touch it.'); } },
        bot: (v, i) => { J(v, i, x + 1.6, x + 2.4); J(v, i, x + 8.6, x + 9.3); } };
    },
    // World 2: FOOTBALLS. Two balls dribbling on the spot, out of step. Pass under one while it is up, stand between them, then the other.
    football(x, k, id) {
      const a = id('a'), b = id('b'), ball = (bx, ph, idv) => ({ type: 'bounce', id: idv, x: bx, per: 1.1, amp: 3.2, r: 17, ph });
      return { w: 13, lethal: 1, hazards: [ball(x + 4, 0, a), ball(x + 8, 0.5, b)],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 1) * T) { s.a = 1; G.say('ball is life. yours, specifically.'); } },
        bot: (v, i) => { for (const id2 of [a, b]) { const h = hz(v, id2); if (!h || h.u === undefined) continue; const d = (h.x - v.cx) / T; if (d < 0.9 || d > 3.2) continue; // predict: will it still be up while you are under it? (hazards run at the world's tempo)
          const per = 1.1 / (v.tempo || 1), ue = h.u + (d - 0.9) / 8.25 / per, ux = h.u + (d + 0.9) / 8.25 / per; if (!(ue > 0.16 && ux < 0.84)) stop(i); } } };
    },
    // World 3: NOTIFICATIONS. Cards slide in along the floor, one after another. Low ones (light) skim the floor: jump them. High ones
    // (dark) fly at head height: walk under, do NOT jump into them. Wait outside the stream for a low one to pass, then go.
    notif(x, k, id) {
      const a = id('a');
      return { w: 13, lethal: 1, hazards: [{ type: 'notif', id: a, x0: x + 2, x1: x + 12, speed: 5, every: 1.6, pat: 'LHH', wait: 0 }],
        tick: (s, v, G) => { if (!s.a && v.cx > (x - 1) * T) { s.a = 1; G.say('the group chat is popping off. head down. or up. depends.'); } },
        bot: (v, i, s) => { const h = hz(v, a); if (s.go) return; if (v.cx > (x + 1) * T) stop(i); if (h && (h.cards || []).some(c => c.low && c.x < (x + 2.5) * T)) s.lo = 1; else if (s.lo) s.go = 1; } };
    },
    // World 4: the GRILL. Grill bars over the floor, and a fire vent right after them. The vent makes you wait. The grill cooks whoever
    // waits on it. Wait BEFORE the grill, then cross both in one go.
    grill(x, k, id) {
      const a = id('a');
      return { w: 12, lethal: 1, hazards: [{ type: 'grill', x0: x + 3, x1: x + 7 }, beam(x + 9.5, 13, x + 9.5, 9.6, { fire: 1, fw: 12, id: a, on: 1.2, off: 1.8, wait: 0.5, wake: 9 })],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 3) * T) { s.a = 1; G.say('stand there and wait for the fire. go on. it is fine.'); } },
        bot: (v, i, s) => gate(v, i, s, a, x + 1.6, 'g') };
    },
    // World 5: the LAG SPIKE. Jump the gap, land in the static: the stream lags, you snap back to before the gap, and the lag ate a tile
    // of the far floor. The second jump has to be a full one. Once only.
    lag(x, k, id) {
      const g = id('g');
      return { w: 15, lethal: 0, map: m => { m.pit(x + 5, x + 8); m.fill(x + 8, x + 8, 13, 13, '#'); }, hazards: [{ type: 'glitch', id: g, x0: x + 8, x1: x + 11, y0: 10, y1: 12 }],
        tick: (s, v, G) => { if (!s.l && G.skin === 'ohio' && v.onGround && v.cx > (x + 8) * T && v.cx < (x + 12) * T && v.cy < 13 * T) { s.l = 1; G.tie('ohio', 'lag spike? on OHIO? he IS the lag spike. go.', 'you cant lag ohio 💀'); return; } // Ohio: already lagging
          if (!s.l && v.onGround && v.cx > (x + 8) * T && v.cx < (x + 12) * T && v.cy < 13 * T) { s.l = 1; G.lag(0.35); G.later(0.36, () => { G.warp(x + 2, 12); G.set(x + 8, x + 8, 13, '.'); G.remove(g); G.say('lag. not my fault. the floor is your fault though.'); }); } },
        bot: (v, i) => J(v, i, x + 3.6, x + 4.4) };
    },
    // ===== last-moment trolls (2026-11-29): a split second the first time, learnable after. The bots prove each one =====
    // LAST STEP: an empty run of floor, and spikes shoot up right in front of your feet at the last moment. The first time they win.
    // After that you jump early: from the scuffed tile (a hairline crack, World 1's tell).
    laststep(x, k, id) {
      const a = x + 6;
      return { w: 11, lethal: 1, bot: (v, i) => J(v, i, x + 3.9, x + 4.4),
        tick: (s, v, G) => { if (!s.h) { s.h = 1; G.hairline(x + 4, x + 4, 13, 13); } if (!s.a && v.cx > (x + 4.45) * T) { s.a = 1; G.spikes(a, a + 1, 12); G.say('they were always there. emotionally.'); } } };
    },
    // LATE FLOOR: a gap with a ledge in the middle, like a stepping stone. The ledge drops the instant you leave the ground: only one full
    // jump from the edge clears the whole gap.
    latefloor(x, k, id) {
      return { w: 13, lethal: 0, map: m => { m.pit(x + 4, x + 8); m.fill(x + 6, x + 7, 13, 13, '#'); }, // honest for the runner, who always jumps from the very edge; it catches the hopper
        tick: (s, v, G) => { if (!s.d && !v.onGround && v.vy < 0 && v.cx > (x + 2.5) * T && v.cx < (x + 6) * T) { s.d = 1; G.collapse(x + 6, x + 7, 13, 13); G.say('the ledge saw you coming. it left.'); } },
        bot: (v, i) => J(v, i, x + 3.3, x + 3.9) };
    },
    // FAKE DEATH: on an empty floor the stream shows SKILL ISSUE. It is not over: "jk. RUN." and a ball rolls in from behind. Whoever
    // stops to sulk is flattened. Keep running through the fake.
    fakedeath(x, k, id) {
      return { w: 16, lethal: 0, bot: () => {},
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 3) * T) { s.a = 1; G.fakeDeath(); G.later(0.2, () => G.hazard({ type: 'roll', x0: x - 3, x1: x + 18, y: 13, speed: 6.2, gap: 99 })); } } };
    },
    // THE DISH (World 1, the backdrop comes alive): a satellite dish on a pole, part of the rooftop clutter. As you come it turns to face
    // you, its rim glows, and it fires a laser down onto the floor in front of it. Wait for the shot, then walk past while it cools.
    dish(x, k, id) {
      const a = id('a');
      return { w: 12, lethal: 1, hazards: [{ type: 'dish', x: x + 9, y: 9.6, beam: a }, beam(x + 9.4, 10.4, x + 4.5, 13.3, { id: a, on: 0.8, off: 1.7, wait: 0.45, wake: 7.5 }) /* steep: it crosses the floor at body height */],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 2) * T) { s.a = 1; G.say('nice dish. it gets wifi. and you.'); } },
        bot: (v, i, s) => gate(v, i, s, a, x + 2.2, 'g') };
    },
    // ===== silly but it makes sense (2026-11-29): props that lie politely, push you back to redo it, or help in the scariest way =====
    // JUMP HERE: a friendly sign at the edge of a gap says JUMP HERE. It stands on the one tile that drops. The real take-off is a tile
    // earlier, and the sign falls in with you.
    sign(x, k, id) {
      const t = x + 4, g = id('g');
      return { w: 13, lethal: 0, map: m => { m.pit(x + 5, x + 8); m.fill(t, t, 14, 17, '.'); }, hazards: [{ type: 'sign', id: g, x: t, text: 'JUMP HERE', arrow: 1 }],
        tick: (s, v, G) => { if (!s.d && !v.onGround && v.vy < 0 && Math.abs(v.cx - (t + 0.5) * T) < 46 && v.cy < 13 * T - 30) { s.d = 1; G.poke(g); G.set(x + 5, x + 8, 13, '#'); G.voice('sg1'); return; } // v2.47: you jumped HERE. your head hits the sign and it falls over the pit: a bridge
          if (!s.d && v.onGround && v.cx > t * T + 2 && v.cx < (t + 1) * T && v.cy < 13 * T) { s.d = 1; G.collapse(t, t, 13, 13); G.say('the sign was very confident. so were you.'); } },
        bot: (v, i) => J(v, i, x + 3.7, x + 3.98) };
    },
    // THE BOUNCER: a velvet rope and a big man in sunglasses. Walk into him and he shoves you back down the street ("not on the list").
    // It never kills: you just do the stretch again. The way in: over his head.
    bouncer(x, k, id) {
      return { w: 12, lethal: 1, hazards: [{ type: 'bouncer', x: x + 7 }], // "lethal" here means it stops the runner: he never gets past
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 2) * T) { s.a = 1; G.say('velvet rope. very exclusive. you are not on the list.'); } },
        bot: (v, i, s) => { const h = v.hazards.find(q => q.type === 'bouncer'); if (!h || s.go || v.cx < (x + 4.4) * T) return; stop(i); if (!s.hop && v.onGround) { s.hop = 1; i.jPressed = true; return; } if (s.hop) i.j = false; if (s.hop && v.onGround && h.jy > 40) s.go = 1; } }; // v2.47: he copies your jumps. hop, and while he is up, run under him
    },
    // THE HELPFUL SAW: a gap far too wide to jump, and a plank hanging over it on two ropes. Then a saw comes flying at you. It is not
    // for you: it cuts the ropes and the plank drops into place. Wait for the scary thing; it builds your bridge.
    helpsaw(x, k, id) { // CHAIN REACTION (v2.50): a gap too wide to jump, a button, and on the far side something tall from this world (a ladder, a lamp
      // post, a drying rack, a nimbu-mirchi pole, a ring light). Press it: something from this world comes flying (a cricket ball, a football, a chappal,
      // a belan, a controller), knocks the tall thing over the gap as a bridge, drops, and rolls straight back at you. Jump it, then cross
      const a = id('a'), b = id('b');
      return { w: 20, lethal: 1, map: m => m.pit(x + 5, x + 11), hazards: [btn(x + 2, b), { type: 'chain', id: a, x0: x + 5, x1: x + 11, base: x + 12.5, from: x + 26, dom: [{ base: x + 17.5, H: 3.4, kind: 'd2' }, { base: x + 15, H: 4.6, kind: 'd1' }] }], // v2.51: three in a row, then the bridge
        onButton: (s, n, G) => { G.poke(a); },
        bot: (v, i, s) => { if (s.go) return; const h = hz(v, a), r = v.hazards.find(q => q.type === 'roll' && q.pj); if (v.cx > (x + 4.3) * T) stop(i); if (!(h && h.ret)) return; if (r && r.x > -900) s.seen = 1; if (r && r.x > v.cx - 30) { stop(i); if (r.x - v.cx < 1.6 * T && v.onGround) i.jPressed = true; } else if (s.seen) s.go = 1; } };
    },
    // THE DROP (v2.50): pass the line and something enormous from this world comes down (a wrecking ball, a tree log, an AC unit, a pressure
    // cooker, a monitor), nineteen tiles wide: you cannot outrun it. The same moment the floor cracks open three tiles ahead. Get in the hole.
    wreck(x, k, id) {
      const a = id('a'), hx = x + 9;
      return { w: 22, lethal: 1, hazards: [{ type: 'slam', id: a, x0: x, x1: x + 18, hx, trig: x + 6 }],
        bot: (v, i, s) => { const h = hz(v, a); if (!h || !h.on || s.out) return; const c = (hx + 1) * T; if (h.done) { if (v.cy > 13 * T) { if (v.onGround) i.jPressed = true; } else s.out = 1; return; } if (v.cx > c + 6) left(i); else if (v.cx > c - 6) stop(i); } };
    },
    // THE CHASE (v2.51): pass the line and a giant one of this world's things (a cricket ball, a football, mom's chappal, a belan, a controller)
    // rolls in from behind, too big to jump. Ahead: a small hole (it looks like a pit to jump) and then a pit far too wide to jump. Get in the hole:
    // it rolls right over you, drops into the wide pit and fills it. Then walk across it.
    chase(x, k, id) {
      const a = id('a'), hx = x + 10;
      return { w: 30, lethal: 1, map: m => { m.fill(hx, hx + 1, 13, 14, '.'); m.pit(x + 20, x + 26); }, hazards: [{ type: 'chaser', id: a, trig: x + 3, start: x - 5, R: 2.4, speed: 9.6, p0: x + 20, p1: x + 26 }],
        bot: (v, i, s) => { const h = hz(v, a); if (!h || !h.on || s.out) return; const c = (hx + 1) * T; if (h.sunk) { if (v.cy > 13 * T) { if (v.onGround) i.jPressed = true; } else s.out = 1; return; } if (v.cx > c + 6) left(i); else if (v.cx > c - 6) stop(i); } };
    },
    // MOON BOOTS (v2.51): a bubble with a moon in it, and a wall too tall to jump. Walk into the bubble: low gravity for a few seconds. Over the wall you
    // float, and float, and float, past the spikes behind it if you are lucky. Avoid the suspicious bubble, and the wall is a wall.
    moon(x, k, id) {
      return { w: 20, lethal: 0, map: m => { m.fill(x + 8, x + 8, 8, 12, '#'); m.spikes(x + 9, x + 11); }, hazards: [{ type: 'moon', x: x + 3, id: id('a') }], bot: (v, i) => J(v, i, x + 6.3, x + 6.9) };
    },
    // THE KICK (v2.52): one decision, the whole stretch answers. A ball at the start. Kick it (walk into it) and it rolls ahead: it knocks the pole
    // over the gap (your bridge), presses the button that opens the wall (and wakes the crusher in the doorway: do not tailgate it), and drops into the last
    // pit and fills it. Do not kick it and the gap is too wide: walk back and kick it. Nothing here can lock you out.
    kick(x, k, id) {
      const a = id('a'), b = id('b');
      return { w: 40, lethal: 0, map: m => { m.pit(x + 10, x + 15); m.fill(x + 24, x + 24, 8, 12, '#'); m.pit(x + 31, x + 36); }, hazards: [{ type: 'kick', id: a, x: x + 3, pole: x + 9.5, g0: x + 10, g1: x + 15, p0: x + 31, p1: x + 36 }, btn(x + 21, b)],
        onButton: (s, n, G) => { if (n === 'b' && !s.o) { s.o = 1; G.collapse(x + 24, x + 24, 8, 12); G.crusher((x + 24.5) * T, 0.9, true); } },
        bot: (v, i, s) => { const h = hz(v, a); if (!h) return; if (!h.bridge && v.cx > (x + 9.2) * T && v.cx < (x + 16) * T) stop(i); if (!h.sunk && v.cx > (x + 30.3) * T && v.cx < (x + 37) * T) stop(i); if (h.bridge && !s.w && v.cx > (x + 20.6) * T) { s.n = (s.n || 0) + 1; if (s.n < 120 * 2.4) stop(i); else s.w = 1; } J(v, i, x + 23, x + 23.4); } };
    },
    // THE FORK (v2.52): a wall too tall to jump, and two pads: one on the floor, one up on a ledge. One sends you past the wall; the other sends you back
    // to the start of this stretch (not dead: choose again). This world's tell animal sits by the real one.
    fork(x, k, id) {
      const real = k ? [x + 12, 12] : [x + 10, 9], fake = k ? [x + 10, 9] : [x + 12, 12]; // the floor pad sits past the ledge, under nothing: you never have to cross it to reach the ledge
      return { w: 19, lethal: 0, map: m => { m.fill(x + 14, x + 14, 6, 12, '#'); m.fill(x + 9, x + 11, 10, 10, '#'); },
        hazards: [{ type: 'tele', x: real[0], y: real[1], to: [x + 16, 12], id: id('a') }, { type: 'tele', x: fake[0], y: fake[1], to: [x + 1, 12], id: id('b') }, { type: 'tell', x: real[0] + (k ? -1.2 : 1.2), y: real[1] + 1 }],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 1.5) * T) { s.a = 1; G.say('two doors. one is real. i will not say which. it is the other one.'); } if (!s.b && v.cx < (x + 2) * T && s.a && v.cx > 0 && s.seen) { s.b = 1; G.say('back to the start. the door was lying. like me.'); } if (v.cx > (x + 5) * T) s.seen = 1; },
        bot: k ? () => {} : (v, i) => { J(v, i, x + 7.2, x + 7.8); } };
    },
    // THE FLIP (v2.52): one long pit, two sets of platforms that are never both there. Headbutt the hanging switch mid-jump: the set under you vanishes,
    // the next one appears. Wrong flip? headbutt it again.
    flip(x, k, id) { // platforms 4 wide, gaps 2: a jump from the switch end lands on the next one at every world's tempo
      const A = [[x + 4, x + 7], [x + 16, x + 19], [x + 28, x + 31]], B = [[x + 10, x + 13], [x + 22, x + 25]], sw = [x + 7, x + 13, x + 19, x + 25];
      return { w: 34, lethal: 1, map: m => { m.pit(x + 4, x + 31); for (const [a, b] of A) m.fill(a, b, 13, 13, '#'); }, hazards: [{ type: 'flip', id: id('a'), A, B, sw }],
        bot: (v, i) => { for (const t of sw) J(v, i, t - 0.7, t + 0.95); } };
    },
    // SKIP AD (v2.50): an ad wall in the way, counting down. At zero its Skip button drops onto the floor, and runs away every time you reach it:
    // back, forth, back. The fourth time it is pressed and the ad is gone.
    skipad(x, k, id) {
      const a = id('a');
      return { w: 15, lethal: 0, map: m => m.fill(x + 12, x + 12, 6, 12, '#'), hazards: [{ type: 'ad', id: a, wall: x + 12, from: x + 3, stops: [x + 10, x + 4, x + 9, x + 1] }],
        bot: (v, i, s) => { const h = hz(v, a); if (!h || h.gone) return; if (!h.ready) { if (v.cx > (x + 8) * T) stop(i); return; } const t = (h.stop + 0.5) * T; if (v.cx < t - 8) { i.r = true; i.l = false; } else if (v.cx > t + 8) left(i); else stop(i); } };
    },
    // DO NOT PRESS (v2.47): a wall too tall to jump, and before it a big red button that says DO NOT PRESS. The button is the door.
    // The careful ones jump over it, meet the wall, and walk back to press it.
    dnp(x, k, id) {
      const a = id('a');
      return { w: 13, lethal: 0, map: m => m.fill(x + 9, x + 9, 9, 12, '#'), hazards: [{ ...btn(x + 4, a), big: 'DO NOT PRESS' }],
        onButton: (s, n, G) => { s.p = 1; G.collapse(x + 9, x + 9, 9, 12); G.voice('dnp'); },
        tick: (s, v, G) => { if (!s.p && !s.w && v.cx > (x + 7.6) * T) { s.w = 1; G.say('you did not press it. respect. the wall respects you too. it is staying.'); } },
        bot: () => {} };
    },
    // THE BANANA PEEL (v2.47): a peel on the floor, spikes a few tiles on. Step on it and you skid fast, straight at them: jump mid-skid,
    // or jump the peel and walk like a normal person.
    peel(x, k, id) {
      return { w: 14, lethal: 0, map: m => m.spikes(x + 9, x + 10), hazards: [{ type: 'peel', x: x + 3, id: id('a') }],
        bot: (v, i) => { J(v, i, x + 1.6, x + 2.1); J(v, i, x + 7.4, x + 8.1); } };
    },
    // THE 2 AM ENERGY DRINK (v2.47): a pit too wide for unc's legs and a can on the floor before it. Walk over it and he chugs it: HYPER
    // (faster, higher, legs everywhere). Jump the can because it looks like a trap, and the pit is too wide.
    drink(x, k, id) {
      return { w: 17, lethal: 0, map: m => m.pit(x + 7, x + 13), hazards: [{ type: 'can', x: x + 3, id: id('a') }], bot: (v, i) => J(v, i, x + 6.1, x + 6.7) };
    },
    // THE FOUNTAIN (World 2): a pit far too wide to jump, and a park fountain at the bottom of it. Jumping into a fountain looks like a
    // mistake. It carries you across.
    fountain(x, k, id) {
      return { w: 16, lethal: 0, map: m => m.pit(x + 4, x + 11), hazards: [{ type: 'fan', x: x + 5, y: 17, w: 6, h: 6.5, on: true, style: 'water', id: id('f') }],
        tick: (s, v, G) => { if (!s.a && v.cx > (x + 1) * T) { s.a = 1; G.say('the fountain is decorative. do not jump in. please jump in.'); } },
        bot: (v, i) => J(v, i, x + 3.4, x + 3.95) };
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
    else if (e === 5) q.tick = (s, v, G) => { if (!s.a && v.cx > (dx - 1.3) * T) { s.a = 1; G.card('LEVEL CLEARED ✓', 'jk.'); G.warp(dx - 10, 12); G.say('you believed a checkmark. in this game.'); } };
    return q;
  }

  // ---- a trap run: the traps in a row with breathing room between them, then the door. Alone it is a level of its own (the tests use
  //      that). Given `base` (a level's own map) it is built on to the right of that map and the two are one level:
  //      walk = true   the level's door stands by its right wall: touch it and it runs to the far end, the wall opens, you walk on;
  //      walk = false  the level's door is somewhere else (or does tricks): it takes you in and lets you out at the start of the run ----
  function stage(list, e = 0, base, walk, boss) {
    const x0 = base ? base[0].length : 0; let x = x0 + (boss ? 11 : base ? 6 : 8), pi = 0;
    const parts = list.map(([name, k], n) => { const q = SEG[name](x, k || 0, t => n + ':' + t); q.x0 = x; q.n = n; q.name = name; q.k = k || 0; x += q.w + (boss ? 7 : 3); return q; });
    const covers = boss ? [x0 + 5, ...parts.map(q => q.x0 + q.w + 2)] : []; // the boss's canvas: a four-tile shelter before the first trap and after every one
    if (boss) for (const q of parts) { // and he adds each trap's props only as you come to it
      const hzs = q.hazards || [], t0 = q.tick; q.hazards = [];
      q.tick = (s, v, G, dt) => { if (!s.shown && v.cx > (q.x0 - 13) * T) { s.shown = 1; hzs.forEach((h, k) => G.later(k * 0.14, () => G.hazard(h))); if (q.n % 4 === 3) { G.flipScreen(2); G.card(q.n === 3 ? 'HE TURNS THE STREAM OVER' : 'AND AGAIN', 'same level. other way up. two seconds.'); } } if (t0) t0(s, v, G, dt); };
    }
    const dx = x + 8; if (boss) covers.push(dx - 6); // the last act: one more shelter, then the door
    const COLS = dx + 11, ex = exit(e, dx, () => pi), all = [...parts, { ...ex, x0: dx - 6, w: 99, n: parts.length, name: 'exit' }], line = SAY[(x0 + dx) % SAY.length];
    const begin = (G, own) => { // the run wakes up: its fake doors appear, and the real door takes its place at the far end
      G.ext(); G.calm(); for (const q of parts) if (q.door) G.addPortal(q.door, 12, true);
      if (own === undefined) pi = ex.nodoor ? -1 : G.addPortal(dx, 12); else { pi = own; if (ex.nodoor) G.killPortal(own); else G.movePortal(own, dx, 12, 1.1); }
      if (boss) { G.bossCanvas(x0, dx); G.card('PHASE 3 · HIS CANVAS', 'he plants it as you run. eyes every 10 s: get under a shelter.'); }
    };
    let ox = 0; if (base) base.forEach(r => { const k = r.indexOf('O'); if (k >= 0) ox = k; });
    const start = { n: parts.length + 1, name: 'start', x0: -99, w: 0, tick: (s, v, G) => {
      if (s.a) return;
      if (!base) { s.a = 1; begin(G); }
      else if (walk && Math.abs(v.cx - (ox + 0.5) * T) < 70 && v.cy > 8.5 * T && v.cy < 13 * T) { s.a = 1; begin(G, 0); G.collapse(x0 - 1, x0 - 1, 9, 12); G.say(line); }
    } };
    all.push(start);
    if (boss) all.push({ n: parts.length + 2, name: 'finale', x0: -99, w: 0, tick: (s, v, G) => { if (!s.a && v.cx > (dx - 12) * T) { s.a = 1; G.card('END THE STREAM', 'the door. hide once more, then walk out.'); } } });
    const route = k => (s, id, G, v) => { const n = String(id).split(':'), q = n[0] === 'x' ? all[parts.length] : all[+n[0]]; if (q && q[k]) q[k](s[q.n] || (s[q.n] = {}), n[1], G, v); };
    const roof = parts.some(q => q.ceil); // spike walls need a roof to hang from
    let map = B(m => { if (roof && !base) m.ceiling(); if (!base) m.put(2, 12, 'P'); for (const q of parts) if (q.map) q.map(m); for (const c of covers) m.fill(c, c + 3, 9, 10, 'H'); }, COLS, 18);
    if (base) map = base.map((own, y) => own + (y >= 18 ? '.'.repeat(COLS - x0 - 1) + '#' : y === 0 && roof ? '#'.repeat(COLS - x0) : map[y].slice(x0))); // a tall level: the run is in its top 18 rows, with a drop under it
    return {
      title: 'trap run', say: 'everything ahead is safe. probably.', taunt: 'that was the same trap as last time. it will be the same next time.', parts: all, map,
      hazards: all.flatMap(q => q.hazards || []),
      tick(s, v, G, dt) { for (const q of all) if (q.tick) q.tick(s[q.n] || (s[q.n] = {}), v, G, dt); },
      onButton: route('onButton'), onTele: route('onTele'),
      roast(cx) { const q = parts.find(q => cx >= (q.x0 - 1.5) * T && cx < (q.x0 + q.w + 2.5) * T), r = q && ROAST[q.name + q.k]; if (!r) return null; q.died = (q.died || 0) + 1; return q.died <= 2 ? r[q.died - 1] : null; }, // the first two deaths at a trap get that trap's own two lines; after that his usual (spoken) ones
      onExit: base && !walk ? (s, G, q) => { if (s.ext) return false; q.dead = true; begin(G); G.warp(x0 + 2, 12); G.say(line); return true; } : null,
      bot(v, i, s) {
        const st = s.bot || (s.bot = {}); i.l = false; i.r = true; i.j = true; i.jPressed = false;
        for (const q of all) if (q.bot && v.cx >= (q.x0 - 2.5) * T && v.cx < (q.x0 + q.w + 1.5) * T) q.bot(v, i, st[q.n] || (st[q.n] = {}));
        if (boss && !st.raw) { // wait under every shelter until his eyes have fired once, then go: that leaves a full ten seconds for the next trap
          const c = covers.find(c => v.cx > (c + 0.7) * T && v.cx < (c + 3.3) * T), bz = v.hazards.find(h => h.type === 'boss');
          if (c !== undefined && !st['c' + c]) { stop(i); i.jPressed = false; if (bz && bz.fire) st.f = c; else if (st.f === c) st['c' + c] = 1; }
        }
      },
    };
  }

  // ---- which traps go where. Fixed lists, written by a seeded shuffle: the same for every player, every time ----
  const LETHAL = [['chase', 0], ['wreck', 0], ['wake', 5], ['gum', 1], ['btn', 2], ['btn', 4], ['beam', 0], ['beam', 1], ['beam', 2], ['beam', 3], ['size', 0], ['size', 2], ['pillar', 1], ['saw', 2], ['saw', 3], ['saw', 4], ['boost', 0], ['bridge', 0], ['roll', 1], ['tele', 0], ['fakedoor', 0], ['crush', 0], ['collapse', 0], ['spikes', 0], ['walls', 1], ['walls', 2], ['press', 0], ['blastdoor', 0], ['glass', 0], ['glass', 1], ['island', 0], ['stretch', 0], ['gum', 0], ['crate', 0], ['crate', 1], ['ice', 1], ['drywall', 0], ['drywall', 1], ['sprinkler', 0], ['sprinkler', 1], ['flame', 0], ['flame', 1], ['echo', 1], ['pigeons', 0], ['pigeons', 1], ['rake', 0], ['football', 0], ['notif', 0], ['grill', 0], ['laststep', 0], ['dish', 0], ['bouncer', 0], ['helpsaw', 0]];
  const HONEST = [['wake', 1], ['wake', 2], ['wake', 3], ['wake', 4], ['btn', 0], ['btn', 1], ['btn', 3], ['size', 1], ['pillar', 0], ['saw', 0], ['saw', 1], ['bar', 0], ['tele', 1], ['walls', 0], ['stones', 0], ['stones', 2], ['press', 1], ['smash', 0], ['coin', 0], ['coin', 1], ['coin', 2], ['coin', 3], ['softwall', 0], ['softwall', 1], ['domino', 0], ['flipwalk', 0], ['coin', 4], ['wake', 0], ['crack', 0], ['fan', 0], ['fan', 1], ['ice', 0], ['drywall', 2], ['chat', 0], ['chat', 1], ['echo', 0], ['fakewin', 0], ['lag', 0], ['fakedeath', 0], ['latefloor', 0], ['fountain', 0], ['sign', 0]];
  const ROAST = {
    sign0: ['you trusted a sign. a yellow one. with an arrow.', 'jump a tile BEFORE the sign. the sign is the trap.'], helpsaw0: ['you pressed a random button and then stood there. like it owed you money.', 'it came back. nothing that leaves you ever comes back. except this. to hurt you.'], wreck0: ['the floor literally opened up for you. you said no thanks.', 'it was bigger than the level. you still tried to outrun it. unc cardio.'], chase0: ['you cannot outrun it. nobody outruns it. not in this game, not in life.', 'there was a hole right there. you jumped over your only friend.'],
    laststep0: ['they came up the second you got there. they will again. jump early.', 'the scuffed tile is where you jump. you are welcome.'], latefloor0: ['you hopped to the ledge. the ledge hopped away.', 'one big jump. from the edge. the whole gap.'],
    dish0: ['the dish was facing you. dishes do not face people.', 'wait for the shot. then walk.'],
    pigeons0: ['even the animals knew that floor was fake. you did not.', 'animals: 1. unc: 0.'], pigeons1: ['they sat on the fake floor because they weigh nothing. you weigh something.', 'the birds changed the rules. like me.'],
    rake0: ['stepped on a rake. in 2026. iconic.', 'the tines were showing. the grass was hiding the rest.'], football0: ['you walked into a bouncing ball. on purpose? be honest.', 'go under it when it goes UP.'],
    notif0: ['low ones you jump. high ones you walk under. you invented a third option.', 'muted the chat? no. died to the chat.'], grill0: ['you waited on the grill. for the fire. on the grill.', 'medium well. wait BEFORE the bars.'],
    drywall0: ['it had a hairline crack. you had a deadline.', 'look down sometimes. the floor was talking.'], drywall1: ['you trusted the crack. the crack was a lie. growth.', 'clean floor. dirty trick.'],
    sprinkler0: ['you jumped into a sprinkler. a garden sprinkler.', 'the water said wait. you said go.'], sprinkler1: ['too wide to jump. you jumped. the water was RIGHT there.', 'you needed the sprinkler. you ghosted the sprinkler.'],
    flame0: ['it smoked. you walked. in that order.', 'the vent cleared its throat first.'], flame1: ['walk behind the wave, not in it.', 'three vents. one rhythm. zero patience.'], echo1: ['you waited inside the line. your shadow did not.', 'time it from outside the line. then never stop.'],
    btn0: ['you jumped the one helpful button. trust issues: achieved.', 'the bridge was a gift. you declined.'], btn1: ['the circle was RIGHT THERE. it has a radius and everything.', 'you stood in the red circle. on purpose?'],
    btn2: ['buttons are friends. that one was a frenemy.', 'it drops the floor. it literally only does that.'], btn3: ['one button. one laser. you chose laser.', 'the off switch was on the floor. like your run.'],
    btn4: ['it moved. you did not adapt.', 'chase the button, unc. cardio.'], beam0: ['lasers have a schedule. you have none.', 'patience diff.'], beam1: ['shin height. you have shins.', 'tripped on light. new low.'],
    beam2: ['it came down. you were under it. math.', 'look up sometimes.'], beam3: ['one gate you can do. two, apparently not.', 'the pocket between them was safe. was.'],
    size0: ['wrong size for that laser. small goes under. big does not.', 'the buttons were labelled by vibes. you guessed vibes wrong.'], size2: ['the bridge said "max load: not you".', 'heavy is the head. and everything under it.'],
    pillar0: ['it sinks. you waited to make sure.', 'you stood there like it was a bus stop.'], pillar1: ['you trusted a pillar. in THIS game.', 'that pillar was a suggestion.'],
    saw0: ['it does nothing. you still lost to it.', 'the harmless one. iconic.'], saw1: ['up, down, up, down. you: in.', 'timing diff.'], saw2: ['it revved. that was the warning. that was all of it.', 'you heard it start. you stayed.'],
    saw3: ['it landed where you were going. it reads your mind. short read.', 'stop. let it land. go. three steps.'], saw4: ['it explodes. the circle told you. the circle never lies.', 'saw AND bomb. i spoil you.'],
    roll1: ['"behind you" was not a joke.', 'i said behind you. i even said "really".'], tele0: ['you took the pad. the pad took you to spikes. fair trade.', 'portals are not a taxi.'],
    boost0: ['speed boost. straight into the spikes. efficient.', 'you pressed "go faster" in a spike zone.'], bridge0: ['the land was coming. you could not wait two seconds.', 'stand still: bridge. jump: funeral.'],
    stones0: ['those were the honest ones. the HONEST ones.', 'land, jump, land, jump. you did land, fall.'], stones2: ['the stone moved. stones do that now.', 'you jumped early. it left early. you two should talk.'],
    fakedoor0: ['wrong portal. the other one. no, the other other one.', 'two portals. you picked with your heart.'], crush0: ['shadow on the floor. thing in the sky. you connected zero dots.', 'it fell where you would be. you were.'],
    collapse0: ['it cracked first. cracks are a hint.', 'jump from the solid bit. the SOLID bit.'], spikes0: ['the spikes moved closer. they missed you.', 'jump earlier. they like to meet you halfway.'],
    walls0: ['you jumped. into a wall of spikes you could walk under.', 'low window. low effort. still no.'], walls1: ['i said JUMP. three times.', 'the window was up there. you were down here.'], walls2: ['from behind. again. you never learn and i love that.', 'check your six. you have a six.'],
    press0: ['you stood under it. the thing with teeth. under it.', 'step back. let it land. climb it. it is furniture.'], blastdoor0: ['the bomb opens the wall. it does not need your help.', 'stand back means back.'],
    smash0: ['the ball was on your team. you lost to your own teammate.', 'jump the ball. it is a ball.'], glass0: ['the glass was off. it flickers first. it literally warns you.', 'wait for the light. then go. two steps.'],
    glass1: ['you stopped on the pillar for a little rest. rest in peace.', 'do. not. stop.'], coin0: ['the coins were the jump. you ignored free directions.', 'follow the money. for once.'],
    coin1: ['for three coins. worth nothing. i checked.', 'coins over flat ground. think about it. take your time.'], coin3: ['that coin had a fuse. most do not. that one did.', 'you stood there admiring your +0.'],
    coin4: ['that coin holds your whole weight. you gave it none.', 'the pit is too wide. the coin is the plan.'], softwall1: ['you pressed it and WAITED. good student. wrong school.', 'the wall was drywall. the button was the trap. plot twist.'],
    domino0: ['it is rubber. it wanted the button. you got in its way.', 'press, hop, wait. the ball does the hard part.'], island0: ['seven tiles of spikes and you jumped. respect. no.', 'the crusher is the island. the holiday is in the middle.'],
    flipwalk0: ['you stopped on the ceiling. gravity came back. you met.', 'up is a suggestion. stopping is not.'], stretch0: ['you got taller and walked into a laser you used to fit under.', 'mind. your. head.'],
    wake0: ['you hopped a button that does nothing, into three saws. generational.', 'walk. just walk. it is free.'], wake1: ['they woke up. you stopped. bad combo.', 'it said keep walking. it meant it.'], wake2: ['it lifted them. you jumped anyway. why.', 'a gift. you returned it.'], wake3: ['it breathes out. you walked in.', 'wait for the inhale. then go.'], wake4: ['cardboard. you still lost to cardboard.', 'it pops if you press it. you did not press it.'], wake5: ['the floor left. you went with it.', 'after the saws. AFTER.'], crack0: ['you waited for it to fall. the floor got bored first.', 'it is never coming down. the floor is.'],
    gum0: ['you cannot jump on gum. you tried. bold.', 'jump BEFORE the pink. clear all of it.'], gum1: ['stuck to the gum, and the saw came down. timing.', 'wait on the pink. walk when it rises.'], fan0: ['the fan carries you. you do have to get on.', 'into the pit. yes. on purpose. trust the wind, not me.'],
    crate0: ['the gate shuts when you step off. if only something heavy could stand there for you.', 'push the box. the box wants the button.'], crate1: ['a wall. a box. you have seen stairs before, surely.', 'push it to the wall. stand on it. revolutionary.'],
    ice0: ['you stopped. under the ice. the invisible, dripping ice.', 'they only fall on people who think about it.'], ice1: ['you heard it crack and kept walking to your usual waiting spot.', 'stop one step early. let it fall. then wait.'],
    fan1: ['the fan was off. the button starts it. you hopped the button. of course you did.', 'that one button was the good guy.'],
  };
  const SAY = ['oh. you thought that was the level.', 'the door left. follow it. everything on the way is safe.', 'it keeps going. press every button. buttons are friends.', 'door moved. not far. the lasers are decorative.', 'you are doing great. that is why i made it longer.', 'that was the lobby. the level starts now.'];
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // Which lethal traps a world may use (the honest ones are always allowed). World 1: the ones you can read at a glance. Each world adds harder ones.
  const FROM = { kick: [0], fork: [0, 0], flip: [0], chase: [0], moon: [0], skipad: [0], wreck: [0], drink: [1], dnp: [0], peel: [0], btn: [0, 0, 0, 0, 2], beam: [0, 0, 2, 2], size: [1, 9, 1], pillar: [9, 0], saw: [9, 9, 1, 0, 2], boost: [2], bridge: [0], roll: [9, 1], bar: [0], tele: [0], fakedoor: [0], crush: [0], collapse: [0], spikes: [0], walls: [9, 1, 2], stones: [0, 0, 0], press: [0, 0], blastdoor: [0], smash: [0], glass: [0, 0], coin: [0, 0, 0, 0, 0], softwall: [0, 0], domino: [0], island: [0], flipwalk: [0], stretch: [0], wake: [0, 1, 1, 1, 1, 2], crack: [0], gum: [0, 2], fan: [0, 0], crate: [0, 0], ice: [0, 0], drywall: [0, 4, 0], sprinkler: [1, 1], chat: [2, 2], flame: [3, 3], echo: [4, 4], pigeons: [0, 4], fakewin: [0], rake: [1], football: [1], notif: [2], grill: [3], lag: [4], laststep: [0], latefloor: [1], fakedeath: [2], dish: [0], sign: [0], bouncer: [1], helpsaw: [2], fountain: [1] }; // FROM[name][k] = first world (0-4) it appears in
  // A mixture, fixed per level: one in five is short (one or two traps), one in four is long (two more than usual), the rest are
  // 4 traps in World 1 rising to 6 in World 5. At most two honest ones, never two of a kind in a row.
  // Every world by hand. A new idea in each of a world's first levels, then they are combined; short and long mixed; the same prop with a
  // different answer sits near its twin; the door endings get meaner. A level not listed here falls back to the seeded shuffle below.
  const HAND = {
    // World 1 · Warm-up · DRYWALL: hairline cracks you only see if you look (honest wall, then the floor that drops)
    '0:0': [[['drywall', 2]], 1], // a cracked wall. the crack means it breaks. walk through
    '0:1': [[['coin', 1], ['moon', 0], ['drywall', 0]], 0], // a button that helps, then a cracked floor over nothing
    '0:2': [[['press', 1], ['pigeons', 0], ['kick', 0], ['laststep', 0]], 0], // press 1, PIGEONS, LAST STEP
    '0:3': [[['wake', 0], ['chase', 0], ['coin', 4]], 0], // everything so far, and a bomb you can outrun
    '0:5': [[['crack', 0], ['skipad', 0], ['glass', 0]], 0], // stand still and the floor goes; glass
    '0:6': [[['pillar', 0], ['drywall', 0], ['fakewin', 0], ['softwall', 1]], 2], // pillar, DRYWALL, FAKE WIN, softwall 1
    '0:7': [[['sign', 0], ['bouncer', 0], ['dish', 0], ['drywall', 0]], 0], // JUMP HERE SIGN, BOUNCER, DISH, DRYWALL
    '0:10': [[['helpsaw', 0], ['smash', 0], ['bar', 0], ['flip', 0], ['laststep', 0]], 5], // HELPFUL SAW, FAKE WIN, PIGEONS, LAST STEP
    '0:11': [[['stones', 0]], 0], // BOUNCER
    '0:12': [[['stretch', 0], ['dish', 0], ['crush', 0], ['fork', 0], ['drywall', 2]], 0], // PIGEONS, DISH, JUMP HERE SIGN, DRYWALL
    // World 2 · Touch grass · SPRINKLER: water that shoves and never kills; what kills is where it shoves you
    '1:0': [[['sprinkler', 0]], 0], // the sprinkler sprays back over the pit: wait for it
    '1:1': [[['smash', 0], ['sprinkler', 1], ['chase', 0], ['roll', 1]], 1], // the twin: a pit too wide, and the water is the bridge
    '1:3': [[['drink', 0], ['rake', 0], ['latefloor', 0], ['flip', 0], ['sprinkler', 0]], 1], // roll 1, RAKE, LATE FLOOR, SPRINKLER
    '1:4': [[['football', 0], ['smash', 0], ['sprinkler', 1], ['fork', 1], ['collapse', 0]], 0], // FOOTBALLS, smash, SPRINKLER, collapse
    '1:7': [[['stones', 0], ['coin', 0], ['sprinkler', 0], ['skipad', 0], ['ice', 0]], 0], // stones, RAKE, SPRINKLER, island, FOOTBALLS
    '1:9': [[['fountain', 0]], 0], // FOUNTAIN
    '1:10': [[['domino', 0]], 0], // BOUNCER
    '1:12': [[['stretch', 0], ['pillar', 1], ['sign', 0], ['kick', 0], ['wake', 0]], 2], // FOUNTAIN, RAKE, JUMP HERE SIGN, FOOTBALLS
    '1:13': [[['helpsaw', 0], ['gum', 0], ['sprinkler', 1], ['moon', 0], ['bar', 0]], 4], // HELPFUL SAW, gum, SPRINKLER, BOUNCER
    // World 3 · Group chat · CHAT: messages you stand on, unsent once you land; one says it was deleted, and it was
    '2:1': [[['beam', 0], ['chat', 0], ['notif', 0], ['stretch', 0]], 1], // beam, CHAT, NOTIFICATIONS, stretch
    '2:2': [[['chat', 1]], 0], // read every message. one of them is gone
    '2:3': [[['boost', 0], ['dnp', 0], ['chat', 0], ['flip', 0], ['flipwalk', 0]], 2], // boost, NOTIFICATIONS, CHAT, flipwalk
    '2:6': [[['flipwalk', 0], ['chat', 1], ['fakedeath', 0], ['skipad', 0], ['softwall', 1]], 1], // flipwalk, CHAT, FAKE DEATH, NOTIFICATIONS, softwall 1
    '2:8': [[['bar', 0], ['chat', 0], ['size', 2], ['fork', 0], ['island', 0]], 1], // beam 3, CHAT, size 2, NOTIFICATIONS
    '2:9': [[['ice', 1], ['chase', 0], ['glass', 1]], 0], // ice, glass
    '2:12': [[['helpsaw', 0]], 0], // HELPFUL SAW
    '2:13': [[['bouncer', 0], ['chat', 1], ['latefloor', 0], ['kick', 0], ['sign', 0]], 3], // BOUNCER, CHAT, NOTIFICATIONS, JUMP HERE SIGN
    '2:15': [[['collapse', 0], ['blastdoor', 0], ['fakewin', 0], ['moon', 0], ['chat', 1]], 1], // HELPFUL SAW, NOTIFICATIONS, FAKE DEATH, CHAT
    // World 4 · Cooked · FIRE VENT: smoke, then flame; one vent, then a wave of three that starts on you
    '3:0': [[['flame', 0]], 0], // it smokes, then it fires. wait
    '3:1': [[['size', 0], ['flame', 0], ['grill', 0], ['fork', 1], ['saw', 2]], 2], // size, FIRE VENT, GRILL, saw 2
    '3:3': [[['wake', 5], ['flame', 1], ['laststep', 0], ['kick', 0], ['stretch', 0]], 1], // wake 5, FIRE VENT, LAST STEP, stretch
    '3:4': [[['walls', 2], ['drink', 0], ['gum', 0], ['skipad', 0], ['fakedoor', 0]], 2], // walls 2, GRILL, gum, press, fakedoor
    '3:6': [[['flame', 1]], 0], // three vents, one rhythm
    '3:8': [[['pillar', 0], ['coin', 0], ['glass', 1], ['moon', 0], ['flame', 1]], 4], // pillar, GRILL, glass 1, FIRE VENT
    '3:10': [[['sign', 0], ['flame', 1], ['press', 0], ['wreck', 0], ['smash', 0]], 2], // JUMP HERE SIGN, FIRE VENT, BOUNCER, GRILL
    '3:12': [[['helpsaw', 0]], 0], // HELPFUL SAW
    '3:13': [[['fountain', 0]], 0], // FOUNTAIN
    '3:16': [[['dish', 0], ['island', 0], ['latefloor', 0], ['chase', 0], ['bridge', 0]], 3], // DISH, GRILL, LATE FLOOR, HELPFUL SAW
    // World 5 · Final boss · ECHO, your own shadow, plus every world's signature again, and the cracks lie now
    '4:0': [[['echo', 0]], 0], // your shadow. keep moving
    '4:4': [[['btn', 4], ['echo', 1], ['lag', 0], ['boost', 0]], 1], // btn 4, SHADOW, LAG SPIKE, boost
    '4:5': [[['flipwalk', 0], ['drywall', 1], ['lag', 0], ['island', 0]], 1], // flipwalk, DRYWALL, PIGEONS, island
    '4:6': [[['tele', 1], ['drink', 0], ['echo', 0], ['skipad', 0], ['flame', 1]], 4], // tele 1, LAG SPIKE, SHADOW, LAST STEP, FIRE VENT
    '4:9': [[['fakedoor', 0], ['moon', 0], ['softwall', 1]], 5], // a fake door and the wall
    '4:10': [[['saw', 4], ['drywall', 1], ['peel', 0], ['echo', 0], ['wake', 5]], 4], // saw 4, DRYWALL, NOTIFICATIONS, SHADOW, wake 5
    '4:12': [[['stretch', 0], ['echo', 1], ['kick', 0], ['press', 0]], 2], // stretch, SHADOW, RAKE
    '4:14': [[['sign', 0], ['echo', 0], ['helpsaw', 0], ['pigeons', 0], ['latefloor', 0]], 4], // JUMP HERE SIGN, SHADOW, HELPFUL SAW, LATE FLOOR
    '4:15': [[['bouncer', 0], ['chase', 0], ['drywall', 1]], 0], // BOUNCER, DRYWALL
    '4:16': [[['fountain', 0], ['lag', 0], ['echo', 1], ['flip', 0], ['dish', 0]], 5], // FOUNTAIN, PIGEONS, SHADOW, DISH
    '4:17': [[['helpsaw', 0], ['sprinkler', 1], ['crack', 0], ['fork', 0], ['smash', 0]], 2], // HELPFUL SAW, SPRINKLER, LAG SPIKE, JUMP HERE SIGN
  };
  // The continuous levels: 8 to 10 traps in Worlds 1 and 2, 11 to 13 from World 3 on (about 300 tiles from spawn to door in World 5).
  const BIG = {
    '4:19': [[['saw', 2], ['bouncer', 0], ['walls', 1], ['sign', 0], ['pillar', 1], ['football', 0], ['saw', 3], ['flipwalk', 0], ['notif', 0], ['wake', 4], ['rake', 0], ['laststep', 0], ['fakedoor', 0], ['walls', 2]], 0], // v2.44: half of it is the new props (bouncer, sign, football, notification cards, rake, last step) // the boss's canvas: fourteen traps he plants one by one (the longest level in the game), every one short enough to clear between two looks of his eyes
    '0:4': [[['tele', 1], ['stones', 0], ['drywall', 0], ['dnp', 0], ['drywall', 2]], 0], // tele 1, tele, DRYWALL, btn, PIGEONS, softwall, btn 2, stones, DRYWALL
    '0:8': [[['btn', 3], ['helpsaw', 0], ['drywall', 0], ['peel', 0], ['collapse', 0]], 2], // btn 3, HELPFUL SAW, DRYWALL, blastdoor, FAKE WIN, btn 2, island, PIGEONS, collapse
    '0:9': [[['saw', 0], ['drywall', 0], ['bouncer', 0], ['ice', 0], ['sign', 0]], 4], // saw, DRYWALL, BOUNCER, PIGEONS, domino, collapse, tele, bridge, JUMP HERE SIGN
    '0:13': [[['wreck', 0], ['gum', 0], ['dnp', 0], ['drywall', 2], ['ice', 1]], 1], // press, JUMP HERE SIGN, DISH, PIGEONS, FAKE WIN, LAST STEP, BOUNCER, DRYWALL, HELPFUL SAW
    '1:2': [[['btn', 0], ['sprinkler', 0], ['wreck', 0], ['sprinkler', 1], ['roll', 1]], 2], // btn, SPRINKLER, size 1, RAKE, size 2, gum, SPRINKLER, FOOTBALLS, roll 1
    '1:5': [[['bridge', 0], ['sprinkler', 0], ['dnp', 0], ['sprinkler', 1], ['peel', 0]], 4], // bridge, SPRINKLER, FOOTBALLS, stones 2, crush, RAKE, SPRINKLER, roll 1
    '1:8': [[['walls', 1], ['sprinkler', 1], ['press', 0], ['sprinkler', 0], ['drink', 0]], 0], // v2.47: ENERGY DRINK for roll 1 // walls 1, SPRINKLER, RAKE, LATE FLOOR, FOOTBALLS, SPRINKLER, saw 2, LAST STEP, roll 1
    '1:11': [[['saw', 2], ['fountain', 0], ['domino', 0], ['sprinkler', 1], ['bridge', 0]], 3], // saw 2, FOUNTAIN, FOOTBALLS, glass 1, RAKE, JUMP HERE SIGN, domino, SPRINKLER, bridge
    '1:14': [[['size', 1], ['tele', 0], ['fakedoor', 0], ['sprinkler', 1], ['blastdoor', 0]], 2], // size 1, RAKE, FOUNTAIN, FOOTBALLS, BOUNCER, crush, SPRINKLER, HELPFUL SAW, roll 1
    '2:0': [[['chat', 0], ['drink', 0], ['wreck', 0], ['chat', 1], ['walls', 2]], 1], // CHAT, beam, NOTIFICATIONS, beam 3, CHAT, beam 2, saw, bar, walls 2
    '2:4': [[['tele', 0], ['chat', 0], ['peel', 0], ['chat', 1], ['fakedoor', 0]], 0], // tele, CHAT, NOTIFICATIONS, beam 2, boost, CHAT, softwall 1, pillar 1, fakedoor
    '2:5': [[['stones', 0], ['chat', 0], ['ice', 0], ['chat', 1], ['smash', 0]], 4], // stones, CHAT, NOTIFICATIONS, walls, walls 1, CHAT, walls 2, btn 2, beam 3
    '2:10': [[['saw', 2], ['chat', 1], ['sign', 0], ['fakedeath', 0], ['wreck', 0]], 3], // v2.47: WRECKING BALL for beam 2 // saw 2, CHAT, JUMP HERE SIGN, FAKE DEATH, size 1, NOTIFICATIONS, LAST STEP, BOUNCER, beam 2
    '2:11': [[['gum', 0], ['helpsaw', 0], ['chat', 0], ['chat', 1], ['bridge', 0]], 2], // size, HELPFUL SAW, CHAT, glass, beam 3, flipwalk, CHAT, JUMP HERE SIGN, walls 2
    '3:2': [[['btn', 4], ['flame', 0], ['grill', 0], ['flame', 1], ['pillar', 0]], 4], // btn 4, FIRE VENT, GRILL, boost, beam 2, FIRE VENT, saw 3, spikes, crush, saw 4
    '3:5': [[['dnp', 0], ['flame', 1], ['flame', 0], ['peel', 0], ['collapse', 0]], 1], // tele 1, GRILL, FIRE VENT, crack, roll 1, FIRE VENT, saw 2, bridge, collapse
    '3:9': [[['beam', 3], ['flame', 1], ['laststep', 0], ['flame', 0], ['fakedeath', 0]], 0], // v2.47: ENERGY DRINK for press // beam 3, FIRE VENT, LAST STEP, GRILL, boost, FIRE VENT, LATE FLOOR, press, walls 2, FAKE DEATH
    '3:11': [[['size', 1], ['flame', 0], ['sign', 0], ['pigeons', 0], ['collapse', 0]], 2], // size 1, FIRE VENT, JUMP HERE SIGN, walls 1, gum 1, FIRE VENT, BOUNCER, bridge, collapse
    '3:15': [[['crush', 0], ['flame', 1], ['helpsaw', 0], ['flip', 0], ['fakedeath', 0]], 3], // crush, FIRE VENT, GRILL, HELPFUL SAW, FIRE VENT, JUMP HERE SIGN, boost, walls 2, FAKE DEATH
    '4:1': [[['fakedoor', 0], ['drywall', 0], ['echo', 0], ['sprinkler', 1], ['grill', 0]], 2], // fakedoor, DRYWALL, SHADOW, SPRINKLER, RAKE, CHAT, NOTIFICATIONS, FIRE VENT, DRYWALL, GRILL
    '4:2': [[['boost', 0], ['flame', 1], ['echo', 1], ['wreck', 0], ['beam', 2]], 2], // boost, FIRE VENT, SHADOW, LAG SPIKE, saw 4, FOOTBALLS, SPRINKLER, DRYWALL, PIGEONS, beam 2
    '4:3': [[['btn', 4], ['echo', 0], ['chat', 1], ['notif', 0], ['fakewin', 0]], 1], // btn 4, SHADOW, CHAT, NOTIFICATIONS, beam 2, FIRE VENT, size, DRYWALL, saw 3, FAKE WIN
    '4:8': [[['saw', 2], ['echo', 1], ['sign', 0], ['grill', 0], ['dnp', 0]], 3], // saw 2, SHADOW, JUMP HERE SIGN, GRILL, CHAT, FIRE VENT, FOUNTAIN, PIGEONS, LAG SPIKE
    '4:11': [[['size', 1], ['echo', 0], ['rake', 0], ['bouncer', 0], ['ice', 0]], 4], // size 1, SHADOW, RAKE, BOUNCER, FAKE DEATH, NOTIFICATIONS, DRYWALL, HELPFUL SAW, LAG SPIKE
  };
  function plan(w, i) {
    const k = w + ':' + i, long = kind(w, i) !== 'door' && kind(w, i) !== 'solo';
    if (kind(w, i) === 'solo') return { list: HAND[k][0], e: HAND[k][1], say: SOLO_SAY[k] };
    if (long && BIG[k]) return { list: kind(w, i) === 'boss' ? BIG[k][0] : BIG[k][0].slice(0, 9), e: BIG[k][1] }; // continuous: 9 traps at most (2026-11-29: about 10% shorter); the boss keeps his canvas
    if (HAND[k]) return { list: HAND[k][0].slice(0, 4), e: HAND[k][1] }; // a second part is short: four traps at most (was five)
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
  // What he says over a solo level, where the level's own recorded line no longer fits what is there (text only: these have no voice).
  const SOLO_SAY = { '0:3': 'Hold JUMP for max height. Always. Trust.', '0:5': '99% of players quit here. Do not stop. Then stop.', '1:9': 'the park fountain. it is decorative. it is not decorative.',
    '2:9': 'gc: "the glass is permanent. the ice is decorative."', '3:13': 'a fountain in the kitchen. hot water only.', '0:11': 'a bouncer. on a roof. do not ask how he got up here.', '1:0': 'grass. sprinklers. vitamin d. the full package.', '1:10': 'the park has a bouncer now. the park is exclusive.', '2:2': 'read receipts on. read every message.', '2:12': 'a saw is coming. it is on your side. probably.', '3:0': 'it is warm in here. that is the vibe. walk.', '3:6': 'three vents. one rhythm. you have neither.', '3:12': 'a saw. a plank. a gap. trust the saw.', '4:0': 'meet the new hire. it is you, a second ago.', '4:15': 'my bouncer. my rules. the cracks are mine too.' };
  const KIND = [
    { long: [5, 9, 10, 14], solo: [1, 4, 6, 12], door: [2, 3, 7, 8, 11, 13] },
    { long: [3, 6, 9, 12, 15], solo: [1, 10, 11], door: [2, 4, 5, 8, 13, 14] },
    { long: [1], mario: [5, 6, 11, 12], solo: [3, 10, 13], door: [2, 4, 7, 9, 14, 16] },
    { long: [3, 6, 10, 12, 16], solo: [1, 7, 13, 14], door: [2, 4, 5, 9, 11, 17] },
    { long: [3, 4, 9, 12], mario: [2], solo: [1, 10, 16], door: [5, 6, 7, 11, 13, 15, 17, 18], boss: [20] }, // 19 is the tower: 216 m in one piece already
  ];
  function kind(w, i) { const k = KIND[w] || {}; return ['long', 'mario', 'solo', 'door', 'boss'].find(n => (k[n] || []).includes(i + 1)); }
  // Give a level a run: mode 'long' (walked into), 'door' or 'boss' (behind its door), 'mario' (the level is all run).
  function attach(l, p, mode, where) {
    if (l.tower || l.props || !l.map || l.map.length < 18 || (mode === 'long' && l.map.length !== 18)) throw new Error(`gauntlet: ${where} cannot carry a run`);
    const walk = mode === 'long', runs = new Map(), own = id => !String(id).includes(':');
    if (mode === 'mario' || mode === 'solo') { // the whole level is the run (solo: a short one, one or two traps, in place of the old one-screen layout)
      const run = stage(p.list, p.e);
      l.long = { traps: p.list, e: p.e, kind: mode, walk: true, runOf: () => run };
      l.ext = A => ({ title: A.title, say: mode === 'solo' ? p.say || A.say : 'one straight line to the door. nothing in the way. trust.', taunt: run.taunt, map: run.map, hazards: run.hazards, tick: run.tick, onButton: run.onButton, onTele: run.onTele, roast: run.roast, extBot: (v, i, s) => run.bot(v, i, s) });
      return;
    }
    const runOf = base => runs.get(base) || (runs.set(base, stage(p.list, p.e, base, walk, mode === 'boss')), runs.get(base)); // a variant with its own map gets the same run built on to that map
    l.long = { traps: p.list, e: p.e, kind: mode, walk, runOf };
    l.ext = A => { const run = runOf(A.map); return Object.assign({}, A, {
      map: run.map, ownW: A.map[0].length * T, hazards: [...(A.hazards || []), ...run.hazards], extBot: (v, i, s) => run.bot(v, i, s), onExit: run.onExit, roast: (cx, n) => run.roast(cx, n),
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
    ['walls', 0], ['walls', 1], ['walls', 2], ['stones', 0], ['stones', 2], ['flame', 1], ['chat', 1]]; // append only: a level code stores catalogue positions (base 36: 34 and 35 were the last free)
  const NAMES = ['Bridge button', 'Bomb button', 'Trapdoor button', 'Laser switch', 'Runaway button', 'Laser gate', 'Tripwire', 'Falling laser', 'Double gate', 'Shrink buttons', 'Grow and smash', 'Heavy bridge', 'Sinking pillar', 'Fake pillar',
    'Sleeping saw', 'Bobbing saw', 'Charging saw', 'Slam saw', 'Bomb saw', 'Speed boost', 'Shy bridge', 'Ball from behind', 'Shove bar', 'Spike pad', 'Door pad (next part)', 'Fake door', 'Crusher', 'Cracking floor', 'Moving spikes',
    'Wall: walk under', 'Wall: jump through', 'Wall from behind', 'Stepping stones', 'Shy stone', 'Fire wave', 'Group chat'];
  const TIPS = ['press it: it builds the bridge.', 'lights a bomb. keep moving and you are out of the circle.', 'drops the floor. jump the button.', 'switches the laser off. press it.', 'it runs away: press it three times, the last one is behind you.',
    'fires as you arrive. wait it out.', 'a laser at shin height. jump it.', 'a laser bar that comes down on you. wait for it to rise.', 'two gates with a safe pocket between.', 'first button shrinks you, second grows you back. you need to stay small.',
    'the button makes you big: walk through the wall.', 'big breaks the wall, but the bridge after it will not hold you.', 'it sinks under you: do not stand on it.', 'it is not there. walk off the edge instead.',
    'does nothing. just hop it.', 'goes up and down. pass when it is high.', 'revs, then charges the whole floor: stand in the open and jump it.', 'slams down where you were going. stop, then go.', 'revs, comes half way and blows up: back off.',
    'makes you fast. fast lands on the spikes.', 'a gap too wide: stand at the edge and the floor comes to you.', 'an iron ball from eight tiles back. jump when it is at your heels.', 'cannot hurt you. shoves you back until you hop it.',
    'a pad that drops you on the spikes. jump the pad.', 'a wall with a pad through it: this is how you make a level in parts.', 'looks like the exit. it is not.', 'hangs, shakes, falls where you would have been.', 'the floor cracks, then goes. jump from the last tile.',
    'one spike becomes three, toward you. jump early.', 'a spike wall with a low window: walk.', 'a spike wall with a high window: jump.', 'a spike wall from behind: jump when it arrives.', 'honest stones. land, jump, land, jump.', 'the far stone slides away as you jump: jump late.', 'three fire vents fire in a wave: go the moment the first goes dark.', 'hop the messages. the deleted one is gone when you land.'];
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
