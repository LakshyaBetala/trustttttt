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
  const cell = (x, y) => rows[y][x];
  const setCell = (x, y, c) => { if (x <= 0 || x >= C.COLS - 1 || y < 0 || y >= C.ROWS) return; const r = rows[y].split(''); if (r[x] === c) return; r[x] = c; rows[y] = r.join(''); verifiedHash = ''; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), easeOut = x => 1 - (1 - x) * (1 - x) * (1 - x);
  const inside = (r, x, y, m) => x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m;
  const inGrid = (x, y) => x > 0 && x < C.COLS - 1 && y >= 0 && y < C.ROWS - 1; // stamps never touch the side walls or the bottom row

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
    for (let y = 0; y < C.ROWS; y++) for (let x = 1; x < C.COLS - 1; x++) {
      const c = cell(x, y), cx = x * CELL, cy = y * CELL;
      if (c === 'M') { ctx.strokeStyle = 'rgba(242,196,0,0.6)'; ctx.strokeRect(cx, cy + 14 * GS, CELL * 3, 10 * GS); ctx.strokeRect(cx + CELL * 5, cy + 14 * GS, CELL * 3, 10 * GS); ctx.beginPath(); ctx.moveTo(cx + CELL * 3, cy + CELL / 2); ctx.lineTo(cx + CELL * 5, cy + CELL / 2); ctx.stroke(); }
      else if (c === 'W') { ctx.strokeStyle = 'rgba(201,206,214,0.6)'; ctx.beginPath(); ctx.moveTo(cx + CELL / 2, cy + CELL / 2); ctx.lineTo(cx + CELL * 4.5, cy + CELL / 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + CELL * 4.5, cy + CELL / 2, 16 * GS, 0, Math.PI * 2); ctx.stroke(); }
      else if (c === 'B') { ctx.strokeStyle = 'rgba(201,206,214,0.5)'; ctx.beginPath(); ctx.arc(cx + CELL / 2, cy + CELL / 2, 160 * GS, 0.45, Math.PI - 0.45); ctx.stroke(); }
      else if (c === '>' || c === '<') { ctx.strokeStyle = 'rgba(255,107,157,0.6)'; ctx.beginPath(); ctx.moveTo(cx + CELL / 2, cy + CELL / 2); ctx.lineTo(c === '>' ? CELL * (C.COLS - 1) : CELL, cy + CELL / 2); ctx.stroke(); }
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
    const sky = g.createLinearGradient(0, 0, 0, GH); sky.addColorStop(0, '#1e2736'); sky.addColorStop(1, '#4a3f4a'); g.fillStyle = sky; g.fillRect(0, 0, GW, GH);
    for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < C.COLS; x++) { const c = rows[y][x]; if (c !== '.' && c !== 'P') glyph(g, c, x * CELL, y * CELL, GS); }
    guides(g);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x <= C.COLS; x++) { g.moveTo(x * CELL, 0); g.lineTo(x * CELL, GH); }
    for (let y = 0; y <= C.ROWS; y++) { g.moveTo(0, y * CELL); g.lineTo(GW, y * CELL); }
    g.stroke();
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
    const ox = at % C.COLS - cb.ax, oy = ((at / C.COLS) | 0) - cb.ay;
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
      for (let y = 1; y < C.ROWS - 1; y++) if (rows[y][x] === '.' && '#HCFT]['.includes(rows[y + 1][x])) return y * C.COLS + x;
    return -1;
  }

  function draw(ed) {
    api = ed; if (mode === 'run' && root.GAUNTLET) return drawRun(ed);
    const { ctx, W, H, FONT } = ed, t = ed.clock, h0 = ed.hits.length, DISP = ed.DISPLAY || FONT, gv = gridVersion(), ok = isVerified();
    if (mMoved) hover(W, H, t);
    ctx.fillStyle = '#1b1e25'; ctx.fillRect(0, 0, W, H);
    // grid: the baked layer, then the live bits (START, tour target, stamp ghost or hover cell, stamp flash)
    ctx.save(); ctx.translate(GX, GY);
    ctx.drawImage(layer('grid', ctx, GW, GH, gv, paintGrid), 0, 0, GW, GH);
    for (let y = 0; y < C.ROWS; y++) { const x = rows[y].indexOf('P'); if (x >= 0) glyph(ctx, 'P', x * CELL, y * CELL, GS); }
    const tc = tour >= 0 && tour < 3 ? spot(tour) : -1;
    if (tc >= 0) { const x = tc % C.COLS * CELL, y = ((tc / C.COLS) | 0) * CELL; ctx.globalAlpha = 0.22 + 0.14 * Math.sin(t * 6); ctx.fillStyle = '#f2c400'; ctx.fillRect(x, y, CELL, CELL); ctx.globalAlpha = 1; ping(ctx, x, y, CELL, CELL, t, 4); }
    if (combo && ghost >= 0) drawGhost(ctx, combo, ghost);
    else if (hoverCell >= 0) { const hx = hoverCell % C.COLS, hy = Math.floor(hoverCell / C.COLS); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.strokeRect(hx * CELL, hy * CELL, CELL, CELL); }
    if (t - flashT < 0.3) { ctx.globalAlpha = (0.3 - (t - flashT)) * 1.5; ctx.fillStyle = '#fff'; ctx.fillRect(flashR[0] * CELL, flashR[1] * CELL, flashR[2] * CELL, flashR[3] * CELL); ctx.globalAlpha = 1; }
    ctx.restore();
    // top bar
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#f4f1ea';
    ctx.fillText(title, GX + 112, 30);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = ok ? '#7bc043' : 'rgba(244,241,234,0.5)'; ctx.fillText(ok ? '✓ verified · ready to share' : 'beat it in TEST to unlock SHARE', GX + 112, 52);
    ed.button(GX, 12, 100, 44, '← BACK', () => { save(); ed.exit(); }, false);
    ed.button(GX + 330, 12, 90, 44, 'TITLE', () => prompt('title'), false);
    ed.button(GX + 428, 12, 120, 44, 'TEMPLATE', () => { const tp = templates(); tplIdx = (tplIdx + 1) % tp.length; snapshot(); rows = tp[tplIdx].rows.slice(); verifiedHash = ''; save(); ed.toast(`Template: ${tp[tplIdx].name}. Edit it, beat it, share it.`); }, false);
    ed.button(GX + 556, 12, 90, 44, 'UNDO', () => { if (undo.length) { rows = undo.pop(); verifiedHash = ''; save(); } }, false);
    ed.button(GX + 654, 12, 90, 44, 'CLEAR', () => { snapshot(); rows = C.blank(); verifiedHash = ''; save(); }, false);
    ed.button(GX + 752 + 118 + 136, 12, 118, 44, 'SURPRISE', () => {
      const floor = []; for (let y = 1; y < C.ROWS - 1; y++) for (let x = 2; x < C.COLS - 2; x++) if (rows[y][x] === '.' && '#CF]['.includes(rows[y + 1][x])) floor.push([x, y]);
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
      ctx.fillText('Players die to anything you place, so keep one honest route. You must beat it yourself before SHARE unlocks. Friends who clear it get +5 aura.', GX + 12, GB + 42);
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
    if (painting || armed) return;
    const gx = Math.floor((wx - GX) / CELL), gy = Math.floor((wy - GY) / CELL), on = !review && gx >= 0 && gx < C.COLS && gy >= 0 && gy < C.ROWS;
    hoverCell = on ? gy * C.COLS + gx : -1; ghost = combo && on ? hoverCell : -1;
  }

  function pointer(type, wx, wy) {
    if (mode === 'run') return; // the quick builder is all buttons
    if (press && (type === 'up' || !inside(press, wx, wy, 14))) press = null;
    if (type === 'up') { if (combo && armed && ghost >= 0) drop(ghost); armed = painting = false; ghost = lastCell = -1; return; }
    const gx = Math.floor((wx - GX) / CELL), gy = Math.floor((wy - GY) / CELL);
    if (gx < 0 || gx >= C.COLS || gy < 0 || gy >= C.ROWS) { if (type === 'down') painting = false; hoverCell = ghost = -1; return; }
    hoverCell = gy * C.COLS + gx;
    // combos: the ghost follows the finger (also a drag that started on the chip) and the stamp lands on release
    if (combo) { ghost = hoverCell; if (type === 'down') armed = true; return; }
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
    if (tour >= 0) tourDid(sel);
    if (api) api.sfx.tick();
  }
  function drop(at) {
    const cb = combo, gx = at % C.COLS, gy = (at / C.COLS) | 0, x0 = gx - cb.ax, y0 = gy - cb.ay;
    snapshot(); stampRows(rows, cb, gx, gy); verifiedHash = ''; save(); // one undo step per stamp
    flashR[0] = Math.max(0, x0); flashR[1] = Math.max(0, y0); flashR[2] = Math.min(C.COLS, x0 + cb.w) - flashR[0]; flashR[3] = Math.min(C.ROWS, y0 + cb.h) - flashR[1]; flashT = api.clock;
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
    if (mode === 'run') return;
    if (review) { if (code === 'Escape') review = null; return; }
    if (code === 'Escape') { save(); api.exit(); }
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
    else if (kind === 'code') { mk('Play', () => { if (api.owner && api.owner(input.value)) { hideOverlay(); return; } const run = root.GAUNTLET && root.GAUNTLET.fromCode(input.value); if (run) { hideOverlay(); api.playCode(run); return; } const c = C.decode(input.value); if (!c) { h.textContent = 'That code is not valid. Ask for it again.'; return; } hideOverlay(); const level = C.compile(c); level.rows = c.rows; level.code = input.value.trim(); api.playCode(level); }, true); mk('Cancel', hideOverlay, false); }
    else { mk('Save', () => { title = input.value.trim() || 'My trap'; save(); hideOverlay(); }, true); mk('Cancel', hideOverlay, false); }
    // Escape closes, Enter presses the primary button (the game's own key handler ignores keys typed in here)
    input.addEventListener('keydown', e => { if (e.key === 'Escape') hideOverlay(); else if (e.key === 'Enter' && kind !== 'share') { e.preventDefault(); row.firstChild.click(); } });
    box.append(h, input, row); o.appendChild(box); document.body.appendChild(o); overlay = o; setTimeout(() => input.focus(), 50);
  }
  function hideOverlay() { if (overlay) { overlay.remove(); overlay = null; } }
  function prompt(kind) { showOverlay(kind, title); }

  // ---- the quick builder: a level is a row of traps ----
  let mode = 'run', runList = store.get('runDraft', []), runE = store.get('runEnd', 0) | 0, runVerified = store.get('runVerified', ''), runTip = -1;
  const saveRun = () => { store.set('runDraft', runList); store.set('runEnd', runE); };
  function drawRun(ed) {
    const { ctx, W, H, FONT } = ed, DISP = ed.DISPLAY || FONT, GA = root.GAUNTLET, at = q => GA.CAT.findIndex(c => c[0] === q[0] && c[1] === q[1]), door = q => q[0] === 'tele' && q[1] === 1;
    runList = runList.filter(q => Array.isArray(q) && at(q) >= 0).slice(0, GA.MAXRUN);
    if (!runList.length && !store.get('runSeen', 0)) { store.set('runSeen', 1); runList = [GA.CAT[0], GA.CAT[2], GA.CAT[6], GA.CAT[14], GA.CAT[16]]; saveRun(); } // the first time: a level is already there. press PLAY IT
    const code = runList.length ? GA.encode(runList, runE) : '', ok = !!code && code === runVerified, parts = runList.some(door), shown = code.replace(/(.{5})(?=.)/g, '$1 ');
    const add = q => { if (runList.length >= GA.MAXRUN) { ed.toast(`${GA.MAXRUN} traps is the limit. take one out.`); return false; } if (q[0] === 'fakedoor' && runList.some(c => c[0] === 'fakedoor')) { ed.toast('one fake door a level.'); return false; } runList.push(q); saveRun(); return true; };
    ctx.fillStyle = '#1b1e25'; ctx.fillRect(0, 0, W, H); ctx.textBaseline = 'middle';
    ed.button(24, 12, 116, 44, '← BACK', () => ed.exit(), false);
    ctx.textAlign = 'left'; ctx.font = `400 36px ${DISP}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('BUILD A LEVEL', 160, 36);
    ed.button(W - 652, 12, 150, 44, 'ENTER A CODE', () => showOverlay('code'), false);
    ed.button(W - 494, 12, 150, 44, 'TILE EDITOR', () => { mode = 'tile'; }, false);
    ed.button(W - 336, 12, 150, 44, 'PLAY IT', () => { if (!runList.length) { ed.toast('add a trap first.'); return; } saveRun(); ed.play(GA.custom(runList.slice(), runE, 'My level')); }, true);
    ed.button(W - 178, 12, 154, 44, ok ? 'SHARE' : 'SHARE 🔒', () => {
      if (!ok) { ed.toast(code ? 'beat it once first (PLAY IT). no impossible levels.' : 'add a trap first.'); ed.sfx.die(); return; }
      const link = ed.link ? ed.link(code) : '', text = `Beat my Trust Issues level? ${link || `Code: ${shown} (paste it under FRIEND'S CODE)`}`;
      if (ed.share) ed.share(text, 'Copied. Send it.'); else showOverlay('share', code);
    }, ok);
    // the level: up to sixteen traps in two rows, in the order the player meets them. Tap one to take it out
    const SW = 146;
    for (let k = 0; k < GA.MAXRUN; k++) {
      const x = 24 + (k % 8) * (SW + 8), y = 70 + Math.floor(k / 8) * 54;
      if (k < runList.length) ed.button(x, y, SW, 46, `${k + 1}. ${door(runList[k]) ? '▮ NEXT PART' : GA.NAMES[at(runList[k])]}`, () => { runList.splice(k, 1); saveRun(); }, !door(runList[k]));
      else { ctx.strokeStyle = 'rgba(244,241,234,0.2)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]); ed.rr(ctx, x, y, SW, 46, 9); ctx.stroke(); ctx.setLineDash([]); ctx.textAlign = 'center'; ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.28)'; ctx.fillText(k === runList.length ? 'next trap' : String(k + 1), x + SW / 2, y + 23); }
    }
    // the code, the shape of the level, a random one
    ctx.textAlign = 'left'; ctx.font = `400 ${code.length > 10 ? 25 : 32}px ${DISP}`; ctx.fillStyle = code ? '#f2c400' : 'rgba(244,241,234,0.3)'; ctx.fillText(code ? `CODE  ${shown}` : 'CODE  ·····  ·····', 24, 200);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = ok ? '#7bc043' : 'rgba(244,241,234,0.5)'; ctx.fillText(ok ? '✓ beaten · ready to share' : code ? 'beat it once to share it' : 'the code is the whole level.', 24, 226);
    ed.button(560, 180, 168, 44, 'ONE LONG RUN', () => { runList = runList.filter(q => !door(q)); saveRun(); }, !parts);
    ed.button(736, 180, 168, 44, 'TWO PARTS', () => { if (!parts && runList.length < GA.MAXRUN) { runList.splice(Math.ceil(runList.length / 2), 0, GA.CAT.find(door)); saveRun(); } }, parts);
    ed.button(930, 180, 150, 44, '🎲 RANDOM', () => { runList = []; const n = 5 + Math.floor(Math.random() * 5); while (runList.length < n) { const q = GA.CAT[Math.floor(Math.random() * GA.CAT.length)], prev = runList[runList.length - 1]; if ((prev && prev[0] === q[0]) || (q[0] === 'fakedoor' && runList.some(c => c[0] === 'fakedoor'))) continue; runList.push(q); } runE = Math.floor(Math.random() * GA.ENDS.length); runTip = -1; saveRun(); ed.sfx.pop(); }, false);
    ed.button(1088, 180, 168, 44, 'CLEAR', () => { runList = []; saveRun(); }, false);
    ctx.textAlign = 'right'; ctx.font = `800 14px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText('THE DOOR', 122, 263);
    GA.ENDS.forEach((name, k) => ed.button(136 + k * 225, 242, 217, 42, name, () => { runE = k; saveRun(); }, runE === k));
    // every trap, six to a row. Tap to add
    const kills = n => GA.LETHAL.some(c => c[0] === GA.CAT[n][0] && c[1] === GA.CAT[n][1]), order = [...GA.NAMES.keys()].filter(n => !kills(n)).concat([...GA.NAMES.keys()].filter(kills)), safe = order.findIndex(kills);
    order.forEach((n, k) => { // the harmless ones first (a level needs some, or nobody trusts anything), then the killers
      const col = k % 6, row = Math.floor(k / 6), x = 24 + col * 206.4, y = 300 + row * 50;
      ed.button(x, y, 200, 42, (k < safe ? '' : '☠ ') + GA.NAMES[n], () => { runTip = n; if (add(GA.CAT[n])) ed.sfx.pop(); }, false);
    });
    ctx.textAlign = 'center'; ctx.font = `italic 600 21px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.85)';
    ctx.fillText(runTip >= 0 ? `${GA.NAMES[runTip]}: ${GA.TIPS[runTip]}` : 'tap a trap to add it. tap one in the level to take it out. the same trap can go in twice.', W / 2, 632);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.45)'; ctx.fillText(`${runList.length}/${GA.MAXRUN} traps · about ${Math.round((runList.reduce((a, q) => a + 17, 0) + 30))} m long`, W / 2, 668);
  }
  let promoCb = null;
  root.__editor = { draw, pointer, key, verified, open: ed => { api = ed; mode = 'run'; sel = '#'; combo = null; if (!store.get('edTour', 0)) tourGo(0); }, askCode: ed => { api = ed; showOverlay('code'); }, askPromo: (ed, cb) => { api = ed; promoCb = cb; showOverlay('promo'); },
    _test: { GROUPS, TIP, COMBOS, stampRows, rate } }; // for test/custom.test.js
})(typeof window !== 'undefined' ? window : globalThis);
