// Loaded after the world files: everything a world gets on top of its own file.
//
// THE TOWERS, one per world (32 tiles wide, 81 m to 216 m). A missed jump is a fall, and how far depends on where you miss:
//   - the ledges zig-zag up in six fixed columns, so every gap between them is a shaft that runs the whole height;
//   - on every second flight the side shafts are bridged (a miss there costs one or two flights);
//   - the centre shaft is never bridged: miss there and you go all the way back to the floor.
// A tower never kills (a death restarts the whole world). Its props are placed afresh on every attempt and get denser with height:
//   sweepers  bars that ride the bridged stretches and shove you along (hop them, or get pushed off)
//   pistons   sit on a coil spring at the far end of a floor and punch out when you come close: bait one, wait, go
//   rollers   rubber balls that come down a bridge at you and bowl you over
//   crumble   ledges that break a moment after you land (they come back)
//   downdraft a fan hung over the centre shaft in the top half, blowing 1.5 s and resting 1.7 s (it spins up, amber, before it blows):
//             jump through it and it pushes you all the way down. The last centre crossing always has one. Wait for it, then go
//   two doors at the top, one fake: it puts you back on the floor
// Worlds 1-4 end on their tower. World 5's is level 19, climbed in silence (the narrator is gone from 18 and comes back as the boss on 20).
//
// THE PROP LEVELS (v2.17): nine levels built on the props a level file cannot place by itself. Each prop is unfair once and
// the same every time after, because a death here costs the whole world:
//   button    a floor plunger. The level answers through onButton(s, id, G). A rolling ball presses it too.
//   tele      a pad that puts you in another cell, still moving. onTele(s, id, G)
//   roll      a ball that rolls a floor end to end, again and again (iron kills, rubber shoves)
//   door      an exit that runs to its next stop when you come close, and may end up hovering over a pit. onDoor(s, n, G)
//   wall      a wall of spikes that crosses the level once; the only way through is its window (high: jump, low: do not)
//   lunge     a spike sled on a spring ({type:'sweep', pop, lethal}): it jumps at you once, then sleeps
(function (root) {
  'use strict';
  const COLS = 32, XS = [2, 7, 12, 17, 22, 27], RISE = 3;
  const pick = (rng, arr, k) => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).slice(0, k).map(a => a[1]);
  // Placement gets denser with height: a sixth of a prop's share goes in the bottom third of the tower, a third in the middle,
  // half at the top (where a fall costs most). Never two props of one kind within three ledges of each other, never two of any
  // kind on neighbouring floors, and one prop per floor.
  const choose = (rng, t, cand, k) => {
    const n = t.steps.length, q = [Math.round(k / 6), Math.round(k / 3)], out = []; q.push(k - q[0] - q[1]);
    q.forEach((want, tier) => { let got = 0; for (const f of pick(rng, cand.filter(c => Math.min(2, Math.floor(3 * c.i / n)) === tier), 99)) if (got < want && out.every(o => Math.abs(o.i - f.i) >= 3)) { out.push(f); got++; } });
    return out;
  };
  const free = (f, skip) => !skip.some(h => Math.abs(h.y - f.row) < 2 * RISE); // not on, or next to, a floor that already has a prop
  const sweeps = (rng, t, k) => choose(rng, t, t.floors.filter(f => f.i > 3), k).map(f => ({ type: 'sweep', x0: f.x0 + 0.6, x1: f.x1 - 0.6, y: f.row, speed: 1.2 + rng() * 0.6, phase: rng() * 6 }));
  // pistons wait at the far end of a floor (where you are headed) and punch out towards you: only where there is solid floor to wait on, just out of reach
  const pistons = (rng, t, k, skip) => choose(rng, t, t.floors.filter(f => f.i > 3 && f.wait && free(f, skip)), k).map(f => { const far = f.dir > 0 ? f.x1 - 0.6 : f.x0 + 0.6; return { type: 'sweep', pop: true, big: true, x0: far, x1: far - f.dir * 2.1, y: f.row }; }); // a full block on a spring: it covers the ledge, so you bait it and wait
  // rollers come down the bridge at you and drop out where it meets your ledge: the ledge you land on is always clear, and it is
  // always a solid one (the ball arrives right where you take off, so you must be able to stand and time it)
  const rollers = (rng, t, k, skip) => choose(rng, t, t.floors.filter(f => f.i > 5 && f.wait && free(f, skip)), k).map(f => ({ type: 'roll', lethal: false, x0: f.dir > 0 ? f.b1 - 0.5 : f.b0 + 0.5, x1: f.dir > 0 ? f.b0 + 0.4 : f.b1 - 0.4, y: f.row, speed: 2.4 + rng() * 0.8, gap: 1.1 + rng() * 0.5, phase: rng() * 2 }));
  const drafts = (t, k) => t.gaps.filter(g => g.centre && g.i > t.steps.length / 2 && !t.steps[g.i - 1].crumble).sort((a, b) => b.i - a.i).slice(0, k).map((g, j) => ({ type: 'fan', drop: 1, x: g.g0, w: g.g1 - g.g0 + 1, y: g.row + 1, h: 7, on: 1.5, off: 1.7, phase: j * 0.9 }));
  const props = (ns, np, nr, nd) => (rng, t) => { const a = sweeps(rng, t, ns), b = pistons(rng, t, np, a); return [...a, ...b, ...rollers(rng, t, nr, [...a, ...b]), ...drafts(t, nd)]; };
  const WORLD = [ // each tower adds to the last: taller, shakier, more that pushes back. The door lie flips so no rule you learn survives.
    { name: 'SUMMIT · 105 m', steps: 35, say: 'one last thing before i let this world go. up.', crumble: i => i % 7 === 5, props: props(5, 3, 3, 1) }, // meet the sweeper (and a drum that only shoves)
    { lie: 'easy', name: 'SUMMIT · 171 m', steps: 57, say: 'taller. the bars push. and that block on the spring is not asleep.', crumble: i => i % 4 === 3, props: props(7, 6, 5, 2) }, // meet the piston, and the fake door
    { lie: 'hard', name: 'SUMMIT · 201 m', steps: 67, say: 'a third of these ledges are lying to you. climb.', crumble: i => i % 3 === 1, props: props(9, 7, 6, 3) }, // both, on shakier ground
    { lie: 'easy', name: 'SUMMIT · 261 m', steps: 87, say: 'two hundred metres. half of it breaks. the rest pushes back. good luck, unc.', crumble: i => i % 2 === 1, props: props(11, 9, 7, 3) }, // meet the roller
    { lie: 'easy', name: 'NO SIGNAL · 276 m', steps: 92, say: '', absent: true, crumble: i => i % 3 !== 0, props: props(12, 10, 9, 4) }, // World 5: everything, and nobody talking
  ];
  // 3 tiles wide on the first two flights (a 2-tile gap), alternating on the next two, 2 tiles wide from there up (a 3-tile gap)
  // The ledge that ends each flight (against the wall, where you turn round) is always a solid 3-tile landing: turning on a
  // narrow or crumbling ledge leaves no time to make the next jump.
  const landing = i => i % 5 === 4, widthOf = i => (landing(i) ? 3 : i >= 20 ? 2 : i >= 10 && i % 2 ? 2 : 3);
  function build(def, rng = Math.random) {
    const n = def.steps, ROWS = n * RISE + 14, FLOOR = ROWS - 5, steps = [], gaps = [], floors = []; let idx = 0, dir = 1, fake = null, fakeAt = null;
    for (let i = 0; i < n; i++) { idx += dir; steps.push({ x: XS[idx], w: widthOf(i), row: FLOOR - RISE * (i + 1), crumble: def.crumble(i) && !landing(i) }); if (idx === 0 || idx === XS.length - 1) dir = -dir; }
    const map = root.build(m => {
      steps.forEach((st, i) => {
        m.ledge(st.x, st.x + st.w - 1, st.row, st.crumble ? 'C' : '#');
        if (!i) return;
        const prev = steps[i - 1], lo = prev.x < st.x ? prev : st, hi = prev.x < st.x ? st : prev, g0 = lo.x + lo.w, g1 = hi.x - 1, gap = { i, g0, g1, mid: (g0 + g1 + 1) / 2, row: prev.row, centre: lo.x === XS[2] };
        if (gap.centre) gaps.push(gap); // never bridged
        else if (Math.floor(i / 5) % 2 === 1 && i % 5 !== 0) { m.ledge(g0, g1, prev.row); floors.push({ i, row: prev.row, dir: st.x > prev.x ? 1 : -1, wait: !prev.crumble, b0: g0, b1: g1 + 1, x0: Math.min(prev.x, g0), x1: Math.max(prev.x + prev.w, g1 + 1) }); } // bridged: one long floor (the turn itself is never bridged: a bridge there would hang over the jump before it)
        else gaps.push(gap);
      });
      // Two doors at the top. From the last ledge but one, the easy way on (a bridged walk) leads to one door and a harder jump back
      // towards the wall leads to the other. One of them is fake, and a fake door in a tower does not kill: it drops you to the floor.
      //   lie 'easy'   the easy door is the fake (the obvious path is the lie)
      //   lie 'hard'   the hard door is the fake (for those who learned the wrong lesson)
      //   lie 'random' either, decided on entry
      const top = steps[n - 1], s2 = steps[n - 2], bi = 2 * XS.indexOf(s2.x) - XS.indexOf(top.x); let real = top;
      if (def.lie && (n - 2) % 5 === 0 && bi >= 0 && bi < XS.length) {
        const alt = { x: XS[bi], w: top.w, row: top.row, crumble: false }; m.ledge(alt.x, alt.x + alt.w - 1, alt.row);
        if (def.lie === 'easy' || (def.lie === 'random' && rng() < 0.5)) { real = alt; fake = top; steps[n - 1] = alt; } else fake = alt;
      }
      const door = l => [l.x + (l.w > 2 ? 1 : 0), l.row - 1];
      m.put(...door(real), 'O'); if (fake) m.put(...door(fake), 'O'); m.put(3, FLOOR - 1, 'P');
      if (fake) fakeAt = { tx: door(fake)[0], ty: door(fake)[1], index: door(fake)[0] < door(real)[0] ? 0 : 1 };
    }, COLS, ROWS);
    return { name: def.name, line: def.line, rush: !!def.rush, steps, gaps, floors, fakeAt, FLOOR, ROWS, top: n * RISE, map, def };
  }
  const exits = t => (t.fakeAt ? { fake: [t.fakeAt.index], warpFake: true } : {}); // which door is fake, and that it warps instead of killing
  const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Props are re-placed on every attempt. Bots get a fixed layout so a run can be replayed (root.__tiSeed picks another one).
  // what pushes you off in each world's tower: the same bars and balls (shove, never kill), dressed as that world's things
  const SKIN = [{ sweep: 'broom', roll: 'drum' }, { sweep: 'mower', roll: 'football' }, { sweep: 'card', roll: 'phone' }, { sweep: 'pan', roll: 'cylinder' }, { sweep: 'hand', roll: 'skull' }];
  const dress = (w, list) => list.map(h => (h.pop || h.type === 'fan' || !SKIN[w] ? h : { ...h, skin: SKIN[w][h.type === 'roll' ? 'roll' : 'sweep'] }));
  const world = WORLD.map((def, w) => { const t = build(def); t.k = 'w' + w; t.level = { title: def.name, say: def.say, map: t.map, hazards: [], props: () => dress(w, def.props(root.__tiBot ? seeded(root.__tiSeed || w + 1) : Math.random, t)), tower: t, ...(def.absent ? { absent: true } : {}), ...exits(t) }; return t; });

  // ---------- the prop levels ----------
  const B = root.build, btn = (x, id) => ({ type: 'button', x, y: 13, id }), pad = (x, y, to, id) => ({ type: 'tele', x, y, to, id });
  const HI = [8, 11], LO = [11, 12]; // a wall's window: HI is jumped through, LO is walked through (a jump there is the death)
  const wall = (x0, x1, win, speed) => ({ type: 'wall', x0, x1, y0: win[0], y1: win[1], speed });
  const ADDED = [
    [{ // W1: the button. He says do not press it, so you must; then he says press the next one.
      title: 'Do not press', say: 'big red button. do NOT press it. i mean it this time.', taunt: 'you listened to me. in THIS game.',
      map: B(m => { m.pit(12, 19); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      hazards: [btn(8, 'a'), btn(23, 'b')],
      onButton(s, id, G) { if (id === 'a') { G.set(12, 19, 13, '#'); G.say('…ok it built a bridge. press the next one too. trust.'); } else { G.collapse(21, 26, 13, 17); G.say('that one was mine.'); } },
    }],
    [{ // W2: the roller. One iron ball at a time, a strip of spikes, and a button that is not the off switch.
      title: 'Foam roller', say: 'recovery day. foam rollers. they are soft. the button turns them off.', taunt: 'soft. like your reflexes.',
      map: B(m => { m.spikes(15, 16); m.put(2, 12, 'P'); m.put(26, 12, 'O'); }),
      hazards: [{ type: 'roll', x0: 30.4, x1: 7.5, y: 13, speed: 6, gap: 0.6 }, btn(6, 'off')],
      onButton(s, id, G) { G.hazard({ type: 'roll', x0: 30.4, x1: 7.5, y: 13, speed: 9, gap: 0.4, phase: 1.2 }); G.say('that was the ON switch. for the fast one.'); },
    }],
    [{ // W3: teleporters. The pad on the floor is in your way and leads to a fake door; the one up on the ledge is the way.
      title: 'Forwarded many times', say: 'two links. the one on the floor is the shortcut. source: forwarded.', taunt: 'you clicked the link. unc behaviour.',
      fake: [0],
      map: B(m => { m.fill(10, 11, 1, 12, '#'); m.fill(20, 21, 1, 12, '#'); m.ledge(6, 9, 10); m.put(2, 12, 'P'); m.put(17, 12, 'O'); m.put(29, 12, 'O'); }),
      hazards: [pad(9, 12, [12, 12], 'floor'), pad(9, 9, [22, 12], 'ledge'), pad(19, 12, [2, 12], 'back'), pad(26, 12, [12, 12], 'bait')],
      onTele(s, id, G) { G.say(id === 'ledge' ? '…ok that was the right link. do not get comfortable.' : id === 'back' ? 'and we are back. scroll up.' : 'wrong chat. nice door though. looks legit.'); },
    }],
    [{ // W4: the comb. Three walls: jump, do NOT jump (he shouts jump), and one from behind.
      title: 'Mind the gap', say: 'walls incoming. the gap is up top. always jump. always.', taunt: 'always. i lied once.',
      map: B(m => { m.ceiling(); m.put(2, 12, 'P'); m.put(44, 12, 'O'); }, 48, 18),
      tick(s, p, G) {
        if (!s.a && p.tx >= 3) { s.a = 1; G.hazard(wall(22, 0, HI, 5)); }
        if (!s.b && p.tx >= 17) { s.b = 1; G.hazard(wall(36, 0, LO, 5)); G.say('JUMP. jump jump jump.'); }
        if (!s.c && p.tx >= 30) { s.c = 1; G.hazard(wall(22, 47, HI, 16)); G.say('behind you. no, really.'); }
      },
    }, { // W4: the door with legs, a spike sled on a spring guarding its second stop, and a last catch over the pit.
      title: 'Door dash', say: 'the door is right there. walk in. it is shy, be gentle.', taunt: 'it ran. doors do that now.',
      map: B(m => { m.pit(22, 29); m.put(2, 12, 'P'); m.put(9, 12, 'O'); }),
      hazards: [{ type: 'door', i: 0, stops: [[17, 12], [23, 9]], x1: 27, y1: 9, speed: 1.6 }, { type: 'sweep', pop: true, lethal: true, x0: 14.5, x1: 12, y: 13 }],
      onDoor(s, n, G) { G.say(n === 1 ? 'shy. told you. also: the spikes are on a spring.' : 'ok now it can fly. jump for it.'); },
    }],
  ];
  const ADDED5 = [ // World 5, levels 15-17: the same props, with the lessons of Worlds 1-4 turned round
    { // no door at all until a button makes one. The first button is a wall you must not jump, the last one is the floor.
      title: 'Press F', say: 'ok. new toys. three buttons. one of them is the door. press all three, to be safe.', taunt: 'F.',
      map: B(m => { m.ceiling(); m.put(2, 12, 'P'); }),
      hazards: [btn(10, 'a'), btn(20, 'b'), btn(27, 'c')],
      onButton(s, id, G) {
        if (id === 'a') { G.hazard(wall(31, 0, LO, 5)); G.say('JUMP.'); }
        else if (id === 'b') { G.addPortal(2, 12); G.hazard(wall(31, 0, HI, 5)); G.say('door is back at spawn. also: wall. this one you do jump.'); }
        else { G.collapse(22, 30, 13, 17); G.say('F.'); }
      },
    },
    { // four rooms. In World 3 the ledge pad was right; here it is the trap, and the floor pad is the way (through the ball room).
      title: 'Wrong number', say: 'same as last time. take the high one. you remember. please remember.', taunt: 'you remembered. i changed it.',
      fake: [0],
      map: B(m => { for (const x of [8, 16, 24]) m.fill(x, x, 1, 12, '#'); m.ledge(5, 7, 10); m.ledge(13, 15, 10); m.put(2, 12, 'P'); m.put(21, 12, 'O'); m.put(30, 12, 'O'); }),
      hazards: [
        pad(7, 12, [9, 12], 'a-floor'), pad(7, 9, [17, 12], 'a-ledge'), pad(15, 12, [2, 12], 'b-floor'), pad(15, 9, [25, 12], 'b-ledge'), pad(23, 12, [2, 12], 'c-floor'), pad(28, 12, [17, 12], 'bait'),
        { type: 'roll', x0: 15.4, x1: 10.6, y: 13, speed: 4, gap: 1 }, { type: 'roll', x0: 23.4, x1: 18.6, y: 13, speed: 4, gap: 1 },
      ],
      onTele(s, id, G) { G.say(id === 'a-floor' ? 'the low one. ok. mind the ball.' : id === 'b-ledge' ? 'last room. nothing in here. walk.' : id === 'a-ledge' || id === 'bait' ? 'wrong number. lovely door in here though.' : 'back to the start. the group chat forgives nothing.'); },
    },
    { // the door runs three times: a wall from behind, a wall you must not jump, then it hovers over the pit and does not wait
      title: 'Catch me outside', say: 'even the door is running from you now. honestly? same.', taunt: 'it did not wait.',
      map: B(m => { m.ceiling(); m.pit(35, 42); m.put(2, 12, 'P'); m.put(8, 12, 'O'); }, 44, 18),
      hazards: [{ type: 'door', i: 0, stops: [[16, 12], [26, 12], [36, 9]], x1: 40, y1: 9, speed: 2.2 }],
      onDoor(s, n, G) {
        if (n === 1) { G.hazard(wall(0, 43, HI, 16)); G.say('behind you.'); }
        else if (n === 2) { G.hazard(wall(43, 0, LO, 6)); G.say('JUMP. jump.'); }
        else G.say('it hovers now. it does not wait. commit.');
      },
    },
  ];
  // World sizes: 15, 16, 17, 18, 20. The new levels sit before each tower; World 5 gets its three before "Signal lost" (now level 18:
  // the narrator cuts off), the tower after it (19, in silence), and the boss stays last (20: he comes back in person).
  if (root.WORLDS && root.WORLDS.length >= 5 && !root.WORLDS[0].levels.some(l => l.tower)) {
    root.WORLDS.forEach(w => w.levels.forEach((l, i) => { l.i0 = i; })); // where a level sits in its own file: the solver bots are listed in that order
    ADDED.forEach((list, w) => root.WORLDS[w].levels.push(...list, world[w].level));
    const w5 = root.WORLDS[4].levels; w5.splice(14, 0, ...ADDED5); w5.splice(w5.length - 1, 0, world[4].level);
  }
  root.CLIMB = { world, seeded };
})(typeof window !== 'undefined' ? window : globalThis);
