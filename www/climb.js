// THE TOWERS: tall continuous levels (32 tiles wide). A missed jump is a fall, and how far you fall depends on where you miss:
//   - the ledges zig-zag up in six fixed columns, so every gap between them is a shaft that runs the whole height;
//   - on every second flight the side shafts are bridged (a miss there costs one or two flights);
//   - the centre shaft is never bridged: miss there and you go all the way back to the floor.
// Ledges narrow as a tower rises, and every tower gets its props placed afresh each time it is entered:
//   sweepers  bars that ride the bridged stretches and shove you along (never lethal: hop them, or get pushed off)
//   pistons   wait at the far end of a floor and punch out towards you when you come close (never lethal)
//   sleds     spikes on a bar that patrols a floor (lethal: only in the two towers that already kill)
//   crumble   ledges that break a moment after you land (they come back)
//   saws      ride a shaft across the jump (lethal: back to the floor)
//   the boss  hangs over you and drops his words on your head (lethal)
// Four stand-alone towers, 201 m each (TOWERS on the title), and one summit tower closing each of Worlds 1-4. The summit
// towers never kill (a death there would restart the whole world): sweepers and crumbling only, taller every world.
(function (root) {
  'use strict';
  const COLS = 32, XS = [2, 7, 12, 17, 22, 27], RISE = 3;
  const pick = (rng, arr, k) => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).slice(0, k).map(a => a[1]);
  // Placement gets denser with height: a sixth of a prop's share goes in the bottom third of the tower, a third in the middle,
  // half at the top (where a fall costs most). Never two props within three ledges of each other, and one prop per floor.
  const choose = (rng, t, cand, k) => {
    const n = t.steps.length, q = [Math.round(k / 6), Math.round(k / 3)], out = []; q.push(k - q[0] - q[1]);
    q.forEach((want, tier) => { let got = 0; for (const f of pick(rng, cand.filter(c => Math.min(2, Math.floor(3 * c.i / n)) === tier), 99)) if (got < want && out.every(o => Math.abs(o.i - f.i) >= 3)) { out.push(f); got++; } });
    return out;
  };
  // short: the bar stops 1.7 tiles before the far end, so there is a place it cannot reach once you are past it (the boss tower, where you cannot stand and wait)
  const sweeps = (rng, t, k, short) => choose(rng, t, t.floors.filter(f => f.i > 3), k).map(f => ({ type: 'sweep', x0: f.x0 + (short && f.dir < 0 ? 1.7 : 0.6), x1: f.x1 - (short && f.dir > 0 ? 1.7 : 0.6), y: f.row, speed: 1.2 + rng() * 0.6, phase: rng() * 6 }));
  // pistons wait at the far end of a floor (where you are headed) and punch out towards you; spike sleds patrol a floor and kill
  const pistons = (rng, t, k, skip) => choose(rng, t, t.floors.filter(f => f.i > 3 && f.wait && !skip.some(h => h.y === f.row)), k).map(f => { const far = f.dir > 0 ? f.x1 - 0.6 : f.x0 + 0.6; return { type: 'sweep', pop: true, x0: far, x1: far - f.dir * 1.3, y: f.row }; }); // only where there is solid floor to wait on, just out of its reach
  const sleds = (rng, t, k, skip) => choose(rng, t, t.floors.filter(f => f.i > 5 && !skip.some(h => h.y === f.row)), k).map(f => ({ type: 'sweep', lethal: true, x0: f.b0 + 0.6, x1: f.b1 - 0.6, y: f.row, // the bridge only: the ledge you land on is always clear
 speed: 1.1 + rng() * 0.4, phase: rng() * 6 }));
  const saws = (rng, t, k) => choose(rng, t, t.gaps.filter(g => g.i > 2 && !t.steps[g.i - 1].crumble && (g.centre || g.i % 5 === 1 || g.i % 5 === 3)), k) // only shafts with no bridge inside the saw's travel, and never after a crumbling ledge (you must be able to wait for it)
    .map(g => ({ type: 'saw', x0: g.mid, y0: g.row - 5, x1: g.mid, y1: g.row + 3, speed: 2.2, phase: rng() * 6 }));
  const DEFS = [
    { key: 'climb', lie: 'easy', name: 'THE CLIMB', tag: 'gravity, bars that shove, pistons that punch.', line: 'k_start', steps: 67, say: 'no deaths here. just gravity. and a very long way down.', crumble: i => i % 7 === 5, props: (rng, t) => { const a = sweeps(rng, t, 7); return [...a, ...pistons(rng, t, 5, a)]; } },
    { key: 'crumble', lie: 'hard', name: 'NO STANDING', tag: 'every ledge breaks under you.', line: 'k_start2', steps: 67, say: 'every ledge breaks. keep moving. thinking is how you fall.', crumble: () => true, props: (rng, t) => sweeps(rng, t, 9) }, // everything crumbles, so nothing here asks you to wait
    { key: 'random', lie: 'random', name: 'RANDOM ACCESS', tag: 'saws, spike sleds, pistons. never in the same place twice.', line: 'k_start3', steps: 67, say: 'i moved some things around. where? fun question.', crumble: i => i % 9 === 4, props: (rng, t) => { const a = sweeps(rng, t, 5), b = pistons(rng, t, 4, a), c = sleds(rng, t, 5, [...a, ...b]); return [...saws(rng, t, 12), ...a, ...b, ...c]; } },
    { key: 'boss', lie: 'easy', name: 'HE IS THE TOWER', tag: 'he throws words at you. all the way up.', line: 'k_start4', steps: 67, say: 'new idea. you climb. i throw words. chat loves it.', crumble: i => i % 4 === 1, rush: true, props: () => [{ type: 'boss', every: 2.6 }] }, // just him: every other prop asks you to wait or to be shoved, and he kills anyone who stands still
  ];
  const WORLD = [ // the summit of Worlds 1-4: never lethal, and each one adds to the last
    { name: 'SUMMIT · 81 m', steps: 27, say: 'one last thing before i let this world go. up.', crumble: i => i % 7 === 5, props: (rng, t) => sweeps(rng, t, 3) }, // meet the sweeper
    { lie: 'easy', name: 'SUMMIT · 126 m', steps: 42, say: 'taller. the bars push. and that block by the wall is not asleep.', crumble: i => i % 4 === 3, props: (rng, t) => { const a = sweeps(rng, t, 4); return [...a, ...pistons(rng, t, 3, a)]; } }, // meet the piston
    { lie: 'hard', name: 'SUMMIT · 156 m', steps: 52, say: 'a third of these ledges are lying to you. climb.', crumble: i => i % 3 === 1, props: (rng, t) => { const a = sweeps(rng, t, 6); return [...a, ...pistons(rng, t, 4, a)]; } }, // both, on shakier ground
    { lie: 'easy', name: 'SUMMIT · 201 m', steps: 67, say: 'two hundred metres. half of it breaks. the rest pushes back. good luck, unc.', crumble: i => i % 2 === 1, props: (rng, t) => { const a = sweeps(rng, t, 8); return [...a, ...pistons(rng, t, 6, a)]; } }, // everything, all the way up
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
  function make(k, rng = Math.random) { const t = build(DEFS[k], rng); t.k = k; t.key = DEFS[k].key; t.level = { title: t.name, say: DEFS[k].say, map: t.map, hazards: DEFS[k].props(rng, t), ...exits(t) }; return t; }
  const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // the summits join their worlds as the last level. Props are re-placed on every attempt (bots get a fixed layout so a run can be replayed).
  const world = WORLD.map((def, w) => { const t = build(def); t.k = 'w' + w; t.level = { title: def.name, say: def.say, map: t.map, hazards: [], props: () => def.props(root.__tiBot ? seeded(w + 1) : Math.random, t), tower: t, ...exits(t) }; return t; });
  if (root.WORLDS && root.WORLDS.length >= 4 && !root.WORLDS[0].levels.some(l => l.tower)) world.forEach((t, w) => root.WORLDS[w].levels.push(t.level));
  root.CLIMB = { list: DEFS.map(d => ({ key: d.key, name: d.name, tag: d.tag, top: d.steps * RISE })), make, world, seeded };
})(typeof window !== 'undefined' ? window : globalThis);
