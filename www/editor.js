// Level creator: paint props on the 32x18 grid, TEST it in the real engine, and SHARE only after beating it yourself.
(function (root) {
  'use strict';
  const C = root.CUSTOM;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ti_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ti_' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  // layout (world units 1280x720): grid left, palette column right (preview on top, 5-column icon grid below), bar on top
  const GX = 24, GY = 68, GS = 0.7, CELL = 40 * GS, PX = 944, PW = 312, PREV_H = 150;
  let rows = store.get('draft', null) || C.blank(), title = store.get('draftTitle', 'My trap') || 'My trap';
  let verifiedHash = store.get('verified', ''), sel = '#', painting = false, lastCell = -1, api = null, overlay = null, hoverCell = -1;
  const undo = [], snapshot = () => { undo.push(rows.slice()); if (undo.length > 30) undo.shift(); };
  let tplIdx = -1;
  const templates = () => (root.DAILY ? root.DAILY.TEMPLATES.map(t => ({ name: t.title, rows: t.rows })) : []).concat([{ name: 'Empty', rows: C.blank() }]);
  const ZONE_COL = { L: '#e0312f', A: '#7bc043', K: '#8a8f98', G: '#5b8def', I: '#c84bd6', Z: '#f2c400', D: '#9aa0aa', Q: '#2bb3c0', U: '#ff7a3d', s: '#ff5fa0', a: '#f2c400', n: '#f4f1ea', h: '#f2c400', R: '#f2c400', '!': '#c0392b' };
  const ZONE_SYM = { L: '⇢', A: '≈', K: '▼', G: '⇅', I: '⇄', Z: '»', D: '●', Q: '…', U: '↻', s: '▾', a: 'AD', n: '💬', h: 'A', R: '◌', '!': '▲' };
  const GROUPS = [['Ground', '#HCFT]['], ['Hazards', 'S^v!BW><fic'], ['Doors', 'POorRN'], ['Mind games', 'LAKGIZDQUsanhM']];

  const save = () => { store.set('draft', rows); store.set('draftTitle', title); store.set('verified', verifiedHash); };
  const isVerified = () => verifiedHash && verifiedHash === C.hashRows(rows);
  const cell = (x, y) => rows[y][x];
  const setCell = (x, y, c) => { if (x <= 0 || x >= C.COLS - 1 || y < 0 || y >= C.ROWS) return; const r = rows[y].split(''); if (r[x] === c) return; r[x] = c; rows[y] = r.join(''); verifiedHash = ''; };

  // One drawing routine for palette icons, the preview and grid cells. t animates the preview.
  function glyph(ctx, k, x, y, s, t = 0) {
    const T = 40 * s;
    if (k === '#') { ctx.fillStyle = '#7f8591'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#a7aebb'; ctx.fillRect(x, y, T, 3 * s); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y + T - 2 * s, T, 2 * s); ctx.fillRect(x + T - 2 * s, y, 2 * s, T); return; }
    if (k === 'H') { ctx.fillStyle = '#23262c'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#f2c400'; ctx.fillRect(x, y, 4 * s, T); ctx.fillRect(x + T - 4 * s, y, 4 * s, T); ctx.fillStyle = '#3b4049'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 8 * s, y + 6 * s + i * 11 * s, T - 16 * s, 3 * s); return; }
    if (k === 'C') { const j = t ? Math.sin(t * 40) * 1.5 * s : 0; ctx.fillStyle = '#7b7f88'; ctx.fillRect(x + j, y, T, T); ctx.strokeStyle = '#2f3238'; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.moveTo(x + j + 6 * s, y + 4 * s); ctx.lineTo(x + j + 16 * s, y + 17 * s); ctx.lineTo(x + j + 11 * s, y + 32 * s); ctx.moveTo(x + j + 16 * s, y + 17 * s); ctx.lineTo(x + j + 31 * s, y + 23 * s); ctx.stroke(); return; }
    if (k === 'F') { const d = t ? Math.max(0, Math.sin(t * 2)) * 14 * s : 0; ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x, y + d, T, T); ctx.fillStyle = '#2a1a12'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 * s, y + d + 5 * s + i * 9 * s, T - 8 * s, 4 * s); return; }
    if (k === 'T') { const open = t ? Math.max(0, Math.sin(t * 2)) : 0; ctx.save(); ctx.translate(x, y); ctx.rotate(open * 1.2); glyph(ctx, '#', 0, 0, s); ctx.restore(); ctx.strokeStyle = 'rgba(224,49,47,0.9)'; ctx.setLineDash([3 * s, 3 * s]); ctx.lineWidth = 2 * s; ctx.strokeRect(x + 3 * s, y + 3 * s, T - 6 * s, T - 6 * s); ctx.setLineDash([]); return; }
    if (k === 'S') { const sq = t ? Math.max(0, Math.sin(t * 5)) * 6 * s : 0; ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 2.5 * s; ctx.beginPath(); for (let i = 0; i <= 5; i++) ctx.lineTo(x + (i % 2 ? 11 : 29) * s, y + T - 4 * s - i * (5 * s - sq / 5)); ctx.stroke(); ctx.fillStyle = '#e24a3b'; ctx.fillRect(x + 4 * s, y + 10 * s + sq, T - 8 * s, 6 * s); return; }
    if (k === '^' || k === 'v') { ctx.fillStyle = '#c9ced6'; for (let i = 0; i < 2; i++) { const bx = x + (10 + i * 20) * s; ctx.beginPath(); if (k === '^') { ctx.moveTo(bx - 8 * s, y + T); ctx.lineTo(bx, y + 6 * s); ctx.lineTo(bx + 8 * s, y + T); } else { ctx.moveTo(bx - 8 * s, y); ctx.lineTo(bx, y + T - 6 * s); ctx.lineTo(bx + 8 * s, y); } ctx.fill(); } return; }
    if (k === '!') { const up = t ? Math.max(0, Math.sin(t * 3)) : 0.25; ctx.save(); ctx.beginPath(); ctx.rect(x, y, T, T); ctx.clip(); ctx.globalAlpha = 0.35 + up * 0.65; glyph(ctx, '^', x, y + (1 - up) * 26 * s, s); ctx.restore(); ctx.strokeStyle = 'rgba(192,57,43,0.8)'; ctx.setLineDash([3 * s, 3 * s]); ctx.lineWidth = 1.5 * s; ctx.strokeRect(x + 3 * s, y + 3 * s, T - 6 * s, T - 6 * s); ctx.setLineDash([]); return; }
    if (k === 'P') { api && api.drawFigure(x + T / 2, y + T / 2 + 2 * s, s * 0.95); return; }
    if (k === 'O' || k === 'o' || k === 'r') {
      ctx.fillStyle = '#2b2e34'; ctx.fillRect(x + 8 * s, y + 2 * s, T - 16 * s, T - 2 * s); ctx.fillStyle = k === 'O' ? '#fff0c8' : k === 'o' ? '#ffb0a8' : '#d8c8ff'; ctx.fillRect(x + 11 * s, y + 5 * s, T - 22 * s, T - 5 * s);
      ctx.font = `800 ${9 * s}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = k === 'O' ? '#1a1a1a' : '#8a1a1a'; ctx.fillText(k === 'O' ? 'EXIT' : k === 'o' ? 'FAKE' : '?', x + T / 2, y + T / 2 + 2 * s); return;
    }
    if (k === '[' || k === ']') { const d = k === ']' ? 1 : -1, off = t ? ((t * 60 * d) % 10 + 10) % 10 : 0; ctx.fillStyle = '#7f8591'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#1b1d22'; ctx.fillRect(x, y, T, 12 * s); ctx.fillStyle = '#f2c400'; for (let i = -1; i < 5; i++) { const cx = x + (i * 10 + off) * s; ctx.beginPath(); ctx.moveTo(cx, y + 3 * s); ctx.lineTo(cx + 4 * d * s, y + 6 * s); ctx.lineTo(cx, y + 9 * s); ctx.lineTo(cx + 1.5 * d * s, y + 9 * s); ctx.lineTo(cx + 5.5 * d * s, y + 6 * s); ctx.lineTo(cx + 1.5 * d * s, y + 3 * s); ctx.fill(); } return; }
    if (k === 'N') { ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round'; const cx = x + 20 * s; ctx.beginPath(); ctx.moveTo(cx, y + 14 * s); ctx.lineTo(cx, y + 28 * s); ctx.lineTo(cx - 5 * s, y + 40 * s); ctx.moveTo(cx, y + 28 * s); ctx.lineTo(cx + 5 * s, y + 40 * s); ctx.moveTo(cx, y + 18 * s); ctx.lineTo(cx - 7 * s, y + 26 * s); ctx.moveTo(cx, y + 18 * s); ctx.lineTo(cx + 7 * s, y + 26 * s + (t ? Math.sin(t * 8) * 4 * s : 0)); ctx.stroke(); ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(cx, y + 8 * s, 6 * s, 0, Math.PI * 2); ctx.fill(); return; }
    if (k === 'i') { const d = t ? Math.max(0, Math.sin(t * 2)) * 16 * s : 0; const g = ctx.createLinearGradient(x + 12 * s, 0, x + 28 * s, 0); g.addColorStop(0, '#dff6ff'); g.addColorStop(1, '#4a86b8'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + 12 * s, y + d); ctx.lineTo(x + 28 * s, y + d); ctx.lineTo(x + 22 * s, y + d + 18 * s); ctx.lineTo(x + 20 * s, y + d + 34 * s); ctx.lineTo(x + 18 * s, y + d + 18 * s); ctx.closePath(); ctx.fill(); return; }
    if (k === 'c') { const a = t ? Math.sin(t * 2) * 0.8 : 0.3; ctx.strokeStyle = 'rgba(255,80,70,0.9)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x + 20 * s, y + 8 * s); ctx.lineTo(x + 20 * s + Math.sin(a) * 30 * s, y + 8 * s + Math.cos(a) * 30 * s); ctx.stroke(); ctx.fillStyle = '#2b2e34'; ctx.beginPath(); ctx.ellipse(x + 20 * s, y + 8 * s, 10 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ff2e2e'; ctx.beginPath(); ctx.arc(x + 14 * s, y + 11 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill(); return; }
    if (k === 'f') { const leave = t ? Math.max(0, Math.sin(t * 1.5)) * 10 * s : 0; ctx.fillStyle = '#9aa0aa'; ctx.fillRect(x + 12 * s + leave, y + 6 * s, 3 * s, 32 * s); ctx.fillStyle = leave > 5 ? '#e0312f' : '#7bc043'; ctx.beginPath(); ctx.moveTo(x + 15 * s + leave, y + 7 * s); ctx.lineTo(x + 34 * s + leave, y + 13 * s); ctx.lineTo(x + 15 * s + leave, y + 20 * s); ctx.fill(); ctx.fillStyle = '#2b2e34'; ctx.fillRect(x + 8 * s + leave, y + 36 * s, 11 * s, 3 * s); return; }
    if (k === 'M') { const d = t ? Math.sin(t * 2) * 10 * s : 0; ctx.fillStyle = '#5d636c'; ctx.fillRect(x + 2 * s + d, y + 14 * s, T - 4 * s, 10 * s); ctx.fillStyle = '#f2c400'; ctx.fillRect(x + 2 * s + d, y + 14 * s, T - 4 * s, 3 * s); return; }
    if (k === 'B') { const a = t ? Math.sin(t * 2.2) * 0.8 : 0.3; ctx.save(); ctx.translate(x + T / 2, y + 3 * s); ctx.rotate(a); ctx.strokeStyle = '#8e949d'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22 * s); ctx.stroke(); const g = ctx.createRadialGradient(-3 * s, 24 * s, 1, 0, 27 * s, 10 * s); g.addColorStop(0, '#a9adb5'); g.addColorStop(1, '#1c1f24'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 27 * s, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
    if (k === 'W') { ctx.save(); ctx.translate(x + T / 2, y + T / 2); ctx.rotate(t * 9); ctx.fillStyle = '#c9ced6'; ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.lineTo(Math.cos(a) * 16 * s, Math.sin(a) * 16 * s); ctx.lineTo(Math.cos(a + 0.26) * 11 * s, Math.sin(a + 0.26) * 11 * s); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#3b4047'; ctx.beginPath(); ctx.arc(0, 0, 4 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
    if (k === '>' || k === '<') { const f = t ? Math.max(0, 1 - (t % 1.5) * 4) : 0; ctx.save(); ctx.translate(x + T / 2, y + T / 2); if (k === '<') ctx.scale(-1, 1); ctx.fillStyle = '#5a3b22'; ctx.fillRect(-12 * s, 4 * s, 20 * s, 8 * s); ctx.fillStyle = '#2b2e33'; ctx.fillRect(-10 * s - f * 3 * s, -6 * s, 26 * s, 12 * s); ctx.fillStyle = '#121418'; ctx.fillRect(14 * s, -5 * s, 4 * s, 10 * s); if (f) { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(22 * s, 0, 7 * s * f, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); return; }
    ctx.strokeStyle = ZONE_COL[k] || '#fff'; ctx.setLineDash([3 * s, 3 * s]); ctx.lineWidth = 1.5 * s; ctx.strokeRect(x + 3 * s, y + 3 * s, T - 6 * s, T - 6 * s); ctx.setLineDash([]);
    ctx.font = `800 ${(k === 'a' ? 11 : 16) * s}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ZONE_COL[k] || '#fff'; ctx.fillText(ZONE_SYM[k] || k, x + T / 2, y + T / 2 + 1);
  }

  // Footprint guides so multi-tile props read at a glance: mover path, saw patrol, ball swing, cannon line, marker link.
  function guides(ctx) {
    ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
    for (let y = 0; y < C.ROWS; y++) for (let x = 1; x < C.COLS - 1; x++) {
      const c = cell(x, y), cx = x * CELL, cy = y * CELL;
      if (c === 'M') { ctx.strokeStyle = 'rgba(242,196,0,0.6)'; ctx.strokeRect(cx, cy + 14 * GS, CELL * 3, 10 * GS); ctx.strokeRect(cx + CELL * 5, cy + 14 * GS, CELL * 3, 10 * GS); ctx.beginPath(); ctx.moveTo(cx + CELL * 3, cy + CELL / 2); ctx.lineTo(cx + CELL * 5, cy + CELL / 2); ctx.stroke(); }
      else if (c === 'W') { ctx.strokeStyle = 'rgba(201,206,214,0.6)'; ctx.beginPath(); ctx.moveTo(cx + CELL / 2, cy + CELL / 2); ctx.lineTo(cx + CELL * 4.5, cy + CELL / 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + CELL * 4.5, cy + CELL / 2, 16 * GS, 0, Math.PI * 2); ctx.stroke(); }
      else if (c === 'B') { ctx.strokeStyle = 'rgba(201,206,214,0.5)'; ctx.beginPath(); ctx.arc(cx + CELL / 2, cy + CELL / 2, 160 * GS, 0.45, Math.PI - 0.45); ctx.stroke(); }
      else if (c === '>' || c === '<') { ctx.strokeStyle = 'rgba(255,107,157,0.6)'; ctx.beginPath(); ctx.moveTo(cx + CELL / 2, cy + CELL / 2); ctx.lineTo(c === '>' ? CELL * (C.COLS - 1) : CELL, cy + CELL / 2); ctx.stroke(); }
    }
    ctx.restore();
  }

  function draw(ed) {
    api = ed; const { ctx, W, H, FONT } = ed, t = ed.clock;
    ctx.fillStyle = '#1b1e25'; ctx.fillRect(0, 0, W, H);
    // grid
    ctx.save(); ctx.translate(GX, GY);
    const sky = ctx.createLinearGradient(0, 0, 0, CELL * C.ROWS); sky.addColorStop(0, '#1e2736'); sky.addColorStop(1, '#4a3f4a'); ctx.fillStyle = sky; ctx.fillRect(0, 0, CELL * C.COLS, CELL * C.ROWS);
    for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < C.COLS; x++) { const c = rows[y][x]; if (c !== '.') glyph(ctx, c, x * CELL, y * CELL, GS); }
    guides(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= C.COLS; x++) { ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, CELL * C.ROWS); }
    for (let y = 0; y <= C.ROWS; y++) { ctx.moveTo(0, y * CELL); ctx.lineTo(CELL * C.COLS, y * CELL); }
    ctx.stroke();
    if (hoverCell >= 0) { const hx = hoverCell % C.COLS, hy = Math.floor(hoverCell / C.COLS); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.strokeRect(hx * CELL, hy * CELL, CELL, CELL); }
    ctx.restore();
    // top bar
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#f4f1ea';
    ctx.fillText(title, GX + 112, 30);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = isVerified() ? '#7bc043' : 'rgba(244,241,234,0.5)'; ctx.fillText(isVerified() ? '✓ verified · ready to share' : 'beat it in TEST to unlock SHARE', GX + 112, 52);
    ed.button(GX, 14, 100, 40, '← BACK', () => { save(); ed.exit(); }, false);
    ed.button(GX + 330, 14, 90, 40, 'TITLE', () => prompt('title'), false);
    ed.button(GX + 428, 14, 120, 40, 'TEMPLATE', () => { const tp = templates(); tplIdx = (tplIdx + 1) % tp.length; snapshot(); rows = tp[tplIdx].rows.slice(); verifiedHash = ''; save(); ed.toast(`Template: ${tp[tplIdx].name}. Edit it, beat it, share it.`); }, false);
    ed.button(GX + 556, 14, 90, 40, 'UNDO', () => { if (undo.length) { rows = undo.pop(); verifiedHash = ''; save(); } }, false);
    ed.button(GX + 654, 14, 90, 40, 'CLEAR', () => { snapshot(); rows = C.blank(); verifiedHash = ''; save(); }, false);
    ed.button(GX + 752 + 118 + 136, 14, 118, 40, 'SURPRISE', () => {
      const floor = []; for (let y = 1; y < C.ROWS - 1; y++) for (let x = 2; x < C.COLS - 2; x++) if (rows[y][x] === '.' && '#CF]['.includes(rows[y + 1][x])) floor.push([x, y]);
      if (floor.length < 3) { ed.toast('Draw some floor first.'); return; }
      snapshot(); const pool = 'LAKGIZDQUsanhf!iN';
      for (let i = 0; i < 3; i++) { const [x, y] = floor.splice(Math.floor(Math.random() * floor.length), 1)[0], k = pool[Math.floor(Math.random() * pool.length)]; rows[y] = rows[y].slice(0, x) + k + rows[y].slice(x + 1); }
      verifiedHash = ''; save(); ed.toast('Three surprises planted. Find them in TEST.'); ed.sfx.pop();
    }, false);
    ed.button(GX + 752, 14, 110, 40, 'TEST ▶', test, true);
    ed.button(GX + 870, 14, 128, 40, isVerified() ? 'SHARE' : 'SHARE 🔒', share, isVerified());
    // preview panel: the selected prop, animated, with its name and what it does
    const cur = sel === '.' ? { name: 'Eraser', hint: 'Tap a prop to remove it. Tapping a placed prop with the same tool also removes it.' } : C.BY_KEY[sel];
    ed.rr(ctx, PX, GY, PW, PREV_H, 12); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    ed.rr(ctx, PX + 12, GY + 12, 110, PREV_H - 24, 10); ctx.fillStyle = '#2a3447'; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(PX + 12, GY + 12, 110, PREV_H - 24); ctx.clip();
    if (sel === '.') { ctx.font = `800 40px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#f4f1ea'; ctx.fillText('✕', PX + 67, GY + PREV_H / 2); }
    else { if ('#HCFTS^!PM'.includes(sel) || sel === 'B') { ctx.fillStyle = '#7f8591'; ctx.fillRect(PX + 12, GY + PREV_H - 12 - 14, 110, 14); } glyph(ctx, sel, PX + 67 - 32, GY + PREV_H / 2 - 32 - (sel === 'B' ? 20 : 0), 1.6, t); }
    ctx.restore();
    ctx.textAlign = 'left'; ctx.font = `400 26px ${ed.DISPLAY || FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(cur.name.toUpperCase(), PX + 134, GY + 30);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.8)';
    const words = cur.hint.split(' '); let line = '', ly = GY + 56;
    for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > PW - 150) { ctx.fillText(line, PX + 134, ly); ly += 17; line = w; } else line = test; }
    ctx.fillText(line, PX + 134, ly);
    ctx.fillStyle = 'rgba(244,241,234,0.45)'; ctx.font = `600 12px ${FONT}`; ctx.fillText(C.BY_KEY[sel] && C.BY_KEY[sel].kind === 'zone' ? 'invisible to players' : 'tap or drag on the grid', PX + 134, GY + PREV_H - 18);
    // palette: grouped icons, 5 per row
    let py = GY + PREV_H + 8;
    const cw = 48, ch = 48, cols = 6;
    const items = GROUPS.map(([n, k], i) => (i === 0 ? [n, '.' + k] : [n, k]));
    for (const [label, keys] of items) {
      ctx.textAlign = 'left'; ctx.font = `800 11px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.45)'; ctx.fillText(label.toUpperCase(), PX + 8, py + 7); py += 16;
      [...keys].forEach((k, n) => {
        const x = PX + 6 + (n % cols) * (cw + 3), y = py + Math.floor(n / cols) * (ch + 3), on = sel === k;
        ed.rr(ctx, x, y, cw, ch, 8); ctx.fillStyle = on ? 'rgba(242,196,0,0.22)' : 'rgba(255,255,255,0.05)'; ctx.fill();
        if (on) { ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke(); }
        if (k === '.') { ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#f4f1ea'; ctx.fillText('✕', x + cw / 2, y + ch / 2); }
        else glyph(ctx, k, x + cw / 2 - 18, y + ch / 2 - 18, 0.9);
        ed.hits.push({ x, y, w: cw, h: ch, fn: () => { sel = k; ed.sfx.tick(); } });
      });
      py += Math.ceil(keys.length / cols) * (ch + 3) + 4;
    }
    // bottom strip under the grid: live stats + rules
    const gb = GY + CELL * C.ROWS + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(GX, gb, CELL * C.COLS, 60);
    const v = C.validate(rows), count = rows.join('').replace(/[.#]/g, '').length;
    ctx.textAlign = 'left'; ctx.font = `700 14px ${FONT}`; ctx.fillStyle = v.ok ? '#7bc043' : '#ff8a5b';
    ctx.fillText(v.ok ? `✓ playable layout · ${count} props placed` : v.errors[0], GX + 12, gb + 20);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)';
    ctx.fillText('Players die to anything you place, so keep one honest route. You must beat it yourself before SHARE unlocks. Friends who clear it get +5 aura.', GX + 12, gb + 42);
  }

  function pointer(type, wx, wy) {
    if (type === 'up') { painting = false; lastCell = -1; return; }
    const gx = Math.floor((wx - GX) / CELL), gy = Math.floor((wy - GY) / CELL);
    if (gx < 0 || gx >= C.COLS || gy < 0 || gy >= C.ROWS) { if (type === 'down') painting = false; hoverCell = -1; return; }
    hoverCell = gy * C.COLS + gx;
    if (type === 'down') { painting = true; snapshot(); }
    if (!painting) return;
    const key = gy * C.COLS + gx;
    if (key === lastCell) return;
    lastCell = key;
    const single = 'PORrMBW<>'.includes(sel);
    if (single && type === 'move') return;
    // tap a placed prop with the same tool to remove it; otherwise place (Start is unique)
    if (type === 'down' && sel !== '.' && cell(gx, gy) === sel) { setCell(gx, gy, '.'); if (api) api.sfx.pop(); return; }
    if (sel === 'P') for (let y = 0; y < C.ROWS; y++) rows[y] = rows[y].replace(/P/g, '.');
    setCell(gx, gy, sel);
    if (api) api.sfx.tick();
  }
  function key(code) { if (code === 'Escape') { save(); api.exit(); } if (code === 'KeyZ') { if (undo.length) { rows = undo.pop(); verifiedHash = ''; save(); } } }

  function test() {
    const v = C.validate(rows);
    if (!v.ok) { api.toast(v.errors[0]); api.sfx.die(); return; }
    save(); const level = C.compile({ title, say: `${title}. Made by you. Trust yourself? Lol.`, rows }); level.rows = rows.slice();
    api.play(level);
  }
  function verified(level) { if (level && level.rows) { verifiedHash = C.hashRows(level.rows); save(); api.toast('Verified. SHARE unlocked.'); } }
  function share() {
    if (!isVerified()) { api.toast('Beat your own level first (TEST). No impossible levels.'); api.sfx.die(); return; }
    const code = C.encode({ title, say: '', rows });
    const text = `Beat my Trust Issues level "${title}"? Paste this code in the game: ${code}`;
    if (navigator.share) navigator.share({ text }).catch(() => showOverlay('share', code));
    else showOverlay('share', code);
  }

  // DOM overlay for text entry (title, share code): canvas text input is not worth the pain on mobile.
  function showOverlay(kind, value) {
    hideOverlay();
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;z-index:9;font-family:system-ui,sans-serif';
    const box = document.createElement('div');
    box.style.cssText = 'background:#1b1e25;color:#f4f1ea;padding:20px;border-radius:14px;width:min(560px,92vw);box-shadow:0 10px 40px rgba(0,0,0,0.6)';
    const h = document.createElement('div'); h.style.cssText = 'font-weight:800;font-size:18px;margin-bottom:10px';
    const input = document.createElement(kind === 'share' ? 'textarea' : 'input');
    input.style.cssText = 'width:100%;box-sizing:border-box;font-size:15px;padding:10px;border-radius:8px;border:1px solid #444;background:#0f1116;color:#fff;font-family:inherit';
    if (kind === 'share') { h.textContent = 'Your level code — send it to a friend'; input.value = value; input.rows = 4; input.readOnly = true; }
    else if (kind === 'code') { h.textContent = "Paste a friend's level code"; input.placeholder = 'TI1.…'; }
    else if (kind === 'promo') { h.textContent = 'Enter a code'; input.placeholder = 'code'; }
    else { h.textContent = 'Level title'; input.value = value; input.maxLength = 24; }
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;margin-top:12px;justify-content:flex-end';
    const mk = (label, fn, primary) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = `padding:10px 16px;border-radius:10px;border:0;font-weight:800;cursor:pointer;background:${primary ? '#f2c400' : '#2b2e34'};color:${primary ? '#1a1a1a' : '#fff'}`; b.onclick = fn; row.appendChild(b); };
    if (kind === 'share') { mk('Copy', () => { input.select(); try { navigator.clipboard.writeText(value); } catch (e) { document.execCommand('copy'); } api.toast('Copied.'); }, true); mk('Close', hideOverlay, false); }
    else if (kind === 'promo') { mk('Redeem', () => { const v = input.value; hideOverlay(); if (promoCb) promoCb(v); }, true); mk('Cancel', hideOverlay, false); }
    else if (kind === 'code') { mk('Play', () => { const c = C.decode(input.value); if (!c) { h.textContent = 'That code is not valid. Ask for it again.'; return; } hideOverlay(); const level = C.compile(c); level.rows = c.rows; api.playCode(level); }, true); mk('Cancel', hideOverlay, false); }
    else { mk('Save', () => { title = input.value.trim() || 'My trap'; save(); hideOverlay(); }, true); mk('Cancel', hideOverlay, false); }
    // Escape closes, Enter presses the primary button (the game's own key handler ignores keys typed in here)
    input.addEventListener('keydown', e => { if (e.key === 'Escape') hideOverlay(); else if (e.key === 'Enter' && kind !== 'share') { e.preventDefault(); row.firstChild.click(); } });
    box.append(h, input, row); o.appendChild(box); document.body.appendChild(o); overlay = o; setTimeout(() => input.focus(), 50);
  }
  function hideOverlay() { if (overlay) { overlay.remove(); overlay = null; } }
  function prompt(kind) { showOverlay(kind, title); }

  let promoCb = null;
  root.__editor = { draw, pointer, key, verified, open: ed => { api = ed; sel = '#'; }, askCode: ed => { api = ed; showOverlay('code'); }, askPromo: (ed, cb) => { api = ed; promoCb = cb; showOverlay('promo'); } };
})(typeof window !== 'undefined' ? window : globalThis);
