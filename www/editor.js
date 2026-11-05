// Level creator: paint props on the 32x18 grid, TEST it in the real engine, and SHARE only after beating it yourself.
(function (root) {
  'use strict';
  const C = root.CUSTOM;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ti_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ti_' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  // layout (world units 1280x720): grid on the left, palette column on the right, bar on top, hint strip at the bottom
  const GX = 24, GY = 68, GS = 0.76, CELL = 40 * GS, PX = 1024, PW = 232;
  let rows = store.get('draft', null) || C.blank(), title = store.get('draftTitle', 'My trap') || 'My trap';
  let verifiedHash = store.get('verified', ''), sel = '#', painting = false, lastCell = -1, api = null, overlay = null;
  const undo = [], snapshot = () => { undo.push(rows.slice()); if (undo.length > 30) undo.shift(); };
  let tplIdx = -1;
  // starter templates: the daily traps (bot-verified, so they are known-solvable starting points)
  const templates = () => (root.DAILY ? root.DAILY.TEMPLATES.map(t => ({ name: t.title, rows: t.rows })) : []).concat([{ name: 'Empty', rows: C.blank() }]);
  const ZONE_COL = { L: '#e0312f', A: '#7bc043', K: '#8a8f98', G: '#5b8def', I: '#c84bd6', Z: '#f2c400', D: '#222', Q: '#2bb3c0', U: '#ff7a3d', s: '#ff5fa0', a: '#f2c400', n: '#f4f1ea', h: '#f2c400', R: '#f2c400', '!': '#c0392b' };
  const ZONE_SYM = { L: '⇢', A: '≈', K: '▼', G: '⇅', I: '⇄', Z: '»', D: '●', Q: '…', U: '↻', s: '▾', a: 'AD', n: '💬', h: 'A', R: '◌', '!': '▲' };

  const save = () => { store.set('draft', rows); store.set('draftTitle', title); store.set('verified', verifiedHash); };
  const isVerified = () => verifiedHash && verifiedHash === C.hashRows(rows);
  const setCell = (x, y, c) => { if (x <= 0 || x >= C.COLS - 1 || y < 0 || y >= C.ROWS) return; const r = rows[y].split(''); if (r[x] === c) return; r[x] = c; rows[y] = r.join(''); };

  // One drawing routine for palette icons and grid cells, so what you place is what you see.
  function glyph(ctx, k, x, y, s) {
    const T = 40 * s;
    if (k === '#') { ctx.fillStyle = '#7f8591'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#a7aebb'; ctx.fillRect(x, y, T, 3 * s); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y + T - 2 * s, T, 2 * s); ctx.fillRect(x + T - 2 * s, y, 2 * s, T); return; }
    if (k === 'H') { ctx.fillStyle = '#23262c'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#f2c400'; ctx.fillRect(x, y, 4 * s, T); ctx.fillRect(x + T - 4 * s, y, 4 * s, T); ctx.fillStyle = '#3b4049'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 8 * s, y + 6 * s + i * 11 * s, T - 16 * s, 3 * s); return; }
    if (k === 'C') { ctx.fillStyle = '#7b7f88'; ctx.fillRect(x, y, T, T); ctx.strokeStyle = '#2f3238'; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.moveTo(x + 6 * s, y + 4 * s); ctx.lineTo(x + 16 * s, y + 17 * s); ctx.lineTo(x + 11 * s, y + 32 * s); ctx.moveTo(x + 16 * s, y + 17 * s); ctx.lineTo(x + 31 * s, y + 23 * s); ctx.stroke(); return; }
    if (k === 'F') { ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#2a1a12'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 * s, y + 5 * s + i * 9 * s, T - 8 * s, 4 * s); return; }
    if (k === 'T') { glyph(ctx, '#', x, y, s); ctx.strokeStyle = 'rgba(224,49,47,0.9)'; ctx.setLineDash([3 * s, 3 * s]); ctx.lineWidth = 2 * s; ctx.strokeRect(x + 3 * s, y + 3 * s, T - 6 * s, T - 6 * s); ctx.setLineDash([]); return; }
    if (k === 'S') { ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 2.5 * s; ctx.beginPath(); for (let i = 0; i <= 5; i++) ctx.lineTo(x + (i % 2 ? 11 : 29) * s, y + T - 4 * s - i * 5 * s); ctx.stroke(); ctx.fillStyle = '#e24a3b'; ctx.fillRect(x + 4 * s, y + 10 * s, T - 8 * s, 6 * s); return; }
    if (k === '^' || k === 'v') { ctx.fillStyle = '#c9ced6'; for (let i = 0; i < 2; i++) { const bx = x + (10 + i * 20) * s; ctx.beginPath(); if (k === '^') { ctx.moveTo(bx - 8 * s, y + T); ctx.lineTo(bx, y + 6 * s); ctx.lineTo(bx + 8 * s, y + T); } else { ctx.moveTo(bx - 8 * s, y); ctx.lineTo(bx, y + T - 6 * s); ctx.lineTo(bx + 8 * s, y); } ctx.fill(); } return; }
    if (k === 'P') { ctx.strokeStyle = '#15161c'; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + T / 2, y + 14 * s); ctx.lineTo(x + T / 2, y + 28 * s); ctx.moveTo(x + T / 2, y + 28 * s); ctx.lineTo(x + T / 2 - 6 * s, y + T - 2 * s); ctx.moveTo(x + T / 2, y + 28 * s); ctx.lineTo(x + T / 2 + 6 * s, y + T - 2 * s); ctx.moveTo(x + T / 2 - 7 * s, y + 22 * s); ctx.lineTo(x + T / 2 + 7 * s, y + 18 * s); ctx.stroke(); ctx.fillStyle = '#f3e6d3'; ctx.beginPath(); ctx.arc(x + T / 2, y + 9 * s, 5 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); return; }
    if (k === 'O' || k === 'o' || k === 'r') {
      ctx.fillStyle = '#2b2e34'; ctx.fillRect(x + 8 * s, y + 2 * s, T - 16 * s, T - 2 * s); ctx.fillStyle = k === 'O' ? '#fff0c8' : k === 'o' ? '#ffb0a8' : '#d8c8ff'; ctx.fillRect(x + 11 * s, y + 5 * s, T - 22 * s, T - 5 * s);
      ctx.font = `800 ${9 * s}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = k === 'O' ? '#1a1a1a' : '#8a1a1a'; ctx.fillText(k === 'O' ? 'EXIT' : k === 'o' ? 'FAKE' : '?', x + T / 2, y + T / 2 + 2 * s); return;
    }
    if (k === 'M') { ctx.fillStyle = '#5d636c'; ctx.fillRect(x + 2 * s, y + 14 * s, T - 4 * s, 10 * s); ctx.fillStyle = '#f2c400'; ctx.fillRect(x + 2 * s, y + 14 * s, T - 4 * s, 3 * s); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillText('→', x + T - 8 * s, y + 32 * s); return; }
    if (k === 'B') { ctx.strokeStyle = '#8e949d'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x + T / 2, y + 2 * s); ctx.lineTo(x + T / 2, y + 18 * s); ctx.stroke(); const g = ctx.createRadialGradient(x + T / 2 - 4 * s, y + 24 * s, 1, x + T / 2, y + 27 * s, 11 * s); g.addColorStop(0, '#a9adb5'); g.addColorStop(1, '#1c1f24'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + T / 2, y + 27 * s, 11 * s, 0, Math.PI * 2); ctx.fill(); return; }
    if (k === 'W') { ctx.save(); ctx.translate(x + T / 2, y + T / 2); ctx.fillStyle = '#c9ced6'; ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.lineTo(Math.cos(a) * 16 * s, Math.sin(a) * 16 * s); ctx.lineTo(Math.cos(a + 0.26) * 11 * s, Math.sin(a + 0.26) * 11 * s); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#3b4047'; ctx.beginPath(); ctx.arc(0, 0, 4 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
    if (k === '>' || k === '<') { ctx.save(); ctx.translate(x + T / 2, y + T / 2); if (k === '<') ctx.scale(-1, 1); ctx.fillStyle = '#5a3b22'; ctx.fillRect(-12 * s, 4 * s, 20 * s, 8 * s); ctx.fillStyle = '#2b2e33'; ctx.fillRect(-10 * s, -6 * s, 26 * s, 12 * s); ctx.fillStyle = '#121418'; ctx.fillRect(14 * s, -5 * s, 4 * s, 10 * s); ctx.restore(); return; }
    // zones: dashed box with a symbol
    ctx.strokeStyle = ZONE_COL[k] || '#fff'; ctx.setLineDash([3 * s, 3 * s]); ctx.lineWidth = 1.5 * s; ctx.strokeRect(x + 3 * s, y + 3 * s, T - 6 * s, T - 6 * s); ctx.setLineDash([]);
    ctx.font = `800 ${(k === 'a' ? 11 : 16) * s}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ZONE_COL[k] || '#fff'; ctx.fillText(ZONE_SYM[k] || k, x + T / 2, y + T / 2 + 1);
  }

  function draw(ed) {
    api = ed; const { ctx, W, H, FONT } = ed;
    ctx.fillStyle = '#1b1e25'; ctx.fillRect(0, 0, W, H);
    // grid
    ctx.save(); ctx.translate(GX, GY);
    ctx.fillStyle = '#2a3447'; ctx.fillRect(0, 0, CELL * C.COLS, CELL * C.ROWS);
    for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < C.COLS; x++) { const c = rows[y][x]; if (c !== '.') glyph(ctx, c, x * CELL, y * CELL, GS); }
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= C.COLS; x++) { ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, CELL * C.ROWS); }
    for (let y = 0; y <= C.ROWS; y++) { ctx.moveTo(0, y * CELL); ctx.lineTo(CELL * C.COLS, y * CELL); }
    ctx.stroke(); ctx.restore();
    // top bar
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `800 22px ${FONT}`; ctx.fillStyle = '#f4f1ea';
    ctx.fillText(title, GX + 112, 30);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.5)'; ctx.fillText(isVerified() ? '✓ verified · ready to share' : 'beat it in TEST to unlock SHARE', GX + 112, 52);
    ed.button(GX, 14, 100, 40, '← BACK', () => { save(); ed.exit(); }, false);
    ed.button(GX + 330, 14, 90, 40, 'TITLE', () => prompt('title'), false);
    ed.button(GX + 428, 14, 120, 40, 'TEMPLATE', () => { const t = templates(); tplIdx = (tplIdx + 1) % t.length; snapshot(); rows = t[tplIdx].rows.slice(); verifiedHash = ''; save(); ed.toast(`Template: ${t[tplIdx].name}. Edit it, beat it, share it.`); }, false);
    ed.button(GX + 556, 14, 90, 40, 'UNDO', () => { if (undo.length) { rows = undo.pop(); verifiedHash = ''; save(); } }, false);
    ed.button(GX + 654, 14, 90, 40, 'CLEAR', () => { snapshot(); rows = C.blank(); verifiedHash = ''; save(); }, false);
    ed.button(GX + 752, 14, 110, 40, 'TEST ▶', test, true);
    ed.button(GX + 870, 14, 128, 40, isVerified() ? 'SHARE' : 'SHARE 🔒', share, isVerified());
    // palette
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(PX, GY, PW, CELL * C.ROWS);
    const cw = 56, ch = 52, cols = 4;
    const items = [{ k: '.', name: 'Eraser' }, ...C.PROPS];
    items.forEach((pr, n) => {
      const x = PX + 6 + (n % cols) * cw, y = GY + 6 + Math.floor(n / cols) * ch, on = sel === pr.k;
      ctx.fillStyle = on ? 'rgba(242,196,0,0.25)' : 'rgba(255,255,255,0.04)'; ed.rr(ctx, x, y, cw - 4, ch - 4, 6); ctx.fill();
      if (on) { ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke(); }
      if (pr.k === '.') { ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#f4f1ea'; ctx.fillText('✕', x + (cw - 4) / 2, y + (ch - 4) / 2); }
      else glyph(ctx, pr.k, x + (cw - 4) / 2 - 16, y + (ch - 4) / 2 - 16, 0.8);
      ed.hits.push({ x, y, w: cw - 4, h: ch - 4, fn: () => { sel = pr.k; ed.sfx.tick(); } });
    });
    // hint strip
    const cur = sel === '.' ? { name: 'Eraser', hint: 'Tap or drag to remove props.' } : C.BY_KEY[sel];
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(GX, GY + CELL * C.ROWS + 8, CELL * C.COLS, 44);
    ctx.textAlign = 'left'; ctx.font = `800 16px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(cur.name, GX + 12, GY + CELL * C.ROWS + 30);
    ctx.font = `600 15px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.75)'; ctx.fillText(cur.hint + '   ·   tap/drag on the grid to place', GX + 30 + ctx.measureText(cur.name).width + 10, GY + CELL * C.ROWS + 30);
  }

  function pointer(type, wx, wy) {
    if (type === 'up') { painting = false; lastCell = -1; return; }
    const gx = Math.floor((wx - GX) / CELL), gy = Math.floor((wy - GY) / CELL);
    if (gx < 0 || gx >= C.COLS || gy < 0 || gy >= C.ROWS) { if (type === 'down') painting = false; return; }
    if (type === 'down') { painting = true; snapshot(); }
    if (!painting) return;
    const key = gy * C.COLS + gx;
    if (key === lastCell) return;
    lastCell = key;
    const single = 'PORrM'.includes(sel);
    if (single && type === 'move') return;
    if (sel === 'P') for (let y = 0; y < C.ROWS; y++) rows[y] = rows[y].replace(/P/g, '.');
    setCell(gx, gy, sel);
    if (api) api.sfx.tick();
  }
  function key(code) { if (code === 'Escape') { save(); api.exit(); } }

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

  // DOM overlay for text entry (title, share code) — canvas text input is not worth the pain on mobile.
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
    else { h.textContent = 'Level title'; input.value = value; input.maxLength = 24; }
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;margin-top:12px;justify-content:flex-end';
    const mk = (label, fn, primary) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = `padding:10px 16px;border-radius:10px;border:0;font-weight:800;cursor:pointer;background:${primary ? '#f2c400' : '#2b2e34'};color:${primary ? '#1a1a1a' : '#fff'}`; b.onclick = fn; row.appendChild(b); };
    if (kind === 'share') { mk('Copy', () => { input.select(); try { navigator.clipboard.writeText(value); } catch (e) { document.execCommand('copy'); } api.toast('Copied.'); }, true); mk('Close', hideOverlay, false); }
    else if (kind === 'code') { mk('Play', () => { const c = C.decode(input.value); if (!c) { h.textContent = 'That code is not valid. Ask for it again.'; return; } hideOverlay(); const level = C.compile(c); api.playCode(level); }, true); mk('Cancel', hideOverlay, false); }
    else { mk('Save', () => { title = input.value.trim() || 'My trap'; save(); hideOverlay(); }, true); mk('Cancel', hideOverlay, false); }
    box.append(h, input, row); o.appendChild(box); document.body.appendChild(o); overlay = o; setTimeout(() => input.focus(), 50);
  }
  function hideOverlay() { if (overlay) { overlay.remove(); overlay = null; } }
  function prompt(kind) { showOverlay(kind, title); }

  root.__editor = { draw, pointer, key, verified, open: ed => { api = ed; sel = '#'; }, askCode: ed => { api = ed; showOverlay('code'); } };
})(typeof window !== 'undefined' ? window : globalThis);
