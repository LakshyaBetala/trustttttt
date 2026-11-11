// THE TOWERS: tall continuous levels (32 tiles wide, about six screens high). A missed jump is a fall, and how far you
// fall depends on where you miss:
//   - the ledges zig-zag up in six fixed columns, so every gap between them is a shaft that runs the whole height;
//   - on every second flight the side shafts are bridged (a miss there costs one or two flights);
//   - the centre shaft is never bridged: miss there and you go all the way back to the floor.
// Four towers share that skeleton and differ in what makes them hard:
//   0 THE CLIMB        nothing but gravity (four ledges crumble)
//   1 NO STANDING      every ledge crumbles a moment after you land
//   2 RANDOM ACCESS    saws ride seven of the shafts (the centre one too), placed afresh every time you enter
//   3 HE IS THE TOWER  the narrator hangs over you and drops his words on your head the whole way up
// Towers 0 and 1 cannot kill. In 2 and 3 a hit sends you back to the floor, which is the same thing a fall does.
(function (root) {
  'use strict';
  const COLS = 32, XS = [2, 7, 12, 17, 22, 27], RISE = 3, CENTRE = 15;
  const DEFS = [
    { key: 'climb', name: 'THE CLIMB', tag: 'no traps. just gravity.', line: 'k_start', steps: 30, say: 'no traps. no deaths. just gravity. and a very long way down.', crumble: i => i % 7 === 5 },
    { key: 'crumble', name: 'NO STANDING', tag: 'every ledge breaks under you.', line: 'k_start2', steps: 30, say: 'every ledge breaks. keep moving. thinking is how you fall.', crumble: () => true },
    { key: 'random', name: 'RANDOM ACCESS', tag: 'saws in the shafts. never in the same place twice.', line: 'k_start3', steps: 32, say: 'i moved some things around. where? fun question.', crumble: i => i % 9 === 4,
      props(steps, gaps, rng) {
        const pick = (arr, k) => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).slice(0, k).map(a => a[1]);
        // only shafts with no bridge inside the saw's travel: the centre shaft, and mid-flight side shafts (a saw must never come up through the ledge you land on)
        return pick(gaps.filter(g => g.i > 2 && (g.centre || g.i % 5 === 1 || g.i % 5 === 3)), 7).map(g => ({ type: 'saw', x0: g.mid, y0: g.row - 5, x1: g.mid, y1: g.row + 3, speed: 2.2, phase: rng() * 6 })); // each rides its shaft across the jump: wait for it to pass
      } },
    { key: 'boss', name: 'HE IS THE TOWER', tag: 'he throws words at you. all the way up.', line: 'k_start4', steps: 30, say: 'new idea. you climb. i throw words. chat loves it.', crumble: () => false, props: () => [{ type: 'boss', every: 2.6 }] },
  ];
  // Ledges narrow as the tower rises: 3 tiles wide on the first two flights (a 2-tile gap), alternating on the next two, 2 tiles
  // wide from there up (a 3-tile gap, which has to be jumped from the last few pixels of the ledge).
  const widthOf = i => (i >= 20 ? 2 : i >= 10 && i % 2 ? 2 : 3);
  function make(k, rng = Math.random) {
    const def = DEFS[k], n = def.steps, ROWS = n * RISE + 14, FLOOR = ROWS - 5, steps = [], gaps = []; let idx = 0, dir = 1;
    for (let i = 0; i < n; i++) { idx += dir; steps.push({ x: XS[idx], w: widthOf(i), row: FLOOR - RISE * (i + 1), crumble: def.crumble(i) }); if (idx === 0 || idx === XS.length - 1) dir = -dir; }
    const map = root.build(m => {
      steps.forEach((st, i) => {
        m.ledge(st.x, st.x + st.w - 1, st.row, st.crumble ? 'C' : '#');
        if (!i) return;
        const prev = steps[i - 1], lo = prev.x < st.x ? prev : st, hi = prev.x < st.x ? st : prev, g0 = lo.x + lo.w, g1 = hi.x - 1, gap = { i, g0, g1, mid: (g0 + g1 + 1) / 2, row: prev.row, centre: lo.x === XS[2] };
        if (gap.centre) gaps.push(gap); // never bridged
        else if (Math.floor(i / 5) % 2 === 1 && i % 5 !== 0) m.ledge(g0, g1, prev.row); // bridged side shaft (the turn itself is never bridged: a bridge there would hang over the jump before it)
        else gaps.push(gap);
      });
      const top = steps[n - 1]; m.put(top.x + (top.w > 2 ? 1 : 0), top.row - 1, 'O'); m.put(3, FLOOR - 1, 'P');
    }, COLS, ROWS);
    return { k, key: def.key, name: def.name, line: def.line, level: { title: def.name, say: def.say, map, hazards: def.props ? def.props(steps, gaps, rng) : [] }, steps, gaps, FLOOR, ROWS, top: n * RISE };
  }
  root.CLIMB = { list: DEFS.map(d => ({ key: d.key, name: d.name, tag: d.tag, top: d.steps * RISE })), make };
})(typeof window !== 'undefined' ? window : globalThis);
