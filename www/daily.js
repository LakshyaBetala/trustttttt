// Daily Trap: one level per day, the same for everyone, built from hand-made templates on the custom-level pipeline.
(function (root) {
  'use strict';
  const C = root.CUSTOM;
  const grid = edit => { const rows = C.blank().map(r => r.split('')); const put = (x, y, c) => { rows[y][x] = c; }; const row = (x0, x1, y, c) => { for (let x = x0; x <= x1; x++) put(x, y, c); }; const pit = (x0, x1) => { for (let y = 13; y < 18; y++) row(x0, x1, y, '.'); }; edit(put, row, pit); return rows.map(r => r.join('')); };

  const TEMPLATES = [
    { title: 'Chain gang', say: 'Wait for the ball. Or don\'t. Free will is a myth.', rows: grid((put, row, pit) => { put(2, 12, 'P'); pit(7, 8); put(18, 8, 'B'); put(18, 7, '#'); put(11, 12, 'Q'); row(23, 24, 12, '^'); put(26, 13, 'T'); put(29, 12, 'O'); }) },
    { title: 'Saw what you did', say: 'A saw, a cannon, a door that lies. Jump early, jump often.', rows: grid((put, row, pit) => { put(2, 12, 'P'); put(10, 12, 'W'); row(16, 17, 12, '^'); put(23, 12, 'o'); put(26, 12, '<'); put(29, 12, 'O'); }) },
    { title: 'Fall guy era', say: 'The bridge is fine. Do NOT stop on it.', rows: grid((put, row, pit) => { row(1, 30, 0, '#'); put(2, 12, 'P'); pit(8, 15); row(8, 15, 13, 'F'); put(18, 12, 'G'); row(25, 26, 1, 'v'); put(29, 1, 'G'); put(30, 12, 'O'); }) },
    { title: 'Rizz check', say: 'An ad, a crusher, and a door that lies. Normal Tuesday.', rows: grid((put, row, pit) => { put(2, 12, 'P'); put(8, 12, 'a'); put(15, 12, 'K'); pit(18, 19); put(25, 12, 'o'); put(27, 12, '^'); put(29, 12, 'O'); }) },
    { title: 'Belt and suspenders', say: 'Belts go right. Saw goes both ways. The checkpoint goes bye.', rows: grid((put, row, pit) => { put(2, 12, 'P'); row(4, 9, 13, ']'); pit(10, 11); put(14, 12, 'f'); row(16, 23, 13, ']'); put(18, 12, 'W'); put(23, 12, '!'); pit(25, 25); put(25, 13, 'T'); put(29, 12, 'o'); put(30, 12, 'O'); }) },
    { title: 'Lights out, eyes closed', say: 'Low power mode. The spikes still work. So does the ball.', rows: grid((put, row, pit) => { put(2, 12, 'P'); put(5, 12, 'D'); row(9, 10, 12, '!'); put(16, 8, 'B'); put(16, 7, '#'); put(19, 12, 'K'); for (let y = 9; y <= 12; y++) put(24, y, 'H'); put(27, 12, 'o'); put(30, 12, 'O'); }) },
    { title: 'Upside down, inside out', say: "Screen's flipped. Hands are flipped. Your brain? Also cooked.", rows: grid((put, row, pit) => { put(2, 12, 'P'); put(3, 12, 'R'); put(4, 12, 'U'); pit(7, 8); put(12, 12, 'I'); pit(16, 17); row(18, 21, 13, '['); pit(22, 23); put(27, 12, 'r'); put(29, 12, '<'); }) },
  ];
  // The Daily is two screens: template A, then template B, as one continuous run (62 tiles wide). A loses its exits and
  // B its spawn; a reset at the seam undoes A's gravity / controls / screen tricks so B starts sane. Two unannounced
  // surprises (a lag freeze, a blackout or a screen flip) are planted on B's floor, seeded by the day. Template 6 has a
  // troll portal that sends you back to its own start, so it only ever plays as screen two; template 1's cannon fires
  // across the whole screen, so it only ever plays as screen one.
  // Every pair is verified by the chained solver bots (npm test); the one pairing they cannot prove is left out.
  const SKIP = ['4-6'], PAIRS = []; for (let a = 0; a < 6; a++) for (let b = 0; b < 7; b++) if (a !== b && b !== 1 && !SKIP.includes(a + '-' + b)) PAIRS.push([a, b]);
  const SEAM = 31;
  const stitch = (A, B) => A.rows.map((ra, y) => {
    let right = B.rows[y].slice(1).replace('P', '.');
    if (y >= 1 && y <= 12 && right[0] === '.') right = 'X' + right.slice(1);
    return ra.slice(0, SEAM).replace(/[OrR]/g, '.') + right;
  });
  function plant(rows, n) {
    const g = rows.map(r => r.split('')), floor = '#CF][', spots = [];
    for (let x = SEAM + 5; x < g[0].length - 4; x++) if (g[12][x] === '.' && g[11][x] === '.' && floor.includes(g[13][x]) && !/[^.#]/.test(g[12][x - 1] + g[12][x + 1])) spots.push(x);
    const kinds = ['Q', 'D', 'U'], k0 = n % 3, picks = [];
    for (let j = 0; j < spots.length && picks.length < 2; j++) { const x = spots[(n * 7 + j * 11) % spots.length]; if (picks.every(q => Math.abs(q - x) >= 4)) picks.push(x); }
    picks.forEach((x, j) => { g[12][x] = kinds[(k0 + j) % 3]; });
    return g.map(r => r.join(''));
  }
  const dayNumber = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 10, 1)) / 864e5) + 1;
  function forDay(n) {
    const k = ((n % PAIRS.length) + PAIRS.length) % PAIRS.length, pair = PAIRS[(k * 7) % PAIRS.length]; // stride 7 (coprime with the 30 pairs): every pair once per cycle
    const A = TEMPLATES[pair[0]], B = TEMPLATES[pair[1]], rows = plant(stitch(A, B), n);
    const level = C.compile({ title: `Daily #${n} · ${A.title} × ${B.title}`, say: A.say, rows });
    level.rows = rows; level.daily = n; level.pair = pair;
    if (root.GAUNTLET) root.GAUNTLET.daily(level, n); // behind its door: three traps picked by the day
    return level;
  }
  root.DAILY = { TEMPLATES, PAIRS, dayNumber, forDay, today: () => forDay(dayNumber()) };
  if (typeof module !== 'undefined') module.exports = root.DAILY;
})(typeof window !== 'undefined' ? window : globalThis);
