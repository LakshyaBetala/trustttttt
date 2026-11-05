// Level authoring helpers shared by every world file. Loaded before levels/w*.js (browser) or required (node).
// Grid: 32x18 tiles of 40px. Legend: # solid · H grippy wall · C crumble (returns) · F falls (never returns)
// S spring · ^ floor spike · v ceiling spike · P start · O portal.
(function (root) {
  'use strict';

  // build(edit, cols = 32, rows = 18): bigger grids scroll (the camera follows the hero). The floor is the bottom 5 rows.
  function build(edit, COLS = 32, ROWS = 18) {
    const FLOOR = ROWS - 5, g = [];
    for (let y = 0; y < ROWS; y++) {
      const row = [];
      for (let x = 0; x < COLS; x++) row.push(x === 0 || x === COLS - 1 || y >= FLOOR ? '#' : '.');
      g.push(row);
    }
    const m = {
      fill(x0, x1, y0, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; },
      put(x, y, c) { g[y][x] = c; },
      pit(x0, x1) { m.fill(x0, x1, FLOOR, ROWS - 1, '.'); },
      ceiling() { m.fill(1, COLS - 2, 0, 0, '#'); },
      ledge(x0, x1, y, c = '#') { m.fill(x0, x1, y, y, c); },
      spikes(x0, x1, y = FLOOR - 1) { m.fill(x0, x1, y, y, '^'); },
      lava(x0, x1, y0 = FLOOR, y1 = ROWS - 1) { m.fill(x0, x1, y0, y1, '~'); },
      clear() { m.fill(1, COLS - 2, 0, ROWS - 1, '.'); },
    };
    edit(m);
    return g.map(r => r.join(''));
  }

  root.WORLDS = root.WORLDS || [];
  // defineWorld(name, tagline, levels): levels are sublevels of one continuous run. Each sublevel may define
  // `variants: [{say, taunt, tick, onJump, onTroll, hazards, fake, troll}, ...]`; one is picked per attempt
  // and merged over the sublevel's own fields. The pick is fixed per player (seeded on first launch), so each player
  // learns their own version and friends get different ones.
  root.defineWorld = (name, tagline, levels) => { root.WORLDS.push({ name, tagline, levels }); };
  root.build = build;
  if (typeof module !== 'undefined') module.exports = { build, defineWorld: root.defineWorld, WORLDS: root.WORLDS };
})(typeof window !== 'undefined' ? window : globalThis);
