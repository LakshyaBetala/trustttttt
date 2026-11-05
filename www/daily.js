// Daily Trap: one level per day, the same for everyone, built from hand-made templates on the custom-level pipeline.
(function (root) {
  'use strict';
  const C = root.CUSTOM;
  const grid = edit => { const rows = C.blank().map(r => r.split('')); const put = (x, y, c) => { rows[y][x] = c; }; const row = (x0, x1, y, c) => { for (let x = x0; x <= x1; x++) put(x, y, c); }; const pit = (x0, x1) => { for (let y = 13; y < 18; y++) row(x0, x1, y, '.'); }; edit(put, row, pit); return rows.map(r => r.join('')); };

  const TEMPLATES = [
    { title: 'Chain gang', say: 'Wait for the ball. Or don\'t. Free will is a myth.', rows: grid((put, row, pit) => { put(2, 12, 'P'); pit(7, 8); put(18, 8, 'B'); put(18, 7, '#'); put(11, 12, 'Q'); row(23, 24, 12, '^'); put(26, 13, 'T'); put(29, 12, 'O'); }) },
    { title: 'Saw mill', say: 'A saw, a cannon, a door that lies. Jump early, jump often.', rows: grid((put, row, pit) => { put(2, 12, 'P'); put(10, 12, 'W'); row(16, 17, 12, '^'); put(23, 12, 'o'); put(26, 12, '<'); put(29, 12, 'O'); }) },
    { title: 'Fall guy', say: 'The bridge is fine. Do NOT stop on it.', rows: grid((put, row, pit) => { row(1, 30, 0, '#'); put(2, 12, 'P'); pit(8, 15); row(8, 15, 13, 'F'); put(18, 12, 'G'); row(25, 26, 1, 'v'); put(29, 1, 'G'); put(30, 12, 'O'); }) },
    { title: 'Rizz check', say: 'An ad, a crusher, and a door that lies. Normal Tuesday.', rows: grid((put, row, pit) => { put(2, 12, 'P'); put(8, 12, 'a'); put(15, 12, 'K'); pit(18, 19); put(25, 12, 'o'); put(27, 12, '^'); put(29, 12, 'O'); }) },
  ];
  const dayNumber = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 10, 1)) / 864e5) + 1;
  function forDay(n) {
    const t = TEMPLATES[((n % TEMPLATES.length) + TEMPLATES.length) % TEMPLATES.length];
    const level = C.compile({ title: `Daily #${n} · ${t.title}`, say: t.say, rows: t.rows });
    level.rows = t.rows; level.daily = n;
    return level;
  }
  root.DAILY = { TEMPLATES, dayNumber, forDay, today: () => forDay(dayNumber()) };
  if (typeof module !== 'undefined') module.exports = root.DAILY;
})(typeof window !== 'undefined' ? window : globalThis);
