// Level creator: paint props on the 32x18 grid, TEST it in the real engine, and SHARE only after beating it yourself.
(function (root) {
  'use strict';
  const C = root.CUSTOM;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ti_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ti_' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  // layout (world units 1280x720): bar on top, grid left with the info strip and troll combos under it, palette column right (preview on top, 6-column icon grid below)
  const GX = 24, GY = 68, GS = 0.7, CELL = 40 * GS, PX = 944, PW = 312, PREV_H = 150, GW = CELL * C.COLS, GH = CELL * C.ROWS, GB = GY + GH + 8, CY = GB + 66, PALY = GY + PREV_H + 8;
  const HOLD = 0.35, TEST_BTN = { x: GX + 752, y: 12, w: 110, h: 44 }; // HOLD: long-press (or hover) time before a prop explainer shows
  let rows = store.get('draft', null) || C.blank(), title = store.get('draftTitle', 'My trap') || 'My trap';
  let verifiedHash = store.get('verified', ''), sel = '#', painting = false, lastCell = -1, api = null, overlay = null, hoverCell = -1;
  let vx = 0, vxS = 0, carry = null, pend = null, lastWX = 0, lastWY = 0, touchy = false, liveAt = 0; // vx: first column in view (long levels scroll); carry: a prop being dragged
  let combo = null, armed = false, ghost = -1, flashT = -9, press = null, pressT = 0, hoverIt = null, hoverT = 0, cardIt = null, cardT = 0, tour = -1, tourT = 0, review = null, mx = -1, my = -1, mMoved = false;
  const flashR = [0, 0, 0, 0], undo = [], snapshot = () => { undo.push(rows.slice()); if (undo.length > 30) undo.shift(); };
  let tplIdx = -1;
  const templates = () => (root.DAILY ? root.DAILY.TEMPLATES.map(t => ({ name: t.title, rows: t.rows })) : []).concat([{ name: 'Empty', rows: C.blank() }]);
  const ZONE_COL = { L: '#e0312f', A: '#7bc043', K: '#8a8f98', G: '#5b8def', I: '#c84bd6', Z: '#f2c400', D: '#9aa0aa', Q: '#2bb3c0', U: '#ff7a3d', s: '#ff5fa0', a: '#f2c400', n: '#f4f1ea', h: '#f2c400', R: '#f2c400', '!': '#c0392b' };
  const ZONE_SYM = { L: '⇢', A: '≈', K: '▼', G: '⇅', I: '⇄', Z: '»', D: '●', Q: '…', U: '↻', s: '▾', a: 'AD', n: '💬', h: 'A', R: '◌', '!': '▲' };
  const GROUPS = [['Ground', '#HCFT]['], ['Hazards', 'S^v!BW><fic'], ['Doors', 'POorRN'], ['Mind games', 'LAKGIZDQUsanhM']];
  // The long-press / hover explainer: one line per prop in the narrator's voice. Funny is fine, wrong is not.
  const TIP = {
    '.': 'deletes stuff. the only tool in here that never lies.',
    '#': 'solid ground. the one thing in this game you can trust.',
    H: 'grippy wall. jump into it, jump off it, climb anything.',
    C: 'cracks 0.3s after you step on it. comes back later like nothing happened.',
    F: 'looks solid. drops after one step. never comes back.',
    T: "fake floor: looks solid. isn't. opens the second you land.",
    ']': 'conveyor. drags you right whether you like it or not.',
    '[': 'conveyor. drags you left. into whatever you put there.',
    S: 'boing. hold jump = huge launch. tap = small hop.',
    '^': 'floor spikes. touch = dead. a classic for a reason.',
    v: 'spikes on the ceiling. for the people who jump too much.',
    '!': "invisible until you're close. then extremely visible. briefly.",
    B: 'wrecking ball on a 4-tile rope. swings forever. time it.',
    W: 'saw blade. rolls 4 tiles right and back. never gets tired.',
    '>': 'cannon. fires right every 1.5s. count, then run.',
    '<': 'cannon. fires left every 1.5s. same energy, other way.',
    f: 'says CHECKPOINT. then walks off. there are no checkpoints.',
    i: 'icicle. drops when you get close. keep running and it misses.',
    c: 'camera. sweeps a red laser under it. go when it looks away.',
    P: 'where they spawn. exactly one. main character energy.',
    O: 'the real exit. you need one, or nobody ever wins.',
    o: "looks exactly like the exit. it's not. touching it kills.",
    r: 'plays the win sound, then "lol no". the real door spawns at the marker.',
    R: 'invisible. where the real door shows up after the troll portal.',
    N: 'a bystander. harmless. gives terrible advice.',
    L: 'step here: a laser wall starts chasing you from the left. run.',
    A: 'step here: acid starts rising. the only way is up.',
    K: 'step here: a crusher drops right where you stand. look up.',
    G: 'step here: gravity flips. the ceiling is your floor now.',
    I: 'step here: left is right. step on another one to undo it.',
    Z: 'step here: 1.8x speed. brakes not included.',
    D: 'step here: the lights go out. low power mode.',
    Q: "step here: the screen freezes for 0.5s. the game doesn't.",
    U: 'step here: the whole screen flips upside down.',
    s: "step here: you shrink. the spikes don't.",
    a: "step here: an ad drops in your way. it's solid. like real ads.",
    n: "step here: the narrator's speech bubble falls on you. rude.",
    h: 'step here: your aura counter falls on your head. heavy.',
    M: '3-wide platform. slides 5 tiles right and back. ride it.',
  };
  // Troll combos: one tap drops a whole trick. '_' leaves a cell alone; (ax, ay) is the cell under the finger, on the row the player walks.
  const COMBOS = [
    { name: 'FAKE EXIT', sub: 'real one behind', hint: "moves START here. the door ahead is fake. the real one's behind you.", rows: ['O_P__o', '######'], ax: 2, ay: 0 },
    { name: 'POP SPIKE', sub: 'pops on landing', hint: 'a bump that begs to be jumped. hidden spikes pop where you land.', rows: ['_#!!_', '#####'], ax: 1, ay: 0 },
    { name: 'BAIT BRIDGE', sub: 'over spikes', hint: 'crumble bridge over a spike pit. stop to think and you drop.', rows: ['______', '_CCCC_', '#^^^^#', '######'], ax: 2, ay: 0 },
    { name: 'SPRING TRAP', sub: 'boing. ouch.', hint: 'spring under ceiling spikes. hold jump: launched into them. tap: fine.', rows: ['###', 'vvv', '___', '___', '___', '___', '_S_', '###'], ax: 1, ay: 6 },
    { name: 'LYING FLOOR', sub: "it's a pit", hint: 'the floor is a lie: trapdoors over a spike pit. jump all of it.', rows: ['____', 'TTTT', '....', '^^^^', '####'], ax: 1, ay: 0 },
  ];
  for (const cb of COMBOS) { cb.w = cb.rows[0].length; cb.h = cb.rows.length; cb.keys = cb.rows.join(''); cb.py = cb.rows.findIndex(r => r.includes('P')); cb.px = cb.py < 0 ? -1 : cb.rows[cb.py].indexOf('P'); }
  const TRAP = /[^.#HPORNMS[\]_]/; // can hurt or lie: everything except floor, walls, start, exits, the marker, NPCs, movers, springs and belts
  // First-open guided build. Each step advances when the player actually does it; TEST ends it.
  const TOUR = [
    { keys: 'P', head: 'STEP 1/4 · PLACE START', line: "tap the little guy, then the glowing tile. that's where your victim spawns.", done: k => k.includes('P') },
    { keys: 'O', head: 'STEP 2/4 · PLACE THE DOOR', line: 'grab EXIT, drop it on the glow. the one honest thing in this level. for now.', done: k => k.includes('O') },
    { keys: '^T', head: 'STEP 3/4 · ADD ONE TRAP', line: "spikes or a fake floor. just one. we're building trust here.", done: k => TRAP.test(k) },
    { keys: '', head: 'STEP 4/4 · TEST IT', line: 'you have to beat your own level before you can share it. no cap, no cheats.', done: () => false },
  ];

  const save = () => { store.set('draft', rows); store.set('draftTitle', title); store.set('verified', verifiedHash); };
  const isVerified = () => verifiedHash && verifiedHash === C.hashRows(rows);
  const cell = (x, y) => rows[y][x], cols = () => rows[0].length, maxV = () => cols() - C.COLS;
  const setCell = (x, y, c) => { if (x <= 0 || x >= cols() - 1 || y < 0 || y >= C.ROWS) return; const r = rows[y].split(''); if (r[x] === c) return; r[x] = c; rows[y] = r.join(''); verifiedHash = ''; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), easeOut = x => 1 - (1 - x) * (1 - x) * (1 - x);
  const inside = (r, x, y, m) => x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m;
  const inGrid = (x, y) => x > 0 && x < cols() - 1 && y >= 0 && y < C.ROWS - 1; // stamps never touch the side walls or the bottom row

  // Palette icons and combo chips are laid out once; the same hit objects are pushed every frame.
  const PAL = [], LABELS = [], CHIPS = [], ERASER = { name: 'Eraser', hint: 'Tap a prop to remove it. Tapping a placed prop with the same tool also removes it.' };
  const item = (it, name, line) => { it.title = name.toUpperCase(); it.line = line; it.fn = () => pick(it); return it; };
  {
    let py = PALY;
    GROUPS.forEach(([label, keys], g) => {
      const ks = g ? keys : '.' + keys;
      LABELS.push([label.toUpperCase(), py + 7]); py += 16;
      [...ks].forEach((k, n) => PAL.push(item({ x: PX + 6 + (n % 6) * 51, y: py + Math.floor(n / 6) * 51, w: 48, h: 48, k }, k === '.' ? ERASER.name : C.BY_KEY[k].name, TIP[k])));
      py += Math.ceil(ks.length / 6) * 51 + 4;
    });
    COMBOS.forEach((cb, n) => CHIPS.push(cb.chip = item({ x: GX + 104 + n * 158, y: CY, w: 152, h: 52, cb }, cb.name, cb.hint)));
  }
  const ITEMS = PAL.concat(CHIPS), PAL_P = PAL.find(it => it.k === 'P'), BLOCK = { x: 0, y: 0, w: 1280, h: 720, fn() {} }, DASH = [5, 4];
  function pick(it) { if (it.cb) { combo = it.cb; armed = true; ghost = -1; } else { sel = it.k; combo = null; } press = it; pressT = api.clock; api.sfx.tick(); }
  // game.js forwards mouse moves only while a button is down; explainers and the stamp ghost also follow a free cursor.
  if (root.addEventListener) {
    root.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; mMoved = true; });
    root.addEventListener('mouseout', e => { if (!e.relatedTarget) { mx = -1; mMoved = true; } });
    root.addEventListener('touchstart', () => { touchy = true; }, { passive: true }); root.addEventListener('mousedown', () => { touchy = false; });
    root.addEventListener('wheel', e => { if (mode !== 'tile' || Date.now() - liveAt > 300) return; vx = clamp(vx + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / CELL, 0, maxV()); }, { passive: true }); // a long level scrolls with the wheel or trackpad
  }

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
    for (let y = 0; y < C.ROWS; y++) for (let x = 1; x < cols() - 1; x++) {
      const c = cell(x, y), cx = x * CELL, cy = y * CELL;
      if (c === 'M') { ctx.strokeStyle = 'rgba(242,196,0,0.6)'; ctx.strokeRect(cx, cy + 14 * GS, CELL * 3, 10 * GS); ctx.strokeRect(cx + CELL * 5, cy + 14 * GS, CELL * 3, 10 * GS); ctx.beginPath(); ctx.moveTo(cx + CELL * 3, cy + CELL / 2); ctx.lineTo(cx + CELL * 5, cy + CELL / 2); ctx.stroke(); }
      else if (c === 'W') { ctx.strokeStyle = 'rgba(201,206,214,0.6)'; ctx.beginPath(); ctx.moveTo(cx + CELL / 2, cy + CELL / 2); ctx.lineTo(cx + CELL * 4.5, cy + CELL / 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + CELL * 4.5, cy + CELL / 2, 16 * GS, 0, Math.PI * 2); ctx.stroke(); }
      else if (c === 'B') { ctx.strokeStyle = 'rgba(201,206,214,0.5)'; ctx.beginPath(); ctx.arc(cx + CELL / 2, cy + CELL / 2, 160 * GS, 0.45, Math.PI - 0.45); ctx.stroke(); }
      else if (c === '>' || c === '<') { ctx.strokeStyle = 'rgba(255,107,157,0.6)'; ctx.beginPath(); ctx.moveTo(cx + CELL / 2, cy + CELL / 2); ctx.lineTo(c === '>' ? CELL * (cols() - 1) : CELL, cy + CELL / 2); ctx.stroke(); }
    }
    ctx.restore();
  }

  // Offscreen layers at device resolution: the grid repaints only when the rows change, the palette and chips once per screen size.
  const layers = {}, seen = [], wraps = {};
  let gridVer = 0, statVer = -1, statOk = false, statText = '';
  function layer(id, ctx, w, h, ver, paint) {
    const L = layers[id] || (layers[id] = { c: document.createElement('canvas') }), cv = ctx.canvas;
    if (L.ver !== ver || L.cw !== cv.width || L.ch !== cv.height) {
      const m = ctx.getTransform(), k = Math.hypot(m.a, m.b), g = L.c.getContext('2d');
      L.c.width = Math.ceil(w * k); L.c.height = Math.ceil(h * k); g.setTransform(k, 0, 0, k, 0, 0); paint(g);
      L.ver = ver; L.cw = cv.width; L.ch = cv.height;
    }
    return L.c;
  }
  function gridVersion() { for (let y = 0; y < C.ROWS; y++) if (seen[y] !== rows[y]) { seen[y] = rows[y]; gridVer++; } return gridVer; }
  // text → lines, per width: hints and reviews are measured once, not every frame
  function wrap(ctx, text, w) {
    const m = wraps[w] || (wraps[w] = new Map()); let L = m.get(text);
    if (!L) { L = []; let line = ''; for (const word of text.split(' ')) { const s = line ? line + ' ' + word : word; if (line && ctx.measureText(s).width > w) { L.push(line); line = word; } else line = s; } L.push(line); m.set(text, L); }
    return L;
  }
  // START is the player's skin, drawn by game.js on the main canvas, so it stays live; everything else is baked.
  function paintGrid(g) {
    const FW = cols() * CELL, sky = g.createLinearGradient(0, 0, 0, GH); sky.addColorStop(0, '#1e2736'); sky.addColorStop(1, '#4a3f4a'); g.fillStyle = sky; g.fillRect(0, 0, FW, GH);
    for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < cols(); x++) { const c = rows[y][x]; if (c !== '.' && c !== 'P') glyph(g, c, x * CELL, y * CELL, GS); }
    guides(g);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x <= cols(); x++) { g.moveTo(x * CELL, 0); g.lineTo(x * CELL, GH); }
    for (let y = 0; y <= C.ROWS; y++) { g.moveTo(0, y * CELL); g.lineTo(FW, y * CELL); }
    g.stroke();
    g.fillStyle = 'rgba(242,196,0,0.5)'; for (let x = 31; x < cols() - 1; x += 30) g.fillRect(x * CELL - 1, 0, 2, GH); // where each screen starts
  }
  function paintPalette(g) { for (const it of PAL) { api.rr(g, it.x - PX, it.y - PALY, it.w, it.h, 8); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fill(); if (it.k !== '.' && it.k !== 'P') glyph(g, it.k, it.x - PX + 6, it.y - PALY + 6, 0.9); } }
  function paintChips(g) { for (const it of CHIPS) { api.rr(g, it.x - GX, 0, it.w, it.h, 8); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fill(); drawCombo(g, it.cb, it.x - GX + 4, 4, 44, 44, 0, false); } }
  // One prop, animated, on a strip of ground when it needs one: the preview panel and the explainer card.
  function propPreview(ctx, k, x, y, w, h, s, t) {
    if (k === '.') { ctx.font = `800 ${25 * s}px ${api.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4f1ea'; ctx.fillText('✕', x + w / 2, y + h / 2); return; }
    if ('#HCFTS^!PMB'.includes(k)) { ctx.fillStyle = '#7f8591'; ctx.fillRect(x, y + h - 14, w, 14); }
    glyph(ctx, k, x + w / 2 - 20 * s, y + h / 2 - 20 * s - (k === 'B' ? 12.5 * s : 0), s, t);
  }
  // A combo fitted into a box. live = false skips START (baked layers can't draw the player).
  function drawCombo(ctx, cb, x, y, w, h, t, live) {
    const s = Math.min(w / (cb.w * 40), h / (cb.h * 40)), T = 40 * s, x0 = x + (w - cb.w * T) / 2, y0 = y + (h - cb.h * T) / 2;
    for (let j = 0; j < cb.h; j++) for (let i = 0; i < cb.w; i++) { const c = cb.rows[j][i]; if (c !== '_' && c !== '.' && (live || c !== 'P')) glyph(ctx, c, x0 + i * T, y0 + j * T, s, t); }
  }
  // The stamp as it will land: clipped cells are left out, '.' shows as a hole.
  function drawGhost(ctx, cb, at) {
    const ox = at % cols() - cb.ax, oy = ((at / cols()) | 0) - cb.ay;
    ctx.save(); ctx.globalAlpha = 0.72;
    for (let j = 0; j < cb.h; j++) for (let i = 0; i < cb.w; i++) {
      const c = cb.rows[j][i], x = ox + i, y = oy + j;
      if (c === '_' || !inGrid(x, y) || (rows[y][x] === 'P' && cb.px < 0)) continue;
      ctx.fillStyle = c === '.' ? 'rgba(0,0,0,0.7)' : '#2a3447'; ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      if (c !== '.') glyph(ctx, c, x * CELL, y * CELL, GS);
    }
    ctx.globalAlpha = 1; ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.setLineDash(DASH); ctx.strokeRect(ox * CELL, oy * CELL, cb.w * CELL, cb.h * CELL); ctx.restore();
  }
  // "tap here": a breathing outline plus a ring that grows and fades, once a second
  function ping(ctx, x, y, w, h, t, r) {
    const p = (t * 1.1) % 1, g = 3 + p * 10;
    ctx.save(); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 3; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 8);
    api.rr(ctx, x - 3, y - 3, w + 6, h + 6, r); ctx.stroke();
    ctx.lineWidth = 2; ctx.globalAlpha = 1 - p; api.rr(ctx, x - g, y - g, w + 2 * g, h + 2 * g, r + g); ctx.stroke(); ctx.restore();
  }
  // The tour's glowing target: a free cell standing on something solid. Left for START, right for the door, middle for the trap.
  function spot(step) {
    const d = step === 1 ? -1 : 1;
    for (let x = step === 0 ? 2 : step === 1 ? C.COLS - 3 : C.COLS >> 1; x > 0 && x < C.COLS - 1; x += d)
      for (let y = 1; y < C.ROWS - 1; y++) if (rows[y][x] === '.' && '#HCFT]['.includes(rows[y + 1][x])) return y * cols() + x; // the tour lives on the first screen
    return -1;
  }

  function draw(ed) {
    api = ed; if (mode === 'run' && root.GAUNTLET) return drawRun(ed);
    const { ctx, W, H, FONT } = ed, t = ed.clock, h0 = ed.hits.length, DISP = ed.DISPLAY || FONT, gv = gridVersion(), ok = isVerified();
    if (mMoved) hover(W, H, t);
    ctx.fillStyle = '#1b1e25'; ctx.fillRect(0, 0, W, H);
    // grid: the baked layer, then the live bits (START, tour target, stamp ghost or hover cell, stamp flash)
    // long levels: the view eases to vx; a drag held near either edge of the grid scrolls it
    liveAt = Date.now();
    if ((carry || painting || armed) && lastWY >= GY && lastWY < GY + GH) { if (lastWX < GX + CELL * 1.5) vx -= 0.3; else if (lastWX > GX + GW - CELL * 1.5) vx += 0.3; }
    vx = clamp(vx, 0, maxV()); vxS += (vx - vxS) * 0.25; if (Math.abs(vx - vxS) < 0.01 || carry || painting || armed) vxS = vx;
    ctx.save(); ctx.beginPath(); ctx.rect(GX, GY, GW, GH); ctx.clip(); ctx.translate(GX - vxS * CELL, GY);
    ctx.drawImage(layer('grid', ctx, cols() * CELL, GH, gv, paintGrid), 0, 0, cols() * CELL, GH);
    for (let y = 0; y < C.ROWS; y++) { const x = rows[y].indexOf('P'); if (x >= 0) glyph(ctx, 'P', x * CELL, y * CELL, GS); }
    const tc = tour >= 0 && tour < 3 ? spot(tour) : -1;
    if (tc >= 0) { const x = tc % cols() * CELL, y = ((tc / cols()) | 0) * CELL; ctx.globalAlpha = 0.22 + 0.14 * Math.sin(t * 6); ctx.fillStyle = '#f2c400'; ctx.fillRect(x, y, CELL, CELL); ctx.globalAlpha = 1; ping(ctx, x, y, CELL, CELL, t, 4); }
    if (carry && hoverCell >= 0) { const x = hoverCell % cols() * CELL, y = ((hoverCell / cols()) | 0) * CELL; ctx.fillStyle = 'rgba(242,196,0,0.28)'; ctx.fillRect(x, y, CELL, CELL); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.setLineDash(DASH); ctx.strokeRect(x, y, CELL, CELL); ctx.setLineDash([]); }
    else if (combo && ghost >= 0) drawGhost(ctx, combo, ghost);
    else if (hoverCell >= 0) { const hx = hoverCell % cols(), hy = Math.floor(hoverCell / cols()); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.strokeRect(hx * CELL, hy * CELL, CELL, CELL); }
    if (t - flashT < 0.3) { ctx.globalAlpha = (0.3 - (t - flashT)) * 1.5; ctx.fillStyle = '#fff'; ctx.fillRect(flashR[0] * CELL, flashR[1] * CELL, flashR[2] * CELL, flashR[3] * CELL); ctx.globalAlpha = 1; }
    ctx.restore();
    // the length: arrows at the edges, + adds a screen at the end, − takes the last one off
    const V = maxV(), mid = GY + GH / 2 - 32, screens = 1 + V / 30;
    if (vx > 0.5) ed.button(GX - 20, mid, 46, 64, '◀', () => { vx = Math.max(0, Math.round(vx) - 16); }, false);
    if (vx < V - 0.5) ed.button(GX + GW - 26, mid, 46, 64, '▶', () => { vx = Math.min(V, Math.round(vx) + 16); }, false);
    else { if (cols() + 30 <= C.MAXW) ed.button(GX + GW - 26, mid - (V > 0 ? 36 : 0), 46, 64, '+', addScreen, true); if (V > 0) ed.button(GX + GW - 26, mid + 36, 46, 64, '−', dropScreen, false); }
    if (V > 0) { const n = Math.min(screens, 1 + Math.round(vxS / 30)), txt = `SCREEN ${n} OF ${screens}`; ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ed.rr(ctx, GX + GW / 2 - 64, GY + 6, 128, 22, 11); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill(); ctx.fillStyle = '#f2c400'; ctx.fillText(txt, GX + GW / 2, GY + 17); }
    if (carry) { // the prop in your hand, just above the finger on touch so you can see where it lands
      const ly = touchy ? lastWY - LIFT : lastWY; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; glyph(ctx, carry.k, lastWX - 22, ly - 22, 1.1, t); ctx.restore();
      if (hoverCell < 0) { ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = carry.from ? '#ff8a5b' : '#f4f1ea'; ctx.fillText(carry.from ? 'let go here to throw it away' : 'drop it on the grid', lastWX, ly + 34); }
    }
    // top bar
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#f4f1ea';
    ctx.fillText(title, GX + 112, 30);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = ok ? '#7bc043' : 'rgba(244,241,234,0.5)'; ctx.fillText(ok ? '✓ verified · ready to share' : 'beat it in TEST to unlock SHARE', GX + 112, 52);
    ed.button(GX, 12, 100, 44, '← TRAPS', () => { save(); mode = 'run'; }, false); // the other tab of the same Create screen
    ed.button(GX + 330, 12, 90, 44, 'TITLE', () => prompt('title'), false);
    ed.button(GX + 428, 12, 120, 44, 'TEMPLATE', () => { const tp = templates(); tplIdx = (tplIdx + 1) % tp.length; snapshot(); rows = tp[tplIdx].rows.slice(); verifiedHash = ''; save(); ed.toast(`Template: ${tp[tplIdx].name}. Edit it, beat it, share it.`); }, false);
    ed.button(GX + 556, 12, 90, 44, 'UNDO', () => { if (undo.length) { rows = undo.pop(); verifiedHash = ''; save(); } }, false);
    ed.button(GX + 654, 12, 90, 44, 'CLEAR', () => { snapshot(); rows = C.blank(); verifiedHash = ''; save(); }, false);
    ed.button(GX + 752 + 118 + 136, 12, 118, 44, 'SURPRISE', () => {
      const floor = []; for (let y = 1; y < C.ROWS - 1; y++) for (let x = 2; x < cols() - 2; x++) if (rows[y][x] === '.' && '#CF]['.includes(rows[y + 1][x])) floor.push([x, y]);
      if (floor.length < 3) { ed.toast('Draw some floor first.'); return; }
      snapshot(); const pool = 'LAKGIZDQUsanhf!iN';
      for (let i = 0; i < 3; i++) { const [x, y] = floor.splice(Math.floor(Math.random() * floor.length), 1)[0], k = pool[Math.floor(Math.random() * pool.length)]; rows[y] = rows[y].slice(0, x) + k + rows[y].slice(x + 1); }
      verifiedHash = ''; save(); ed.toast('Three surprises planted. Find them in TEST.'); ed.sfx.pop();
    }, false);
    ed.button(TEST_BTN.x, TEST_BTN.y, TEST_BTN.w, TEST_BTN.h, 'TEST ▶', test, true);
    ed.button(GX + 870, 12, 128, 44, ok ? 'SHARE' : 'SHARE 🔒', share, ok);
    ed.button(1196, 12, 60, 44, '?', () => tourGo(0), tour >= 0);
    // preview panel: the selected prop (or combo), animated, with its name and what it does
    const cur = combo || (sel === '.' ? ERASER : C.BY_KEY[sel]);
    ed.rr(ctx, PX, GY, PW, PREV_H, 12); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    ed.rr(ctx, PX + 12, GY + 12, 110, PREV_H - 24, 10); ctx.fillStyle = '#2a3447'; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(PX + 12, GY + 12, 110, PREV_H - 24); ctx.clip();
    if (combo) drawCombo(ctx, combo, PX + 18, GY + 18, 98, PREV_H - 36, t, true); else propPreview(ctx, sel, PX + 12, GY + 12, 110, PREV_H - 24, 1.6, t);
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `400 26px ${DISP}`; ctx.fillStyle = '#f2c400'; ctx.fillText(cur.name.toUpperCase(), PX + 134, GY + 30);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.8)';
    const hl = wrap(ctx, cur.hint, PW - 150); for (let i = 0; i < hl.length; i++) ctx.fillText(hl[i], PX + 134, GY + 56 + i * 17);
    ctx.fillStyle = 'rgba(244,241,234,0.45)'; ctx.font = `600 12px ${FONT}`; ctx.fillText(combo ? 'drag it onto the grid' : C.BY_KEY[sel] && C.BY_KEY[sel].kind === 'zone' ? 'invisible to players' : 'tap or drag on the grid', PX + 134, GY + PREV_H - 18);
    // palette: grouped icons, 6 per row (baked); the selection, START and the eraser are drawn live
    ctx.font = `800 11px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.45)';
    for (let i = 0; i < LABELS.length; i++) ctx.fillText(LABELS[i][0], PX + 8, LABELS[i][1]);
    let on = null; if (!combo) for (let i = 0; i < PAL.length; i++) if (PAL[i].k === sel) on = PAL[i];
    if (on) { ed.rr(ctx, on.x, on.y, on.w, on.h, 8); ctx.fillStyle = 'rgba(242,196,0,0.22)'; ctx.fill(); }
    ctx.drawImage(layer('pal', ctx, PW, H - PALY, 0, paintPalette), PX, PALY, PW, H - PALY);
    glyph(ctx, 'P', PAL_P.x + 6, PAL_P.y + 6, 0.9);
    ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#f4f1ea'; ctx.fillText('✕', PAL[0].x + 24, PAL[0].y + 24);
    if (on) { ed.rr(ctx, on.x, on.y, on.w, on.h, 8); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke(); }
    for (let i = 0; i < PAL.length; i++) ed.hits.push(PAL[i]);
    // troll combos: multi-cell stamps in a row under the grid
    ctx.textAlign = 'left'; ctx.font = `800 12px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText('TROLL', GX + 4, CY + 14); ctx.fillText('COMBOS', GX + 4, CY + 29);
    ctx.font = `600 11px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.45)'; ctx.fillText('1 tap, 1 lie', GX + 4, CY + 44);
    const ch = combo && combo.chip;
    if (ch) { ed.rr(ctx, ch.x, ch.y, ch.w, ch.h, 8); ctx.fillStyle = 'rgba(242,196,0,0.22)'; ctx.fill(); }
    ctx.drawImage(layer('chips', ctx, GW, 52, 0, paintChips), GX, CY, GW, 52);
    ctx.font = `800 12px ${FONT}`; ctx.fillStyle = '#f4f1ea'; for (let i = 0; i < CHIPS.length; i++) ctx.fillText(CHIPS[i].title, CHIPS[i].x + 54, CY + 19);
    ctx.font = `600 11px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.55)'; for (let i = 0; i < CHIPS.length; i++) ctx.fillText(CHIPS[i].cb.sub, CHIPS[i].x + 54, CY + 36);
    if (ch) { ed.rr(ctx, ch.x, ch.y, ch.w, ch.h, 8); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke(); }
    for (let i = 0; i < CHIPS.length; i++) ed.hits.push(CHIPS[i]);
    // info strip under the grid: the guided build while it runs, else live stats + rules
    if (tour >= 0) drawTour(ed, t);
    else {
      if (statVer !== gv) { statVer = gv; const v = C.validate(rows); statOk = v.ok; statText = v.ok ? `✓ playable layout · ${rows.join('').replace(/[.#]/g, '').length} props placed` : v.errors[0]; }
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(GX, GB, GW, 60);
      ctx.textAlign = 'left'; ctx.font = `700 14px ${FONT}`; ctx.fillStyle = statOk ? '#7bc043' : '#ff8a5b'; ctx.fillText(statText, GX + 12, GB + 20);
      ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)';
      ctx.fillText('Drag props onto the grid, or drag placed ones to move them. + on the right makes it longer. Two exits = two endings. Beat it to unlock SHARE.', GX + 12, GB + 42);
    }
    if (tour >= 0) { // point at the tool until it is picked, then at the TEST button
      const k = TOUR[tour].keys;
      if (combo || !k.includes(sel)) for (let i = 0; i < PAL.length; i++) if (k.includes(PAL[i].k)) ping(ctx, PAL[i].x, PAL[i].y, PAL[i].w, PAL[i].h, t, 8);
      if (tour === 3) ping(ctx, TEST_BTN.x, TEST_BTN.y, TEST_BTN.w, TEST_BTN.h, t, 8);
    }
    // explainer card: long-press (touch) or hover (mouse) on a palette icon or combo chip
    const want = review ? null : press && t - pressT >= HOLD ? press : hoverIt && t - hoverT >= HOLD ? hoverIt : null;
    if (want !== cardIt) { cardIt = want; cardT = t; }
    if (cardIt) drawCard(ed, cardIt, t);
    if (review) drawReview(ed, t, h0);
  }

  function drawTour(ed, t) {
    const { ctx, FONT } = ed, s = TOUR[tour], e = easeOut(Math.min(1, (t - tourT) / 0.25)), dx = (1 - e) * 14;
    ed.rr(ctx, GX, GB, GW, 60, 10); ctx.fillStyle = 'rgba(34,27,6,0.94)'; ctx.fill();
    ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4); ctx.stroke(); ctx.globalAlpha = 1;
    ed.drawNarrFace(GX + 32, GB + 32, 1.15);
    ctx.globalAlpha = e; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `400 21px ${ed.DISPLAY || FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(s.head, GX + 64 + dx, GB + 19);
    ctx.font = `600 15px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(s.line, GX + 64 + dx, GB + 42);
    ctx.globalAlpha = 1;
    ed.button(GX + GW - 92, GB + 8, 84, 44, 'SKIP', () => tourEnd('skipped. bold. the ? button has the tour if you fold.'), false);
  }

  function drawCard(ed, it, t) {
    const { ctx, FONT } = ed, w = 320, h = 122, e = easeOut(Math.min(1, (t - cardT) / 0.16));
    const x = it.cb ? clamp(it.x + it.w / 2 - w / 2, GX, GX + GW - w) : PX - w - 10, y = it.cb ? it.y - h - 10 : clamp(it.y + it.h / 2 - h / 2, GY, ed.H - h - 8);
    ctx.save(); ctx.globalAlpha = e; ctx.translate(it.cb ? 0 : (1 - e) * 10, it.cb ? (1 - e) * 10 : 0); // slides out of the thing it explains
    ed.rr(ctx, x, y, w, h, 12); ctx.fillStyle = 'rgba(16,18,24,0.97)'; ctx.fill(); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke();
    ed.rr(ctx, x + 10, y + 10, 102, 102, 10); ctx.fillStyle = '#2a3447'; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(x + 10, y + 10, 102, 102); ctx.clip();
    if (it.cb) drawCombo(ctx, it.cb, x + 16, y + 16, 90, 90, t, true); else propPreview(ctx, it.k, x + 10, y + 10, 102, 102, 1.3, t);
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `400 22px ${ed.DISPLAY || FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(it.title, x + 124, y + 24);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = '#f4f1ea'; const L = wrap(ctx, it.line, w - 136);
    for (let i = 0; i < L.length; i++) ctx.fillText(L[i], x + 124, y + 50 + i * 18);
    ctx.restore();
  }

  function drawReview(ed, t, h0) {
    const { ctx, FONT, W, H } = ed, R = review, w = 560, h = 270, x = GX + (GW - w) / 2, y = GY + (GH - h) / 2;
    if (R.t0 < 0) R.t0 = t;
    const a = t - R.t0, e = easeOut(Math.min(1, a / 0.24)), sc = 0.94 + 0.06 * e;
    ed.hits.length = h0; // modal: nothing under the card takes taps
    ctx.save(); ctx.globalAlpha = 0.6 * e; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = e;
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc); ctx.translate(-x - w / 2, -y - h / 2);
    ed.rr(ctx, x, y, w, h, 16); ctx.fillStyle = '#1b1e25'; ctx.fill(); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke();
    ed.drawNarrFace(x + 54, y + 64, 1.8);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `800 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.5)'; ctx.fillText('NARRATOR REVIEW', x + 104, y + 30);
    ctx.font = `400 34px ${ed.DISPLAY || FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(R.head, x + 104, y + 62);
    ctx.font = `700 18px ${FONT}`; ctx.fillStyle = '#f4f1ea'; const L = wrap(ctx, R.line, w - 128);
    let ly = y + 98; for (let i = 0; i < L.length; i++, ly += 22) ctx.fillText(L[i], x + 104, ly);
    if (R.tip) { ctx.font = `600 14px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText(R.tip, x + 104, ly + 2); }
    ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(R.rating, x + 28, y + 176);
    ctx.font = `26px ${FONT}`; ctx.textAlign = 'center';
    for (let i = 0; i < 5; i++) { // the fires pop in one by one
      const at = a - 0.3 - i * 0.12, lit = i < R.n && at >= 0, s = lit && at < 0.2 ? 1.6 - 0.6 * easeOut(at / 0.2) : 1;
      if (lit && i >= R.fx) { R.fx = i + 1; ed.sfx.pop(); }
      ctx.save(); ctx.globalAlpha = e * (lit ? 1 : 0.18); ctx.translate(x + 258 + i * 38, y + 176); ctx.scale(s, s); ctx.fillText('🔥', 0, 0); ctx.restore();
    }
    ed.button(x + 24, y + h - 70, 240, 50, 'KEEP COOKING', () => { review = null; }, false);
    ed.button(x + w - 264, y + h - 70, 240, 50, 'SHARE IT', () => { review = null; share(); }, true);
    ctx.restore();
    ed.hits.push(BLOCK);
  }

  // Mouse hover in world units (same letterbox maths as game.js's resize): explainer target, hover cell, stamp ghost.
  function hover(W, H, t) {
    mMoved = false;
    const s = Math.min(innerWidth / W, innerHeight / H), wx = mx < 0 ? -1 : (mx - (innerWidth - W * s) / 2) / s, wy = (my - (innerHeight - H * s) / 2) / s;
    let it = null; for (let i = 0; i < ITEMS.length; i++) if (inside(ITEMS[i], wx, wy, 0)) it = ITEMS[i];
    if (it !== hoverIt) { hoverIt = it; hoverT = t; }
    if (painting || armed || carry || pend) return;
    const gx = Math.floor((wx - GX) / CELL + vxS), gy = Math.floor((wy - GY) / CELL), on = !review && wx >= GX && wx < GX + GW && gx < cols() && gy >= 0 && gy < C.ROWS;
    hoverCell = on ? gy * cols() + gx : -1; ghost = combo && on ? hoverCell : -1;
  }

  const MOVABLE = /[^.#HCFT[\]]/, LIFT = 56; // things, doors and zones can be picked up and moved (ground is painted); LIFT: on touch the carried prop rides above the finger
  function pointer(type, wx, wy) {
    if (mode === 'run') return pointerRun(type, wx, wy); // the trap run: drag the preview, tap a trap
    if (type !== 'up') { lastWX = wx; lastWY = wy; }
    if (press && (type === 'up' || !inside(press, wx, wy, 14))) { if (type === 'move' && press.k && press.k !== '.') { snapshot(); carry = { k: press.k }; } press = null; } // dragged off its palette icon: it's in your hand
    if (type === 'up') {
      if (carry) land(); else if (pend) put(pend.x, pend.y, true);
      if (combo && armed && ghost >= 0) drop(ghost);
      if (painting || pend) save();
      armed = painting = false; pend = null; ghost = lastCell = -1; return;
    }
    const ly = carry && touchy ? wy - LIFT : wy, gx = Math.floor((wx - GX) / CELL + vxS), gy = Math.floor((ly - GY) / CELL);
    if (wx < GX || wx >= GX + GW || gx >= cols() || gy < 0 || gy >= C.ROWS) { if (type === 'down') painting = false; hoverCell = ghost = -1; return; }
    hoverCell = gy * cols() + gx;
    if (carry) return; // it lands where you let go
    // combos: the ghost follows the finger (also a drag that started on the chip) and the stamp lands on release
    if (combo) { ghost = hoverCell; if (type === 'down') armed = true; return; }
    if (pend) { if (gx !== pend.x || gy !== pend.y) { carry = { k: pend.c, from: 1 }; setCell(pend.x, pend.y, '.'); pend = null; } return; } // the finger left the prop: it's moving
    if (type === 'down' && sel !== '.' && MOVABLE.test(cell(gx, gy))) { snapshot(); pend = { x: gx, y: gy, c: cell(gx, gy) }; return; } // a placed prop: a tap is a tap, a drag picks it up
    if (type === 'down') { painting = true; snapshot(); }
    if (!painting) return;
    const key = gy * cols() + gx;
    if (key === lastCell) return;
    lastCell = key;
    if ('PORrMBW<>'.includes(sel) && type === 'move') return;
    put(gx, gy, type === 'down');
  }
  // one placement: tapping a prop with its own tool takes it out; START is unique
  function put(gx, gy, tap) {
    if (tap && sel !== '.' && cell(gx, gy) === sel) { setCell(gx, gy, '.'); if (api) api.sfx.pop(); return; }
    if (sel === 'P') for (let y = 0; y < C.ROWS; y++) rows[y] = rows[y].replace(/P/g, '.');
    setCell(gx, gy, sel);
    if (tour >= 0) tourDid(sel);
    if (api) api.sfx.tick();
  }
  // let go of a carried prop: on the grid it lands; anywhere else a picked-up prop is thrown away and a new one never happened
  function land() {
    const c = carry, x = hoverCell < 0 ? -1 : hoverCell % cols(), y = hoverCell < 0 ? -1 : (hoverCell / cols()) | 0; carry = null;
    if (x <= 0 || x >= cols() - 1) { if (c.from) { save(); api.toast('thrown away.'); api.sfx.pop(); } else undo.pop(); return; }
    if (c.k === 'P') for (let j = 0; j < C.ROWS; j++) rows[j] = rows[j].replace(/P/g, '.');
    setCell(x, y, c.k); save();
    flashR[0] = x; flashR[1] = y; flashR[2] = flashR[3] = 1; flashT = api.clock; api.sfx.pop(); if (tour >= 0) tourDid(c.k);
  }
  function addScreen() { if (cols() + 30 > C.MAXW) return; snapshot(); const b = C.blank(); rows = rows.map((r, y) => r.slice(0, -1) + b[y].slice(1)); verifiedHash = ''; save(); vx = maxV(); api.sfx.pop(); api.toast(`screen ${1 + maxV() / 30} added. the run goes on.`); }
  function dropScreen() { if (cols() <= C.COLS) return; snapshot(); rows = rows.map(r => r.slice(0, -31) + '#'); verifiedHash = ''; save(); vx = maxV(); api.toast('last screen removed. UNDO brings it back.'); }
  function drop(at) {
    const cb = combo, gx = at % cols(), gy = (at / cols()) | 0, x0 = gx - cb.ax, y0 = gy - cb.ay;
    snapshot(); stampRows(rows, cb, gx, gy); verifiedHash = ''; save(); // one undo step per stamp
    flashR[0] = Math.max(0, x0); flashR[1] = Math.max(0, y0); flashR[2] = Math.min(cols(), x0 + cb.w) - flashR[0]; flashR[3] = Math.min(C.ROWS, y0 + cb.h) - flashR[1]; flashT = api.clock;
    api.sfx.pop(); if (tour >= 0) tourDid(cb.keys);
  }
  // Clipped to the grid and never on the border. START stays unique: a combo with its own START moves it there, others never cover it.
  function stampRows(rs, cb, gx, gy) {
    const ox = gx - cb.ax, oy = gy - cb.ay;
    if (cb.px >= 0 && inGrid(ox + cb.px, oy + cb.py)) for (let y = 0; y < rs.length; y++) rs[y] = rs[y].replace(/P/g, '.');
    for (let j = 0; j < cb.h; j++) {
      const y = oy + j; if (y < 0 || y >= C.ROWS - 1) continue;
      const r = rs[y].split('');
      for (let i = 0; i < cb.w; i++) { const x = ox + i, c = cb.rows[j][i]; if (c !== '_' && inGrid(x, y) && r[x] !== 'P') r[x] = c; }
      rs[y] = r.join('');
    }
    return rs;
  }
  function tourGo(n) { tour = n; tourT = api.clock; }
  function tourDid(keys) { const was = tour; while (tour >= 0 && tour < 3 && TOUR[tour].done(keys)) tour++; if (tour !== was) { tourT = api.clock; api.sfx.pop(); } }
  function tourEnd(msg) { if (tour < 0) return; tour = -1; store.set('edTour', 1); api.toast(msg); }
  function key(code) {
    if (mode === 'run') { if (code === 'Escape') api.exit(); return; }
    if (review) { if (code === 'Escape') review = null; return; }
    if (code === 'Escape') { save(); mode = 'run'; } // back to the trap run: both are one Create screen
    if (code === 'KeyZ') { if (undo.length) { rows = undo.pop(); verifiedHash = ''; save(); } }
  }

  function test() {
    const v = C.validate(rows);
    if (!v.ok) { api.toast(v.errors[0]); api.sfx.die(); return; }
    tourEnd('tutorial done. now beat your own trap. no pressure. 😐');
    save(); const level = C.compile({ title, say: `${title}. Made by you. Trust yourself? Lol.`, rows }); level.rows = rows.slice();
    api.play(level);
  }
  // The narrator's review after a TEST clear, keyed by deaths on that run (optional: older game.js passes none) and by what's in the level.
  function rate(rs, deaths) {
    const flat = rs.join(''), d = deaths >= 0 ? deaths | 0 : -1, kinds = new Set(); let traps = 0;
    for (const c of flat) if (TRAP.test(c)) { traps++; kinds.add(c); }
    const k = kinds.size, n = !traps ? 1 : Math.min(5, 1 + (k >= 2) + (k >= 4) + (d < 0 ? +(traps >= 6) : (d >= 1) + (d >= 5)));
    const line = !traps ? 'this is a hallway. a nice one. add literally one trap.'
      : d === 0 ? 'beat it first try. your friends will too. add a lie.'
      : d >= 15 ? `${d} deaths on your OWN level. you good? (compliment.)`
      : d >= 5 ? "evil. i'm proud."
      : d > 0 ? `${d} death${d > 1 ? 's' : ''}. solid. one more lie and it's art.`
      : k >= 3 ? 'a buffet of lies. i respect the hustle.' : 'it works. barely legal. ship it.';
    const tip = !traps ? '' : !/[CFT!]/.test(flat) ? 'tip: a fake floor hits different.' : !/[or]/.test(flat) ? "tip: add a fake exit. trust me." : '';
    return { n, line, tip, head: ['mid.', "it's giving effort.", 'lowkey evil.', 'diabolical.', 'this level ate. no crumbs.'][n - 1], rating: `TRUST ISSUES: ${n}/5`, t0: -1, fx: 0 };
  }
  function verified(level, deaths) { if (level && level.run) { runVerified = level.code; store.set('runVerified', runVerified); api.toast('Beaten. SHARE unlocked.'); return; } if (level && level.rows) { verifiedHash = C.hashRows(level.rows); save(); api.toast('Verified. SHARE unlocked.'); review = rate(level.rows, deaths); } }
  function share() {
    if (!isVerified()) { api.toast('Beat your own level first (TEST). No impossible levels.'); api.sfx.die(); return; }
    const code = C.encode({ title, say: '', rows });
    const link = api.link ? api.link(code) : '', text = `Beat my Trust Issues level "${title}"? ${link || `Paste this code in the game (FRIEND'S CODE): ${code}`}`;
    if (api.share) api.share(text, 'Level copied. Send it.'); else showOverlay('share', code);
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
    else if (kind === 'code') { mk('Play', () => { const m = input.value.match(/[?&]c=([^&s]+)/), v = m ? decodeURIComponent(m[1]) : input.value; // a pasted link (or the whole share message) carries the code in ?c=
      if (api.owner && api.owner(v)) { hideOverlay(); return; } const run = root.GAUNTLET && root.GAUNTLET.fromCode(v); if (run) { hideOverlay(); api.playCode(run); return; } const c = C.decode(v); if (!c) { h.textContent = 'That code is not valid. Ask for it again.'; return; } hideOverlay(); const level = C.compile(c); level.rows = c.rows; level.code = v.trim(); api.playCode(level); }, true); mk('Cancel', hideOverlay, false); }
    else { mk('Save', () => { title = input.value.trim() || 'My trap'; save(); hideOverlay(); }, true); mk('Cancel', hideOverlay, false); }
    // Escape closes, Enter presses the primary button (the game's own key handler ignores keys typed in here)
    input.addEventListener('keydown', e => { if (e.key === 'Escape') hideOverlay(); else if (e.key === 'Enter' && kind !== 'share') { e.preventDefault(); row.firstChild.click(); } });
    box.append(h, input, row); o.appendChild(box); document.body.appendChild(o); overlay = o; setTimeout(() => input.focus(), 50);
  }
  function hideOverlay() { if (overlay) { overlay.remove(); overlay = null; } }
  function prompt(kind) { showOverlay(kind, title); }

  // ---- the quick builder: a level is a row of traps. The level itself is drawn live above the palette, exactly as the game will build
  //      it: drag it (or tap the strip under it) to go front and back, tap a trap's number to move it or take it out ----
  let mode = 'run', runList = store.get('runDraft', []), runE = store.get('runEnd', 0) | 0, runVerified = store.get('runVerified', ''), runTip = -1;
  let carryRun = null, view = 0, viewS = 0, drag = null, selN = -1, part = 1, focusN = -1, built = null, builtKey = '', runCols = 0, runVis = 1;
  const PV = { x: 24, y: 70, w: 1232, h: 270 }, TS = 15, STRIP = { x: 24, y: 348, w: 1232, h: 22 }, SOLID = '#HCFKT[]';
  const TILE_COL = { '#': '#4b4a68', H: '#5b5870', C: '#6d6a85', F: '#6a4a3a', K: '#8a8f98', T: '#4b4a68', '[': '#2b2a3a', ']': '#2b2a3a' };
  const saveRun = () => { store.set('runDraft', runList); store.set('runEnd', runE); };
  const door = q => q[0] === 'tele' && q[1] === 1;
  function stripTo(wx) { view = clamp(((wx - STRIP.x) / STRIP.w) * runCols - runVis / 2, 0, Math.max(0, runCols - runVis)); viewS = view; }
  function tapPreview(wx) {
    if (!built) return; const tx = viewS + (wx - PV.x) / TS; let best = null, bd = 1e9;
    for (const q of built.parts) if (q.n < runList.length && tx >= q.x0 - 1.5 && tx <= q.x0 + q.w + 1.5) { const d = Math.abs(tx - (q.x0 + q.w / 2)); if (d < bd) { bd = d; best = q; } }
    selN = best ? (selN === best.n ? -1 : best.n) : -1; if (best) runTip = root.GAUNTLET.CAT.findIndex(c => c[0] === runList[best.n][0] && c[1] === runList[best.n][1]); if (api) api.sfx.tick();
  }
  // where a trap let go of at wx lands in the list (skip: the one being moved), and the nearest trap to a tap
  const ahead = skip => built ? built.parts.filter(q => q.n < runList.length && q.n !== skip).sort((a, b) => a.x0 - b.x0) : [];
  const slotAt = (wx, skip) => { const tx = viewS + (wx - PV.x) / TS; return ahead(skip).filter(q => q.x0 + q.w / 2 < tx).length; };
  function nearTrap(wx) { const tx = viewS + (wx - PV.x) / TS; let best = null, bd = 1e9; for (const q of ahead(-1)) if (tx >= q.x0 - 1.5 && tx <= q.x0 + q.w + 1.5) { const d = Math.abs(tx - (q.x0 + q.w / 2)); if (d < bd) { bd = d; best = q; } } return best; }
  // one way in for a new trap: tapped (into the part you're looking at) or dropped at a spot
  function addRun(q, at) {
    const GA = root.GAUNTLET;
    if (runList.length >= GA.MAXRUN) { api.toast(`${GA.MAXRUN} traps. that's the limit. touch grass.`); return false; }
    if (q[0] === 'fakedoor' && runList.some(c => c[0] === 'fakedoor')) { api.toast('one fake door a level.'); return false; }
    const d = runList.findIndex(door), i = at !== undefined ? at : d >= 0 && part === 0 ? d : runList.length;
    runList.splice(i, 0, q); focusN = at !== undefined ? -1 : i; selN = -1; saveRun(); api.sfx.pop(); return true;
  }
  function pointerRun(type, wx, wy) {
    if (type !== 'up') { lastWX = wx; lastWY = wy; }
    if (carryRun) { // a trap card on its way from the buttons: a tap adds it, a drag drops it where you let go
      if (type === 'move' && !inside(carryRun, wx, wy, 10)) carryRun.moved = true;
      if (type === 'up') { const c = carryRun, q = root.GAUNTLET.CAT[c.n]; carryRun = null; if (!c.moved) addRun(q); else if (inside(PV, lastWX, lastWY, 0)) addRun(q, slotAt(lastWX, -1)); }
      return;
    }
    if (type === 'down') {
      if (inside(PV, wx, wy, 0)) { const q = wy < PV.y + 72 && nearTrap(wx); drag = q ? { kind: 'trap', n: q.n, x0: wx, y0: wy, moved: false } : { kind: 'pv', x0: wx, v0: view, moved: false }; } // the numbers row: grab a trap
      else if (inside(STRIP, wx, wy, 6)) { drag = { kind: 'strip' }; stripTo(wx); }
      return;
    }
    if (!drag) return;
    if (type === 'move') {
      if (drag.kind === 'strip') stripTo(wx);
      else if (drag.kind === 'trap') { if (Math.abs(wx - drag.x0) > 8 || Math.abs(wy - drag.y0) > 8) drag.moved = true; }
      else { const d = wx - drag.x0; if (Math.abs(d) > 6) drag.moved = true; if (drag.moved) { view = clamp(drag.v0 - d / TS, 0, Math.max(0, runCols - runVis)); viewS = view; } }
      return;
    }
    if (type === 'up') {
      const g = drag; drag = null;
      if (g.kind === 'strip') return;
      if (!g.moved) { tapPreview(g.x0); return; }
      if (g.kind !== 'trap') return;
      if (inside(PV, lastWX, lastWY, 0)) { const i = slotAt(lastWX, g.n), q = runList.splice(g.n, 1)[0]; runList.splice(i, 0, q); }
      else { runList.splice(g.n, 1); api.toast('trap binned.'); }
      selN = -1; saveRun(); api.sfx.pop();
    }
  }
  // the level as the game will build it: ground with its painted lip, spikes, every prop where it stands, START, the door, the traps numbered
  function drawPreview(ed, ctx, t) {
    const sky = ctx.createLinearGradient(0, PV.y, 0, PV.y + PV.h); sky.addColorStop(0, '#262340'); sky.addColorStop(0.7, '#6f4868'); sky.addColorStop(1, '#c98a6a');
    ed.rr(ctx, PV.x, PV.y, PV.w, PV.h, 14); ctx.fillStyle = sky; ctx.fill();
    ctx.save(); ed.rr(ctx, PV.x, PV.y, PV.w, PV.h, 14); ctx.clip();
    if (!built) { ctx.textAlign = 'center'; ctx.font = `italic 600 22px ${ed.FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.75)'; ctx.fillText('your level shows up here. tap traps below to build it.', PV.x + PV.w / 2, PV.y + PV.h / 2); ctx.restore(); return; }
    const map = built.map, cols = map[0].length, c0 = Math.max(0, Math.floor(viewS) - 1), c1 = Math.min(cols - 1, Math.ceil(viewS + runVis) + 1), X = c => PV.x + (c - viewS) * TS, Y = r => PV.y + r * TS;
    for (let c = c0; c <= c1; c++) for (let r = 0; r < map.length && r < 18; r++) {
      const ch = map[r][c];
      if (SOLID.includes(ch)) { ctx.fillStyle = TILE_COL[ch] || '#4b4a68'; ctx.fillRect(X(c), Y(r), TS + 0.5, TS + 0.5); if (r === 0 || !SOLID.includes(map[r - 1][c])) { ctx.fillStyle = ch === 'H' ? '#f2c400' : '#ff8a3c'; ctx.fillRect(X(c), Y(r), TS + 0.5, 3); } if (ch === 'T' || ch === 'F' || ch === 'C') { ctx.strokeStyle = 'rgba(224,49,47,0.7)'; ctx.setLineDash([2, 2]); ctx.lineWidth = 1; ctx.strokeRect(X(c) + 1.5, Y(r) + 1.5, TS - 3, TS - 3); ctx.setLineDash([]); } }
      else if (ch === '^' || ch === 'v') { ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); const up = ch === '^', b = up ? Y(r) + TS : Y(r), tp = up ? Y(r) + 2 : Y(r) + TS - 2; for (const k of [0.25, 0.75]) { ctx.moveTo(X(c) + TS * (k - 0.22), b); ctx.lineTo(X(c) + TS * k, tp); ctx.lineTo(X(c) + TS * (k + 0.22), b); } ctx.fill(); ctx.fillStyle = '#ff2e63'; for (const k of [0.25, 0.75]) ctx.fillRect(X(c) + TS * k - 1, up ? tp : tp - 3, 2, 3); }
      else if (ch === '~') { ctx.fillStyle = '#ff8a28'; ctx.fillRect(X(c), Y(r) + 3, TS + 0.5, TS - 3); }
    }
    const P = (x, y) => [X(x) + TS / 2, Y(y) + TS / 2], vis = (x, m = 3) => x >= viewS - m && x <= viewS + runVis + m;
    for (const h of built.hazards) { // every prop, simply: what it is and where it goes
      const hx = h.x !== undefined ? h.x : h.x0, hy = h.y !== undefined ? h.y : h.y0 !== undefined ? h.y0 : 12; if (!vis(hx, 24)) continue;
      ctx.lineWidth = 2; ctx.setLineDash([]);
      if (h.type === 'button') { ctx.fillStyle = '#f2c400'; ed.rr(ctx, X(hx) + 2, Y(hy) - 4, TS - 4, 5, 2); ctx.fill(); }
      else if (h.type === 'beam') { ctx.strokeStyle = 'rgba(255,46,99,0.85)'; ctx.beginPath(); ctx.moveTo(...P(h.x0, h.y0)); ctx.lineTo(...P(h.x1, h.y1)); ctx.stroke(); for (const [x, y] of [[h.x0, h.y0], [h.x1, h.y1]]) { ctx.fillStyle = '#15161c'; ctx.beginPath(); ctx.arc(...P(x, y), 3, 0, Math.PI * 2); ctx.fill(); } }
      else if (h.type === 'saw') { if (h.x1 !== h.x0 || h.y1 !== h.y0) { ctx.strokeStyle = 'rgba(244,241,234,0.4)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(...P(h.x0, h.y0)); ctx.lineTo(...P(h.x1, h.y1)); ctx.stroke(); ctx.setLineDash([]); } const [sx, sy] = P(h.x0, h.y0); ctx.fillStyle = '#c9ced6'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * 3, r = i % 2 ? 6 : 9; ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } ctx.fill(); ctx.fillStyle = '#ff2e63'; ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill(); }
      else if (h.type === 'roll') { ctx.strokeStyle = 'rgba(244,241,234,0.35)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(...P(h.x0, h.y - 0.3)); ctx.lineTo(...P(h.x1, h.y - 0.3)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = h.lethal === false ? '#9aa0aa' : '#2b2e33'; ctx.beginPath(); ctx.arc(...P(h.x0, h.y - 0.3), 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#15161c'; ctx.stroke(); }
      else if (h.type === 'tele') { ctx.strokeStyle = '#3ef2ff'; ctx.beginPath(); ctx.ellipse(...P(hx, hy), 4, 6, 0, 0, Math.PI * 2); ctx.stroke(); if (h.to) { ctx.setLineDash([2, 3]); ctx.beginPath(); const [ax, ay] = P(hx, hy), [bx, by] = P(h.to[0], h.to[1]); ctx.moveTo(ax, ay - 6); ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 30, bx, by - 6); ctx.stroke(); ctx.setLineDash([]); } }
      else if (h.type === 'drop') { ctx.fillStyle = h.dud ? 'rgba(170,220,255,0.45)' : '#bfe8ff'; const [x, y] = P(hx, hy); ctx.beginPath(); ctx.moveTo(x - 4, y - 5); ctx.lineTo(x + 4, y - 5); ctx.lineTo(x, y + 6); ctx.fill(); }
      else if (h.type === 'coin') { ctx.fillStyle = h.fake ? 'rgba(242,196,0,0.45)' : '#f2c400'; ctx.beginPath(); ctx.arc(...P(hx, hy), 4, 0, Math.PI * 2); ctx.fill(); }
      else if (h.type === 'gum') { ctx.fillStyle = 'rgba(255,95,162,0.8)'; ctx.fillRect(X(h.x0), Y(h.y) - 2, (h.x1 - h.x0 + 1) * TS, 3); }
      else if (h.type === 'fan') { ctx.fillStyle = 'rgba(200,235,255,0.18)'; ctx.fillRect(X(hx), Y(hy - h.h), h.w * TS, h.h * TS); }
      else if (h.type === 'wall') { const [x] = P(h.x0, 0); ctx.strokeStyle = 'rgba(255,46,99,0.8)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x, Y(0)); ctx.lineTo(x, Y(h.y0)); ctx.moveTo(x, Y(h.y1 + 1)); ctx.lineTo(x, Y(13)); ctx.stroke(); ctx.setLineDash([]); }
      else if (h.type === 'sweep') { ctx.strokeStyle = 'rgba(255,46,99,0.6)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(...P(h.x0, h.y - 0.4)); ctx.lineTo(...P(h.x1, h.y - 0.4)); ctx.stroke(); ctx.setLineDash([]); }
      else { ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.beginPath(); ctx.arc(...P(hx, hy), 3, 0, Math.PI * 2); ctx.fill(); }
    }
    for (let r = 0; r < 18; r++) { const c = map[r].indexOf('P'); if (c >= 0 && vis(c)) ed.drawFigure(X(c) + TS / 2, Y(r) + TS / 2, 0.36); } // START is his own figure
    const ex = built.parts.find(q => q.name === 'exit'); if (ex && vis(ex.x0 + 6)) { const [x, y] = P(ex.x0 + 6, 12); ctx.strokeStyle = '#b26bff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 2, 6, 10, 0, 0, Math.PI * 2); ctx.stroke(); ctx.font = `800 10px ${ed.FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#d8c8ff'; ctx.fillText(['DOOR', 'RUNS ONCE', 'BEHIND YOU', 'BLOWS UP', 'HOLD', '✓?'][runE] || 'DOOR', x, y - 22); }
    for (const q of built.parts) if (q.door && vis(q.door)) { const [x, y] = P(q.door, 12); ctx.strokeStyle = 'rgba(255,120,110,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y - 2, 5, 9, 0, 0, Math.PI * 2); ctx.stroke(); }
    // the traps: a band over each one's stretch, its number in a bubble; the door pad is the line between the two parts
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const q of built.parts) {
      if (q.n >= runList.length || !vis(q.x0, q.w + 3)) continue;
      const cx = X(q.x0 + q.w / 2), on = q.n === selN;
      if (door(runList[q.n])) { const x = X(q.x0 + 5); ctx.strokeStyle = 'rgba(62,242,255,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(x, PV.y + 34); ctx.lineTo(x, PV.y + PV.h); ctx.stroke(); ctx.setLineDash([]); ed.rr(ctx, x - 44, PV.y + 10, 88, 22, 11); ctx.fillStyle = on ? '#f2c400' : 'rgba(10,40,48,0.9)'; ctx.fill(); ctx.font = `800 12px ${ed.FONT}`; ctx.fillStyle = on ? '#15161c' : '#3ef2ff'; ctx.fillText('PART 2 ▶', x, PV.y + 21); continue; }
      ctx.fillStyle = on ? 'rgba(242,196,0,0.9)' : q.lethal ? 'rgba(224,49,47,0.75)' : 'rgba(244,241,234,0.4)'; ctx.fillRect(X(q.x0), PV.y + 44, q.w * TS, 4);
      { const G = root.GAUNTLET, i = G.CAT.findIndex(c => c[0] === runList[q.n][0] && c[1] === runList[q.n][1]); ctx.font = `700 11px ${ed.FONT}`; ctx.fillStyle = on ? '#f2c400' : 'rgba(244,241,234,0.7)'; ctx.fillText(G.NAMES[i] || '', cx, PV.y + 60); } // what it is, even when its props only appear as you arrive
      ctx.strokeStyle = 'rgba(244,241,234,0.18)'; ctx.lineWidth = 1; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(cx, PV.y + 70); ctx.lineTo(cx, Y(12)); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(cx, PV.y + 24, on ? 15 : 13, 0, Math.PI * 2); ctx.fillStyle = on ? '#f2c400' : q.lethal ? '#e0312f' : '#3d4350'; ctx.fill(); ctx.strokeStyle = '#15161c'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.font = `800 13px ${ed.FONT}`; ctx.fillStyle = on ? '#15161c' : '#f4f1ea'; ctx.fillText(String(q.n + 1), cx, PV.y + 25);
    }
    ctx.restore();
    ed.rr(ctx, PV.x, PV.y, PV.w, PV.h, 14); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5; ctx.stroke();
    // the whole level, small, and where the window is
    const sx = STRIP.w / cols; ed.rr(ctx, STRIP.x, STRIP.y, STRIP.w, STRIP.h, 6); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    ctx.fillStyle = 'rgba(244,241,234,0.32)'; for (let c = 0; c < cols; c++) { let r = 0; while (r < 18 && !SOLID.includes(map[r][c])) r++; if (r < 18) ctx.fillRect(STRIP.x + c * sx, STRIP.y + STRIP.h * (r / 18), Math.max(1, sx), STRIP.h * (1 - r / 18)); }
    for (const q of built.parts) if (q.n < runList.length) { ctx.fillStyle = door(runList[q.n]) ? '#3ef2ff' : q.n === selN ? '#f2c400' : q.lethal ? '#ff4a4a' : '#d8d6cf'; ctx.fillRect(STRIP.x + (q.x0 + q.w / 2) * sx - 1.5, STRIP.y + 3, 3, 6); }
    ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ed.rr(ctx, STRIP.x + viewS * sx, STRIP.y - 1, Math.min(STRIP.w, runVis * sx), STRIP.h + 2, 5); ctx.stroke();
  }
  function drawRun(ed) {
    const { ctx, W, H, FONT } = ed, DISP = ed.DISPLAY || FONT, GA = root.GAUNTLET, t = ed.clock, at = q => GA.CAT.findIndex(c => c[0] === q[0] && c[1] === q[1]);
    runList = runList.filter(q => Array.isArray(q) && at(q) >= 0).slice(0, GA.MAXRUN);
    if (!runList.length && !store.get('runSeen', 0)) { store.set('runSeen', 1); runList = [GA.CAT[0], GA.CAT[2], GA.CAT[6], GA.CAT[14], GA.CAT[16]]; saveRun(); } // the first time: a level is already there. press PLAY IT
    if (selN >= runList.length) selN = -1;
    const code = runList.length ? GA.encode(runList, runE) : '', ok = !!code && code === runVerified, parts = runList.some(door), shown = code.replace(/(.{5})(?=.)/g, '$1 ');
    const key = JSON.stringify(runList) + ':' + runE; if (key !== builtKey) { builtKey = key; try { built = runList.length ? GA.stage(runList, runE) : null; } catch (e) { built = null; } }
    runCols = built ? built.map[0].length : 0; runVis = PV.w / TS; const maxV = Math.max(0, runCols - runVis);
    if (focusN >= 0 && built) { const q = built.parts.find(q => q.n === focusN); if (q) view = clamp(q.x0 + q.w / 2 - runVis / 2, 0, maxV); focusN = -1; }
    view = clamp(view, 0, maxV); viewS += (view - viewS) * 0.22; if (Math.abs(view - viewS) < 0.02 || drag) viewS = view;
    const held = carryRun && carryRun.moved ? GA.NAMES[carryRun.n] : drag && drag.kind === 'trap' && drag.moved && runList[drag.n] ? GA.NAMES[at(runList[drag.n])] : null, over = inside(PV, lastWX, lastWY, 0);
    if (held && over) { if (lastWX < PV.x + 70) view -= 0.5; else if (lastWX > PV.x + PV.w - 70) view += 0.5; view = clamp(view, 0, maxV); viewS = view; } // held near an edge: the level scrolls
    ctx.fillStyle = '#1b1e25'; ctx.fillRect(0, 0, W, H); ctx.textBaseline = 'middle';
    // one top bar for both ways of making a level
    ed.button(24, 12, 104, 44, '← BACK', () => ed.exit(), false);
    ctx.textAlign = 'left'; ctx.font = `400 36px ${DISP}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('CREATE', 146, 36);
    ed.button(270, 12, 150, 44, 'TRAP RUN', () => {}, true); ed.button(426, 12, 110, 44, 'TILES', () => { mode = 'tile'; }, false);
    ed.button(W - 520, 12, 160, 44, 'ENTER A CODE', () => showOverlay('code'), false);
    ed.button(W - 352, 12, 160, 44, 'PLAY IT ▶', () => { if (!runList.length) { ed.toast('add a trap first.'); return; } saveRun(); ed.play(GA.custom(runList.slice(), runE, 'My level')); }, true);
    ed.button(W - 184, 12, 160, 44, ok ? 'SHARE' : 'SHARE 🔒', () => {
      if (!ok) { ed.toast(code ? 'beat it once first (PLAY IT). no impossible levels.' : 'add a trap first.'); ed.sfx.die(); return; }
      const link = ed.link ? ed.link(code) : '', text = `Beat my Trust Issues level? ${link || `Code: ${shown} (paste it under FRIEND'S CODE)`}`;
      if (ed.share) ed.share(text, 'Copied. Send it.'); else showOverlay('share', code);
    }, ok);
    drawPreview(ed, ctx, t);
    if (held) { // where it will land, and the trap in your hand
      if (over && built) { const skip = drag ? drag.n : -1, ps = ahead(skip), i = slotAt(lastWX, skip), last = ps[ps.length - 1], X = c => PV.x + (c - viewS) * TS;
        const lx = clamp(i < ps.length ? X(ps[i].x0) - 1.5 * TS : last ? X(last.x0 + last.w) + 1.5 * TS : PV.x + 60, PV.x + 8, PV.x + PV.w - 8);
        ctx.fillStyle = '#f2c400'; ctx.fillRect(lx - 2, PV.y + 8, 4, PV.h - 16); ctx.beginPath(); ctx.moveTo(lx - 9, PV.y + 8); ctx.lineTo(lx + 9, PV.y + 8); ctx.lineTo(lx, PV.y + 20); ctx.fill(); }
    }
    if (selN >= 0 && built) { // the selected trap: move it earlier or later, or take it out
      const q = built.parts.find(q => q.n === selN); if (q) { const cx = clamp(PV.x + (q.x0 + q.w / 2 - viewS) * TS, PV.x + 120, PV.x + PV.w - 120), y = PV.y + PV.h - 52;
        ed.button(cx - 112, y, 48, 40, '◀', () => { if (selN > 0) { [runList[selN - 1], runList[selN]] = [runList[selN], runList[selN - 1]]; selN--; focusN = selN; saveRun(); } }, false);
        ed.button(cx - 58, y, 116, 40, '✕ REMOVE', () => { runList.splice(selN, 1); selN = -1; saveRun(); }, false);
        ed.button(cx + 64, y, 48, 40, '▶', () => { if (selN < runList.length - 1) { [runList[selN + 1], runList[selN]] = [runList[selN], runList[selN + 1]]; selN++; focusN = selN; saveRun(); } }, false); }
    }
    // the shape of the level, which part new traps go into, the door, a random one
    const cy = 380;
    ed.button(24, cy, 168, 40, 'ONE LONG RUN', () => { runList = runList.filter(q => !door(q)); part = 1; saveRun(); }, !parts);
    ed.button(198, cy, 140, 40, 'TWO PARTS', () => { if (!parts && runList.length < GA.MAXRUN) { const i = Math.ceil(runList.length / 2); runList.splice(i, 0, GA.CAT.find(door)); focusN = i; saveRun(); } }, parts);
    if (parts) { const d = runList.findIndex(door); ed.button(352, cy, 108, 40, 'PART 1', () => { part = 0; focusN = Math.max(0, d - 1); }, part === 0); ed.button(466, cy, 108, 40, 'PART 2', () => { part = 1; focusN = Math.min(runList.length - 1, d + 1); }, part === 1); }
    ed.button(parts ? 590 : 352, cy, 300, 40, `THE DOOR: ${GA.ENDS[runE] || GA.ENDS[0]} ↻`, () => { runE = (runE + 1) % GA.ENDS.length; saveRun(); if (built) focusN = runList.length - 1; }, false);
    ed.button(W - 300, cy, 150, 40, '🎲 RANDOM', () => { runList = []; const n = 5 + Math.floor(Math.random() * 5); while (runList.length < n) { const q = GA.CAT[Math.floor(Math.random() * GA.CAT.length)], prev = runList[runList.length - 1]; if ((prev && prev[0] === q[0]) || (q[0] === 'fakedoor' && runList.some(c => c[0] === 'fakedoor'))) continue; runList.push(q); } runE = Math.floor(Math.random() * GA.ENDS.length); runTip = -1; selN = -1; view = viewS = 0; saveRun(); ed.sfx.pop(); }, false);
    ed.button(W - 144, cy, 120, 40, 'CLEAR', () => { runList = []; selN = -1; view = viewS = 0; saveRun(); }, false);
    // every trap, seven to a row: the harmless ones first (a level needs some, or nobody trusts anything), then the killers. Tap to add
    const kills = n => GA.LETHAL.some(c => c[0] === GA.CAT[n][0] && c[1] === GA.CAT[n][1]), order = [...GA.NAMES.keys()].filter(n => !kills(n)).concat([...GA.NAMES.keys()].filter(kills)), safe = order.findIndex(kills), bw = (1232 - 6 * 8) / 7;
    order.forEach((n, k) => { const x = 24 + (k % 7) * (bw + 8), y = 432 + Math.floor(k / 7) * 46; ed.button(x, y, bw, 40, (k < safe ? '' : '☠ ') + GA.NAMES[n], () => { runTip = n; carryRun = { n, x, y, w: bw, h: 40, moved: false }; }, false); }); // added on release: a tap adds it, a drag drops it into the level
    ctx.textAlign = 'center'; ctx.font = `italic 600 19px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.85)';
    ctx.fillText(runTip >= 0 ? `${GA.NAMES[runTip]}: ${GA.TIPS[runTip]}` : parts ? `tapped traps go into PART ${part + 1}. or drag one to any spot. grab a number to move it, drop it off to bin it.` : 'drag a trap into the level (or tap it: it goes on the end). grab a number to move it. drop it off the level to bin it.', W / 2, 678);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = ok ? '#7bc043' : 'rgba(244,241,234,0.5)';
    ctx.fillText(`${runList.length} trap${runList.length === 1 ? '' : 's'} · ${Math.round(runCols)} m long${code ? ` · CODE ${shown}` : ''} · ${ok ? '✓ beaten · ready to share' : code ? 'beat it once to share it' : 'the code is the whole level'}`, W / 2, 706);
    if (held) { // the trap in your hand, over everything
      const bin = !over && drag, w = Math.max(150, held.length * 9 + 40); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12; ed.rr(ctx, lastWX - w / 2, lastWY - (touchy ? 70 : 44), w, 36, 18); ctx.fillStyle = bin ? '#e0312f' : over ? '#f2c400' : '#3d4350'; ctx.fill(); ctx.restore();
      ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = bin ? '#fff' : over ? '#15161c' : '#f4f1ea'; ctx.fillText(bin ? '✕ ' + held : held, lastWX, lastWY - (touchy ? 52 : 26));
    }
  }
  let promoCb = null;
  root.__editor = { draw, pointer, key, verified, open: ed => { api = ed; mode = 'run'; sel = '#'; combo = null; if (!store.get('edTour', 0)) tourGo(0); }, askCode: ed => { api = ed; showOverlay('code'); }, askPromo: (ed, cb) => { api = ed; promoCb = cb; showOverlay('promo'); },
    _test: { GROUPS, TIP, COMBOS, stampRows, rate } }; // for test/custom.test.js
})(typeof window !== 'undefined' ? window : globalThis);
