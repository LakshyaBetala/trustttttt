// Continuation parts. Every level (not the towers, not the boss) keeps its own first part and then goes on through long scrolling
// parts built here from a library of traps. The same prop means different things in different places: one button builds the bridge,
// the next one is a bomb, the next one runs away. Nothing is rolled at play time: a part is the same for everyone, every time, so each
// trap is unfair once and learnable after. Each trap carries its own solver (`bot`), and test/gauntlet.test.js proves every part can be
// beaten and that the traps marked lethal do kill a player who just runs right and jumps what he can see.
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
      else if (k === 1) { q.lethal = 1; q.onButton = (s, n, G) => { G.boom(x + 3, 12); }; q.bot = (v, i) => J(v, i, x + 1.5, x + 2.2); } // it is a bomb: jump it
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
      if (k === 0) { q.hazards = [beam(x + 5.5, 8, x + 5.5, 13, { on: 0.9, off: 1.1, wake: 2.6, id: a })]; q.bot = (v, i, s) => gate(v, i, s, a, x + 3.2, 'g'); } // fires as you arrive: wait it out
      else if (k === 1) { q.hazards = [beam(x + 3, 12.55, x + 6, 12.55, { id: a })]; q.bot = (v, i) => J(v, i, x + 1.4, x + 2.1); } // a tripwire at shin height: jump it
      else if (k === 2) { // a bar that comes down on you as you walk under it: wait for it to rise
        q.hazards = [beam(x + 2, 12, x + 8, 12, { amp: 0.8, speed: 2.2, wake: 2, id: a })];
        q.bot = (v, i, s) => { const h = hz(v, a); if (s.go) return; if (v.cx >= (x + 0.6) * T) stop(i); if (h && h.live && s.py !== undefined && h.y < s.py && h.y <= 12 * T) s.go = 1; s.py = h ? h.y : undefined; };
      } else { // two gates, one after the other: there is a safe pocket between them
        q.w = 12; q.hazards = [beam(x + 3.5, 8, x + 3.5, 13, { on: 0.9, off: 1.1, wake: 2.6, id: a }), beam(x + 8.5, 8, x + 8.5, 13, { on: 0.9, off: 1.1, wake: 2.6, id: b })];
        q.bot = (v, i, s) => { gate(v, i, s, a, x + 1.2, 'g'); if (s.g) gate(v, i, s, b, x + 6.2, 'h'); };
      }
      return q;
    },
    // Buttons that change your size. Small walks under a low laser; big breaks a wall and is too heavy for a thin bridge.
    size(x, k, id) {
      const a = id('a'), b = id('b'), q = {};
      if (k === 0) { // the first button shrinks you (needed), the second one grows you back (the trap): press one, jump one
        q.w = 22; q.lethal = 1; q.hazards = [btn(x + 2, a), btn(x + 4, b), beam(x + 10, 12.6, x + 18, 12.6, {})];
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
      const a = id('a'), b = id('b'), q = { w: 12, lethal: k >= 2 ? 1 : 0 }, saw = (x0, y0, x1, y1, speed, n) => ({ type: 'saw', x0, y0, x1, y1, speed, id: n });
      if (k === 0) { q.hazards = [saw(x + 6, 12.6, x + 6, 12.6, 1, a)]; q.bot = (v, i) => J(v, i, x + 3.6, x + 4.4); } // it does nothing: hop it
      else if (k === 1) { // up and down: go under when it is high
        q.hazards = [saw(x + 6, 9.3, x + 6, 12.5, 3, a)];
        q.bot = (v, i, s) => { const h = hz(v, a); if (s.go) return; if (v.cx >= (x + 3.4) * T) stop(i); if (h && v.cx >= (x + 2.6) * T && s.py !== undefined && h.y < s.py && h.y < 11 * T) s.go = 1; s.py = h ? h.y : undefined; };
      } else if (k === 2) { // it looks asleep, then it charges: jump the moment it moves
        q.hazards = [saw(x + 9, 12.3, x + 9, 12.3, 1, a)];
        q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + 4) * T) { s.a = 1; G.remove(a); G.hazard(saw(x + 9, 12.3, x + 1, 12.3, 7, b)); } };
        q.bot = (v, i) => J(v, i, x + 4, x + 4.7);
      } else if (k === 4) { // it looks like the one that charges. It charges half way and blows up: stop the moment it moves, let it go off
        q.hazards = [saw(x + 9, 12.3, x + 9, 12.3, 1, a)];
        q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + 2) * T) { s.a = 1; G.remove(a); G.hazard(saw(x + 9, 12.3, x + 6, 12.3, 7, b)); G.later(0.45, () => { G.remove(b); G.boom(x + 6, 12, 3.6); }); } };
        q.bot = (v, i, s) => { if (v.cx >= (x + 2.05) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 80) s.go = 1; } };
      } else { // it hangs high and slams down where you will be: stop, let it hit the floor, then go under it on the way up
        q.hazards = [saw(x + 6, 4, x + 6, 4, 1, a)];
        q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + 2.5) * T) { s.a = 1; G.remove(a); G.hazard(saw(x + 6, 4, x + 6, 12.5, 7, b)); } };
        q.bot = (v, i, s) => { const h = hz(v, b); if (s.go) return; if (v.cx >= (x + 3.2) * T) stop(i); if (h && h.y > 12.2 * T) s.go = 1; };
      }
      return q;
    },
    // Iron balls.
    roll(x, k, id) {
      const a = id('a'), q = { w: 16, lethal: k };
      if (k === 0) { q.hazards = [{ type: 'roll', x0: x + 15.4, x1: x + 0.6, y: 13, speed: 6, gap: 1.2, id: a }]; q.bot = (v, i) => { const h = v.hazards.find(h => h.type === 'roll' && h.x > v.cx && h.x - v.cx < 1.9 * T && h.x < (x + 16) * T); if (h && v.onGround) i.jPressed = true; }; } // from the front: hop it
      else { // one from behind, faster than you: jump when it is at your heels
        q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + 7) * T) { s.a = 1; G.hazard({ type: 'roll', x0: x + 4.5, x1: x + 15.4, y: 13, speed: 13, gap: 99, id: a }); G.say('behind you. no, really.'); } };
        q.bot = (v, i) => { const h = hz(v, a); if (h && h.x > -900 && v.cx - h.x > 0 && v.cx - h.x < 1.4 * T && v.onGround) i.jPressed = true; };
      }
      return q;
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
    // A door that is not the door.
    fakedoor(x) { return { w: 8, lethal: 1, door: x + 4, bot: (v, i) => J(v, i, x + 1.6, x + 2.4) }; },
    // Something falls where you are about to be: stop, let it land, climb over it.
    crush(x) {
      return { w: 12, lethal: 1,
        tick: (s, v, G) => { if (!s.a && v.cx >= (x + 3) * T) { s.a = 1; G.crusher((x + 7.5) * T); } },
        bot: (v, i, s) => { if (v.cx >= (x + 3.1) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 110) s.go = 1; } if (s.go) J(v, i, x + 4.4, x + 5.4); } };
    },
    // The floor ahead lets go as you reach it: jump from the last solid tile.
    collapse(x) {
      return { w: 14, lethal: 1,
        tick: (s, v, G) => { if (!s.a && v.cx >= (x + 3) * T) { s.a = 1; G.collapse(x + 5, x + 8, 13, 17); } },
        bot: (v, i) => J(v, i, x + 4.3, x + 4.9) };
    },
    // Spikes that are not where they were: one tile of spikes ahead becomes three, toward you. Jump early.
    spikes(x) {
      return { w: 12, lethal: 1, map: m => m.spikes(x + 6, x + 6),
        tick: (s, v, G) => { if (!s.a && v.cx >= (x + 3.2) * T) { s.a = 1; G.spikes(x + 4, x + 5, 12); } },
        bot: (v, i) => J(v, i, x + 2.2, x + 3.05) };
    },
    // A wall of spikes with a window. From the front and low: walk. From the front and high: jump. From behind: jump when it arrives.
    walls(x, k, id) {
      const win = k ? [8, 11] : [11, 12], q = { w: 20, lethal: k ? 1 : 0, ceil: 1 };
      q.tick = (s, v, G) => { if (!s.a && v.cx >= (x + (k === 2 ? 6 : 1)) * T) { s.a = 1; G.hazard({ type: 'wall', x0: k === 2 ? x - 4 : x + 19, x1: k === 2 ? x + 22 : x - 1, y0: win[0], y1: win[1], speed: k === 2 ? 16 : 5, id: id('a') }); if (k) G.say(k === 2 ? 'behind you.' : 'JUMP. jump jump jump.'); } };
      q.bot = (v, i) => { const h = hz(v, id('a')); if (!h || h.x < -900 || !k) return; const d = k === 2 ? v.cx - h.x : h.x - v.cx; if (d > 0 && d < (k === 2 ? 2.6 : 3.6) * T && v.onGround) i.jPressed = true; };
      return q;
    },
  };

  // ---- the last door of a part. e: 0 plain · 1 it runs once · 2 it shuts and reopens behind you · 3 it blows up, the real one is further on
  //      · 4 there is no door until you have stood on the button for a moment ----
  function exit(e, dx, pi) {
    const q = { e };
    if (e === 1) q.tick = (s, v, G) => { if (!s.a && v.cx > (dx - 2.5) * T) { s.a = 1; G.movePortal(pi, dx + 6, 12); } };
    else if (e === 2) { q.tick = (s, v, G) => { if (!s.a && v.cx > (dx - 2.2) * T) { s.a = 1; G.killPortal(pi); G.addPortal(dx - 7, 12); G.say('wrong door. the real one is behind you. obviously.'); } }; q.bot = (v, i, s) => { if (v.cx > (dx - 2.2) * T) s.back = 1; if (s.back) left(i); }; }
    else if (e === 3) { q.tick = (s, v, G) => { if (!s.a && v.cx > (dx - 3.2) * T) { s.a = 1; G.killPortal(pi); G.later(0.45, () => { G.boom(dx, 12, 2.7); G.addPortal(dx + 6, 12); }); } }; q.bot = (v, i, s) => { if (v.cx > (dx - 3.1) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 70) s.go = 1; } }; }
    else if (e === 4) { q.nodoor = 1; q.hazards = [btn(dx - 5, 'x:hold')]; q.tick = (s, v, G, dt) => { const on = v.onGround && Math.abs(v.cx - (dx - 4.5) * T) < 18; s.t = on ? (s.t || 0) + dt : 0; if (!s.a && s.t > 1.1) { s.a = 1; G.addPortal(dx, 12); G.say('…ok. you waited. fine.'); } }; q.bot = (v, i, s) => { if (v.cx > (dx - 4.6) * T && !s.go) { stop(i); s.n = (s.n || 0) + 1; if (s.n > 150) s.go = 1; } }; }
    return q;
  }

  // ---- a part: spawn, the traps in a row with breathing room between them, the door ----
  function stage(list, e = 0, title, say) {
    let x = 8, fakes = 0; const parts = list.map(([name, k], n) => { const q = SEG[name](x, k || 0, t => n + ':' + t); q.x0 = x; q.n = n; q.name = name; q.k = k || 0; x += q.w + 3; return q; });
    const dx = x + 8, COLS = dx + 11, ex = exit(e, dx, parts.filter(q => q.door).length);
    const all = [...parts, { ...ex, x0: dx - 6, w: 99, n: parts.length, name: 'exit' }];
    const route = k => (s, id, G, v) => { const n = String(id).split(':'), q = n[0] === 'x' ? all[all.length - 1] : all[+n[0]]; if (q && q[k]) q[k](s[q.n] || (s[q.n] = {}), n[1], G, v); };
    const L = {
      title: title || 'it keeps going', say: say || 'oh. you thought that was the level.', taunt: 'that was the same trap as last time. it will be the same next time.', gauntlet: true, parts: all,
      map: B(m => { if (parts.some(q => q.ceil)) m.ceiling(); m.put(2, 12, 'P'); for (const q of parts) { if (q.map) q.map(m); if (q.door) m.put(q.door, 12, 'O'); } if (!ex.nodoor) m.put(dx, 12, 'O'); }, COLS, 18),
      fake: parts.filter(q => q.door).map((q, n) => n),
      hazards: all.flatMap(q => q.hazards || []),
      tick(s, v, G, dt) { for (const q of all) if (q.tick) q.tick(s[q.n] || (s[q.n] = {}), v, G, dt); },
      onButton: route('onButton'), onTele: route('onTele'),
      bot(v, i, s) {
        const st = s.bot || (s.bot = {}); i.l = false; i.r = true; i.j = true; i.jPressed = false;
        for (const q of all) if (q.bot && v.cx >= (q.x0 - 2.5) * T && v.cx < (q.x0 + q.w + 1.5) * T) q.bot(v, i, st[q.n] || (st[q.n] = {}));
      },
    };
    return L;
  }

  // ---- which traps go where. Fixed lists, written by a seeded shuffle: the same for every player, every time ----
  const LETHAL = [['btn', 1], ['btn', 2], ['btn', 4], ['beam', 0], ['beam', 1], ['beam', 2], ['beam', 3], ['size', 0], ['size', 2], ['pillar', 1], ['saw', 2], ['saw', 3], ['saw', 4], ['boost', 0], ['bridge', 0], ['roll', 1], ['tele', 0], ['fakedoor', 0], ['crush', 0], ['collapse', 0], ['spikes', 0], ['walls', 1], ['walls', 2]];
  const HONEST = [['btn', 0], ['btn', 3], ['size', 1], ['pillar', 0], ['saw', 0], ['saw', 1], ['roll', 0], ['tele', 1], ['walls', 0]];
  const SAY = ['oh. you thought that was the level.', 'part two. same rules. i mean it this time.', 'still here? ok. everything ahead is safe. probably.', 'the door was a checkpoint. psych. there are no checkpoints.', 'keep going. press every button. buttons are friends.', 'nothing in this part does anything. walk.', 'last stretch. the lasers are decorative.', 'you are doing great. that is why i added more.'];
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  function plan(w, i, part) {
    const r = rng((w + 1) * 7919 + i * 104729 + part * 1299709), n = 2 + w + Math.floor(r() * 4), list = [], pick = pool => pool[Math.floor(r() * pool.length)];
    while (list.length < n) { const c = pick(r() < 0.24 && list.filter(q => HONEST.includes(q)).length < (n >= 6 ? 2 : n >= 4 ? 1 : 0) ? HONEST : LETHAL), prev = list[list.length - 1]; if (prev && prev[0] === c[0]) continue; if (c[0] === 'fakedoor' && list.some(q => q[0] === 'fakedoor')) continue; list.push(c); }
    return { list, e: Math.floor(r() * 5), say: SAY[Math.floor(r() * SAY.length)] };
  }
  const PARTS = 2; // continuation parts per level
  if (root.WORLDS && root.WORLDS.length >= 5 && !root.WORLDS[0].levels[0].more) root.WORLDS.forEach((W, w) => W.levels.forEach((l, i) => {
    if (l.tower || l.outro || l.intro || l.absent) return; // towers, the boss, the first level's tutorial and the silent level stay as they are
    l.more = []; for (let k = 1; k <= PARTS; k++) { const p = plan(w, i, k); l.more.push(stage(p.list, p.e, `${l.title || 'level'} · part ${k + 1}`, p.say)); }
  }));
  root.GAUNTLET = { SEG, stage, plan, LETHAL, HONEST };
})(typeof window !== 'undefined' ? window : globalThis);
