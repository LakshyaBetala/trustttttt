// Trust Issues: a troll platformer where the narrator lies.
(() => {
  'use strict';

  const T = 40, COLS = 32, ROWS = 18, W = 1280, H = 720, STEP = 1 / 120, GHOST_DELAY = 60;
  const PH = {
    g: 2400, jv: 820, run: 330, accG: 4200, accA: 2600, maxFall: 1100, coyote: 0.09, buffer: 0.12, cut: 2.2,
    hang: 0.6, hangV: 90, slide: 140, wjx: 360, wjy: 780, wjLock: 0.14, wallCoyote: 0.1, spring: 1250,
    crumble: 0.32, crumbleBack: 3,
  };
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const WORLDS = window.WORLDS, WORLD_SIZE = 10;
  const LEVELS = WORLDS.flatMap(w => w.levels);
  const worldOf = i => Math.floor(i / WORLD_SIZE), subOf = i => i % WORLD_SIZE;
  const TAUNTS = [
    'Skill issue.', 'L + ratio + you fell.', "It's giving... dead.", 'Cooked.', 'No cap, that was on you.',
    'Aura -5. Ouch.', 'Touch grass. Then retry.', 'Certified bozo moment.', '99% of players quit here.', "You're the 1%. The bottom 1%.",
    'The floor says sorry. (It doesn\'t.)', 'Crying? Valid.', 'Clip that. Post it. Get ratioed.',
  ];
  // In-game props only: styled as game cards, never as OS/system dialogs (store policy).
  const POPUPS = {
    ad: { w: 360, h: 120, title: 'Sponsored (not really)', body: 'Hot singles in your level', foot: 'SKIP AD IN 5 · fake ad, real block' },
    rate: { w: 300, h: 90, title: 'Rate this trap?', body: '★★★★★', foot: 'the stars are also a trap' },
    battery: { w: 260, h: 70, title: '⚡ 1% aura', body: 'Low Aura Mode on', foot: '' },
  };
  const SKINS = {
    classic: { name: 'Classic', price: 0, c: ['#fff6b0', '#ffd23f', '#ff9a1f'], line: '#8a4100' },
    npc: { name: 'NPC', price: 60, c: ['#f2f2f2', '#a3a3a3', '#5a5a5a'], line: '#2b2b2b' },
    ratioed: { name: 'Ratioed', price: 60, c: ['#ffd0d8', '#ff2e63', '#8c0c34'], line: '#4a0014' },
    cooked: { name: 'Cooked', price: 100, c: ['#ffe08a', '#ff5a1f', '#3a0a00'], line: '#1a0500' },
    sigma: { name: 'Sigma', price: 150, c: ['#4a4a4a', '#1a1a1a', '#000000'], line: '#ffd23f', acc: 'shades' },
    rizz: { name: 'Rizz', price: 200, c: ['#ffd6f5', '#ff4fd8', '#8b1a8b'], line: '#4a0a4a', acc: 'crown' },
    goat: { name: 'GOAT', price: 250, c: ['#ffffff', '#e8f0ff', '#aab8ff'], line: '#3d4a8a', acc: 'halo' },
  };
  const SUB_AURA = 2, WORLD_AURA = 25; // aura is scarce: +2 per first sublevel clear (+1 if deathless), +25 per world

  const cvs = document.getElementById('c');
  const ctx = cvs.getContext('2d');

  // ---------- storage (best effort: may be blocked) ----------
  const store = {
    get(key, d) { try { const v = localStorage.getItem('ti_' + key); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(key, v) { try { localStorage.setItem('ti_' + key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };

  // ---------- audio (synthesized, no asset files) ----------
  let ac = null, noiseBuf = null;
  function unlockAudio() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  }
  function tone(f0, f1, dur, type, vol, when = 0) {
    if (!ac) return;
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq) {
    if (!ac) return;
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ac.currentTime, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t); src.stop(t + dur + 0.05);
  }
  const sfx = {
    jump: () => tone(320, 640, 0.11, 'square', 0.04),
    wall: () => tone(260, 700, 0.12, 'square', 0.045),
    land: () => tone(150, 60, 0.07, 'sine', 0.09),
    die: () => { noise(0.35, 0.22, 900); tone(420, 50, 0.4, 'sawtooth', 0.05); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.07, i * 0.07)),
    collapse: () => noise(0.55, 0.2, 380),
    crack: () => noise(0.15, 0.14, 1400),
    pop: () => tone(1000, 180, 0.09, 'square', 0.05),
    flip: () => tone(180, 900, 0.3, 'triangle', 0.07),
    spring: () => tone(200, 1100, 0.2, 'sine', 0.12),
    slam: () => { noise(0.3, 0.3, 250); tone(90, 40, 0.25, 'sine', 0.15); },
    whoosh: () => noise(0.3, 0.08, 2000),
    tick: () => tone(1400, 1400, 0.012, 'square', 0.008),
  };
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no haptics */ } };

  // ---------- helpers ----------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function hexMix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = sh => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, t));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }
  function glowSprite(rgb) {
    const c = mk(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},0.9)`); g.addColorStop(0.35, `rgba(${rgb},0.35)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return c;
  }

  // ---------- canvas, scaling, pre-rendered layers ----------
  let dpr = 1, sw = 1, sh = 1, k = 1, kb = 1, ox = 0, oy = 0;
  let bgLayer = null, tileLayer = null, spikeSprite = null, tilesDirty = true;
  const glowCyan = glowSprite('62,242,255'), glowGold = glowSprite('255,200,60'), glowViolet = glowSprite('178,107,255');

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    sw = window.innerWidth; sh = window.innerHeight;
    cvs.width = Math.round(sw * dpr); cvs.height = Math.round(sh * dpr);
    cvs.style.width = sw + 'px'; cvs.style.height = sh + 'px';
    const s = Math.min(sw / W, sh / H);
    k = s * dpr; ox = (sw - W * s) / 2 * dpr; oy = (sh - H * s) / 2 * dpr;
    kb = Math.max(sw / W, sh / H) * 1.04 * dpr;
    bgLayer = renderBg(); spikeSprite = renderSpike(); tilesDirty = true;
  }

  function renderBg() {
    const c = mk(W * kb, H * kb), x = c.getContext('2d'); x.scale(kb, kb);
    let seed = 1234567;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const sky = x.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#07021a'); sky.addColorStop(0.45, '#1a0a42'); sky.addColorStop(0.72, '#4b1563'); sky.addColorStop(1, '#0c0424');
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
      x.globalAlpha = 0.2 + rnd() * 0.7; x.fillStyle = rnd() < 0.15 ? '#ffb3f0' : '#ffffff';
      const s = rnd() * 1.8 + 0.4; x.fillRect(rnd() * W, rnd() * H * 0.66, s, s);
    }
    x.globalAlpha = 1;
    const sx = W * 0.72, sy = H * 0.5, r = 150;
    const glow = x.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 2.4);
    glow.addColorStop(0, 'rgba(255,70,160,0.3)'); glow.addColorStop(1, 'rgba(255,70,160,0)');
    x.fillStyle = glow; x.fillRect(0, 0, W, H);
    const sc = mk(r * 2 * kb, r * 2 * kb), s2 = sc.getContext('2d'); s2.scale(kb, kb);
    const sg = s2.createLinearGradient(0, 0, 0, r * 2);
    sg.addColorStop(0, '#ffe08a'); sg.addColorStop(0.5, '#ff8a5b'); sg.addColorStop(1, '#ff2f92');
    s2.fillStyle = sg; s2.beginPath(); s2.arc(r, r, r, 0, Math.PI * 2); s2.fill();
    s2.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 7; i++) s2.fillRect(0, r + i * 20, r * 2, 2 + i * 2.2);
    x.globalAlpha = 0.6; x.drawImage(sc, sx - r, sy - r, r * 2, r * 2); x.globalAlpha = 1;
    const ridge = (baseY, amp, step, col, edge) => {
      const pts = [];
      for (let xx = -step; xx <= W + step; xx += step) pts.push([xx, baseY - rnd() * amp]);
      x.beginPath(); x.moveTo(-step, H); pts.forEach(q => x.lineTo(q[0], q[1])); x.lineTo(W + step, H); x.closePath();
      x.fillStyle = col; x.fill();
      if (edge) {
        x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
        x.strokeStyle = edge; x.lineWidth = 2; x.shadowColor = edge; x.shadowBlur = 10; x.stroke(); x.shadowBlur = 0;
      }
    };
    ridge(H * 0.64, 90, 80, '#240b47', null);
    ridge(H * 0.71, 60, 50, '#170634', 'rgba(255,79,216,0.55)');
    const hz = H * 0.74;
    x.fillStyle = '#0c0424'; x.fillRect(0, hz, W, H - hz);
    x.strokeStyle = 'rgba(255,79,216,0.28)'; x.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) { const yy = hz + Math.pow(i / 11, 2) * (H - hz); x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
    for (let i = -20; i <= 20; i++) { x.beginPath(); x.moveTo(W / 2 + i * 30, hz); x.lineTo(W / 2 + i * 160, H); x.stroke(); }
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    return c;
  }

  function renderSpike() {
    const c = mk(T * k, T * k), x = c.getContext('2d'); x.scale(k, k);
    const g = x.createLinearGradient(0, 14, 0, T);
    g.addColorStop(0, '#ffe0ea'); g.addColorStop(0.3, '#ff4d7d'); g.addColorStop(1, '#8c0c34');
    x.fillStyle = g; x.shadowColor = '#ff2e63'; x.shadowBlur = 10;
    for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(i * 20 + 2, T); x.lineTo(i * 20 + 10, 14); x.lineTo(i * 20 + 18, T); x.closePath(); x.fill(); }
    return c;
  }

  // Static solids (# and grip walls H) are baked into one layer; crumble/spring tiles are drawn live.
  function renderTiles() {
    const c = mk(W * k, H * k), x = c.getContext('2d'); x.scale(k, k);
    const at = (tx, ty) => (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS ? grid[ty][tx] : '');
    const isS = (tx, ty) => { const ch = at(tx, ty); return ch === '#' || ch === 'H'; };
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      if (!isS(tx, ty)) continue;
      let d = 0; while (isS(tx, ty - d - 1)) d++;
      const grip = at(tx, ty) === 'H';
      x.fillStyle = grip ? '#123a58' : hexMix('#2b3184', '#0b0d2c', Math.min(d, 4) / 4);
      x.fillRect(tx * T, ty * T, T + 0.5, T + 0.5);
      if (grip) {
        x.save(); x.beginPath(); x.rect(tx * T, ty * T, T, T); x.clip();
        x.strokeStyle = 'rgba(62,242,255,0.35)'; x.lineWidth = 4;
        for (let i = -T; i < T * 2; i += 14) { x.beginPath(); x.moveTo(tx * T + i, ty * T); x.lineTo(tx * T + i - T, ty * T + T); x.stroke(); }
        x.restore();
      } else if ((tx * 7 + ty * 13) % 5 === 0) { x.fillStyle = 'rgba(140,160,255,0.08)'; x.fillRect(tx * T + 12, ty * T + 16, 5, 5); }
      if (ty > 0 && !isS(tx, ty - 1)) {
        const g = x.createLinearGradient(0, ty * T, 0, ty * T + 12);
        g.addColorStop(0, 'rgba(62,242,255,0.32)'); g.addColorStop(1, 'rgba(62,242,255,0)');
        x.fillStyle = g; x.fillRect(tx * T, ty * T, T, 12);
      }
    }
    const seg = (x0, y0, x1, y1) => { x.moveTo(x0, y0); x.lineTo(x1, y1); };
    const edges = (col, w, blur, test) => {
      x.beginPath();
      for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) if (isS(tx, ty)) test(tx, ty);
      x.strokeStyle = col; x.lineWidth = w; x.shadowColor = col; x.shadowBlur = blur; x.stroke(); x.shadowBlur = 0;
    };
    edges('#5d6bff', 2, 6, (tx, ty) => {
      if (tx > 0 && !isS(tx - 1, ty)) seg(tx * T + 1, ty * T, tx * T + 1, ty * T + T);
      if (tx < COLS - 1 && !isS(tx + 1, ty)) seg(tx * T + T - 1, ty * T, tx * T + T - 1, ty * T + T);
    });
    edges('#3ef2ff', 3, 12, (tx, ty) => {
      if (at(tx, ty) !== 'H') return;
      if (!isS(tx - 1, ty)) seg(tx * T + 1.5, ty * T, tx * T + 1.5, ty * T + T);
      if (!isS(tx + 1, ty)) seg(tx * T + T - 1.5, ty * T, tx * T + T - 1.5, ty * T + T);
    });
    edges('#ff4fd8', 2.5, 10, (tx, ty) => { if (ty < ROWS - 1 && !isS(tx, ty + 1)) seg(tx * T, ty * T + T - 1, tx * T + T, ty * T + T - 1); });
    edges('#3ef2ff', 3, 14, (tx, ty) => { if (ty > 0 && !isS(tx, ty - 1)) seg(tx * T, ty * T + 1.5, tx * T + T, ty * T + 1.5); });
    return c;
  }

  // ---------- game state ----------
  let state = 'title', stateT = 0, clock = 0;
  let li = 0, L = LEVELS[0], A = LEVELS[0], grid = LEVELS[0].map.map(r => r.split(''));
  let spikes = [], portals = [], debris = [], crushers = [], parts = [], texts = [], movers = [], blocks = [], timers = [], hazards = [], bullets = [];
  let runSeed = 1, forcedVariant = -1, variantIdx = 0;
  let laser = null, riser = null, s = {}, mem = {}, grav = 1, inverted = false, winQ = null, winFrom = null;
  let deaths = store.get('deaths', 0) | 0, levelDeaths = 0, lastTaunt = -1;
  let aura = store.get('aura', 0) | 0, streak = store.get('streak', 0) | 0, lastDay = store.get('lastDay', '');
  let skin = store.get('skin', 'classic'), owned = store.get('owned', ['classic']), cleared = store.get('cleared', []), best = store.get('best', 0) | 0;
  let unlocked = clamp(store.get('unlocked', 1) | 0, 1, WORLDS.length), selWorld = clamp(store.get('selWorld', 0) | 0, 0, unlocked - 1);
  if (!SKINS[skin]) skin = 'classic';
  const toasts = [];
  let hits = [];
  const toast = text => { toasts.push({ text, t: 2.6 }); };
  const saveMeta = () => {
    store.set('aura', aura); store.set('streak', streak); store.set('lastDay', lastDay); store.set('skin', skin); store.set('owned', owned);
    store.set('cleared', cleared); store.set('best', best); store.set('unlocked', unlocked); store.set('selWorld', selWorld);
  };

  // No checkpoints: a death anywhere past a world's first sublevel restarts that world.
  function afterDeath() {
    if (subOf(li) === 0) { resetAttempt(); return; }
    state = 'continue'; stateT = 0;
  }
  function restartRun() { sfx.whoosh(); loadLevel(li - subOf(li)); }
  function worldClear() {
    const w = worldOf(li);
    state = 'worldclear'; stateT = 0; fade = 0;
    if (w + 2 > unlocked) unlocked = Math.min(WORLDS.length, w + 2);
    if (!cleared.includes('w' + w)) { cleared.push('w' + w); aura += WORLD_AURA; toast(`+${WORLD_AURA} AURA · world cleared`); }
    selWorld = Math.min(w + 1, unlocked - 1); saveMeta(); sfx.win();
  }
  function nextWorld() {
    const w = worldOf(li);
    if (w + 1 < WORLDS.length) loadLevel((w + 1) * WORLD_SIZE);
    else { state = 'end'; stateT = 0; fade = 1; say('You have trust issues now. Good.'); }
  }
  // Deterministic per (run, sublevel, attempt): the bot harness forces a variant, players get a fresh one each death.
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

  function claimDaily() {
    const d = new Date(), today = d.toISOString().slice(0, 10);
    if (lastDay === today) return;
    const yesterday = new Date(d.getTime() - 864e5).toISOString().slice(0, 10);
    streak = lastDay === yesterday ? streak + 1 : 1; lastDay = today; aura += 3;
    let msg = `Daily login: +3 AURA · streak ${streak}/7`;
    if (streak >= 7) { aura += 40; streak = 0; msg = 'WEEK STREAK. +40 AURA. Touch grass.'; }
    saveMeta(); toast(msg);
  }

  function buySkin(id) {
    const sk = SKINS[id];
    if (owned.includes(id)) { skin = id; saveMeta(); toast(`${sk.name} equipped.`); sfx.win(); return; }
    if (aura < sk.price) { toast(`Need ${sk.price - aura} more aura. Skill issue.`); sfx.die(); return; }
    aura -= sk.price; owned.push(id); skin = id; saveMeta(); toast(`${sk.name} bought. Aura -${sk.price}.`); sfx.win();
  }
  let shake = 0, flash = 0, flashCol = '255,46,99', fade = 0, cardT = 9, cardText = null, hudHidden = false;
  let runMult = 1, lagT = 0, lagShown = false, flipT = 0, darkT = 0;
  const once = new Set();
  let ghostPrev = null, ghostCur = [], ghostI = 0;
  const spikeAnim = new Map(), crumbles = new Map(), springAnim = new Map();
  const narr = { text: '', shown: 0, restoreAt: 0, blink: 3, hidden: false };
  const p = {
    x: 0, y: 0, w: 26, h: 26, vx: 0, vy: 0, onGround: false, coyote: 0, buffer: 0, face: 1, sx: 1, sy: 1, blink: 2,
    trail: [], tt: 0, ride: null, lock: 0, wc: 0, lastWall: 0,
  };
  const input = { l: false, r: false, j: false, jPressed: false };
  let touchMode = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const embers = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 10 + Math.random() * 25, ph: Math.random() * 6.28, c: Math.random() < 0.5 ? '255,79,216' : '62,242,255' }));
  const qLevel = parseInt(new URLSearchParams(location.search).get('level'), 10);
  // shortcut: ?level=N is a dev/test entry point only; a normal run always starts at level 1 (runs are continuous).
  let startLevel = clamp(qLevel ? qLevel - 1 : 0, 0, LEVELS.length - 1);

  const tileAt = (tx, ty) => (tx < 0 || tx >= COLS ? '#' : ty < 0 || ty >= ROWS ? '.' : grid[ty][tx]);
  const solid = (tx, ty) => { const c = tileAt(tx, ty); return c === '#' || c === 'H' || c === 'C' || c === 'F'; };
  const grip = (tx, ty) => tileAt(tx, ty) === 'H';
  const ghostPos = () => {
    const i = ghostI - GHOST_DELAY;
    return ghostPrev && i >= 0 && i * 2 < ghostPrev.length ? { x: ghostPrev[i * 2], y: ghostPrev[i * 2 + 1] } : null;
  };
  const view = () => {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    return {
      cx, cy, tx: Math.floor(cx / T), ty: Math.floor(cy / T), onGround: p.onGround, vx: p.vx, vy: p.vy,
      wall: p.onGround ? 0 : wallSide(0), riding: !!p.ride, movers: movers.map(m => ({ x: m.x, y: m.y, w: m.w, dir: Math.sign(m.dx) })),
      blocks: blocks.map(b => ({ x: b.x, w: b.w, top: b.y, st: b.st })),
    };
  };

  function rebuildSpikes() {
    spikes = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = grid[y][x]; if (c === '^' || c === 'v') spikes.push({ x, y, c }); }
  }
  function say(text) { narr.text = text; narr.shown = 0; narr.restoreAt = 0; }
  function narrBox() {
    let size = 24;
    ctx.font = `700 ${size}px ${FONT}`;
    while (ctx.measureText(narr.text).width > 760 && size > 14) { size--; ctx.font = `700 ${size}px ${FONT}`; }
    const bw = Math.max(360, ctx.measureText(narr.text).width + 104);
    return { x: W / 2 - bw / 2, y: 18, w: bw, h: 60 };
  }

  // API the level scripts use to troll the player.
  const G = {
    get mem() { return mem; },
    get variant() { return variantIdx; },
    get ghostActive() { return !!ghostPos(); },
    collapse(x0, x1, y0, y1) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!'#CFH'.includes(grid[y][x])) continue;
        grid[y][x] = '.';
        debris.push({ x: x * T, y: y * T, vx: (Math.random() - 0.5) * 80, vy: -Math.random() * 80, r: 0, vr: (Math.random() - 0.5) * 5, d: (x - x0) * 0.025 + (y - y0) * 0.015 });
      }
      tilesDirty = true; shake = Math.max(shake, 0.35); sfx.collapse();
    },
    spikes(x0, x1, y, c = '^') {
      for (let x = x0; x <= x1; x++) { grid[y][x] = c; spikeAnim.set(y * COLS + x, clock); }
      rebuildSpikes(); sfx.pop();
    },
    movePortal(i, tx, ty, dur = 0.45) {
      const q = portals[i];
      q.fx = q.x; q.fy = q.y; q.tx = tx * T + T / 2; q.ty = ty * T + T / 2; q.mt = 0; q.md = dur; sfx.whoosh();
    },
    portalIdle: i => portals[i].md === 0,
    addPortal(tx, ty) {
      const q = { x: tx * T + T / 2, y: ty * T + T / 2, md: 0, mt: 0, fake: false, troll: false, dead: false };
      portals.push(q); burst(q.x, q.y, 20, ['#3ef2ff', '#b26bff', '#ffffff']); sfx.whoosh();
    },
    gravity(g) { grav = g; p.onGround = false; p.coyote = 0; p.ride = null; sfx.flip(); },
    invert(v) { inverted = v; sfx.flip(); },
    crusher(cx) { const w = 90; crushers.push({ x: clamp(cx - w / 2, T, W - T - w), y: -100, w, h: 70, vy: 1200, wait: 0, landed: false }); },
    laser(speed, delay = 0.5) { laser = { x: speed > 0 ? -40 : W + 40, speed, delay }; },
    riser(speed, delay = 0.5) { riser = { y: H + 10, speed, delay }; },
    riserSpeed(v) { if (riser) riser.speed = v; },
    set(x0, x1, y, c) { for (let x = x0; x <= x1; x++) grid[y][x] = c; tilesDirty = true; rebuildSpikes(); },
    // hazard specs (tiles may be fractional): {type:'ball', x, y, len, speed, amp} pendulum from pivot (x,y);
    // {type:'saw', x0, y0, x1, y1, speed} patrols between points; {type:'cannon', x, y, dir, every, speed} fires bullets.
    hazard(h) { hazards.push(makeHazard(h)); sfx.pop(); },
    shoot(x, y, vx, vy = 0) { bullets.push({ x, y, vx, vy, r: 10 }); sfx.pop(); },
    dropBubble(wait = 0.6) { blocks.push({ ...narrBox(), kind: 'narr', vy: 0, st: 'wait', t: wait }); narr.hidden = true; },
    popup(kind, cx, wait = 0.8) {
      const d = POPUPS[kind];
      blocks.push({ kind, x: clamp(cx - d.w / 2, T, W - T - d.w), y: 18, w: d.w, h: d.h, vy: 0, st: 'wait', t: wait }); sfx.pop();
    },
    speed(m) { runMult = m; sfx.flip(); },
    size(n) { p.y += p.h - n; p.w = p.h = n; p.sx = 1.5; p.sy = 0.6; sfx.pop(); },
    lag(sec) { lagT = sec; lagShown = false; },
    flipScreen(sec) { flipT = sec; sfx.flip(); },
    dark(sec) { darkT = sec; },
    once: key => (once.has(key) ? false : (once.add(key), true)),
    back(small) {
      G.later(0.5, () => { loadLevel(li - 1); cardText = { big: 'SKILL ISSUE', small: small || `back to level ${li + 1}` }; cardT = 0; });
    },
    dropHud(wait = 0.5) {
      hudHidden = true;
      crushers.push({ x: W - 56 - 150, y: 26, w: 150, h: 46, vy: 0, wait, landed: false, label: `AURA ${aura}`, shatter: true });
    },
    later(sec, fn) { timers.push({ t: sec, fn }); },
    card(big, small) { cardText = { big, small }; cardT = 0; },
    say,
  };

  function loadLevel(i) {
    li = i; L = LEVELS[i]; levelDeaths = 0; cardT = 0; cardText = null; fade = 1; mem = {}; ghostPrev = null;
    if (i + 1 > best) { best = i + 1; saveMeta(); }
    resetAttempt(); say(A.say);
  }

  const makeHazard = h => ({ ...h, t: h.phase || 0, bx: -999, by: -999, r: h.r || (h.type === 'ball' ? 26 : h.type === 'saw' ? 22 : 0) });

  function resetAttempt() {
    const vs = L.variants || [];
    variantIdx = vs.length ? (forcedVariant >= 0 ? forcedVariant % vs.length : hash(runSeed, li, levelDeaths) % vs.length) : 0;
    A = Object.assign({}, L, vs[variantIdx] || {});
    grid = (A.map || L.map).map(r => r.split(''));
    portals = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = grid[y][x];
      if (c === 'P') { grid[y][x] = '.'; p.x = x * T + (T - p.w) / 2; p.y = (y + 1) * T - p.h; }
      else if (c === 'O') {
        grid[y][x] = '.';
        const n = portals.length;
        portals.push({ x: x * T + T / 2, y: y * T + T / 2, md: 0, mt: 0, fake: !!(A.fake && A.fake.includes(n)), troll: !!(A.troll && A.troll.includes(n)), dead: false });
      }
    }
    hazards = (A.hazards || []).map(makeHazard); bullets = [];
    movers = (A.movers || []).map(m => {
      const ax = m.x0 * T, ay = m.y * T, bx = m.x1 * T, by = (m.y1 === undefined ? m.y : m.y1) * T;
      return { ax, ay, bx, by, x: ax, y: ay, py: ay, w: m.w * T, h: 14, speed: m.speed, d: 0, dir: 1, dx: 0, dy: 0 };
    });
    Object.assign(p, { w: 26, h: 26, vx: 0, vy: 0, onGround: false, coyote: 0, buffer: 0, face: 1, sx: 1, sy: 1, trail: [], ride: null, lock: 0, wc: 0, lastWall: 0 });
    grav = 1; inverted = false; laser = null; riser = null; debris = []; crushers = []; blocks = []; timers = []; s = {};
    runMult = 1; lagT = 0; flipT = 0; darkT = 0;
    narr.hidden = false; hudHidden = false; ghostCur = []; ghostI = 0;
    spikeAnim.clear(); crumbles.clear(); springAnim.clear(); rebuildSpikes(); tilesDirty = true;
    state = 'play'; stateT = 0;
  }

  // ---------- physics ----------
  function hitBlock() {
    for (const b of blocks) if (b.st === 'rest' && p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y) return b;
    return null;
  }
  function moveX(d) {
    if (!d) return;
    p.x += d;
    const y0 = Math.floor(p.y / T), y1 = Math.floor((p.y + p.h - 0.01) / T);
    const tx = d > 0 ? Math.floor((p.x + p.w - 0.01) / T) : Math.floor(p.x / T);
    for (let ty = y0; ty <= y1; ty++) if (solid(tx, ty)) { p.x = d > 0 ? tx * T - p.w : (tx + 1) * T; p.vx = 0; break; }
    const b = hitBlock();
    if (b) { p.x = d > 0 ? b.x - p.w : b.x + b.w; p.vx = 0; }
  }
  function moveY(d) {
    if (!d) return;
    p.y += d;
    const x0 = Math.floor(p.x / T), x1 = Math.floor((p.x + p.w - 0.01) / T);
    const ty = d > 0 ? Math.floor((p.y + p.h - 0.01) / T) : Math.floor(p.y / T);
    const bl = solid(x0, ty), br = solid(x1, ty);
    if (bl || br) {
      const head = d * grav < 0;
      // corner correction: slide past a ceiling corner that only clips a few pixels
      if (head && bl && !br && (x0 + 1) * T - p.x <= 7) p.x = (x0 + 1) * T;
      else if (head && br && !bl && p.x + p.w - x1 * T <= 7) p.x = x1 * T - p.w;
      else if (d > 0) { p.y = ty * T - p.h; p.vy = 0; if (grav > 0) p.onGround = true; }
      else { p.y = (ty + 1) * T; p.vy = 0; if (grav < 0) p.onGround = true; }
    }
    const b = hitBlock();
    if (b) {
      if (d > 0) { p.y = b.y - p.h; p.vy = 0; if (grav > 0) p.onGround = true; }
      else { p.y = b.y + b.h; p.vy = 0; if (grav < 0) p.onGround = true; }
    }
  }
  function wallSide(dir) {
    const y0 = Math.floor((p.y + 2) / T), y1 = Math.floor((p.y + p.h - 2) / T);
    const lx = Math.floor((p.x - 1) / T), rx = Math.floor((p.x + p.w + 1) / T);
    let l = false, r = false;
    for (let ty = y0; ty <= y1; ty++) { if (grip(lx, ty)) l = true; if (grip(rx, ty)) r = true; }
    return l && r ? (dir || 1) : r ? 1 : l ? -1 : 0;
  }
  function moveMover(m, dt) {
    const len = Math.hypot(m.bx - m.ax, m.by - m.ay) || 1;
    m.d += m.speed * dt * m.dir;
    if (m.d >= len) { m.d = len; m.dir = -1; } else if (m.d <= 0) { m.d = 0; m.dir = 1; }
    const nx = lerp(m.ax, m.bx, m.d / len), ny = lerp(m.ay, m.by, m.d / len);
    m.dx = nx - m.x; m.dy = ny - m.y; m.py = m.y; m.x = nx; m.y = ny;
  }

  function updatePlay(dt) {
    if (window.__tiBot) window.__tiBot(view(), input, s);
    for (const m of movers) moveMover(m, dt);
    if (p.ride) { moveX(p.ride.dx); p.y = p.ride.y - p.h; }
    let dir = (input.r ? 1 : 0) - (input.l ? 1 : 0);
    if (inverted) dir = -dir;
    p.buffer = input.jPressed ? PH.buffer : Math.max(0, p.buffer - dt);
    if (p.lock > 0) p.lock -= dt;
    else {
      const target = dir * PH.run * runMult, acc = (p.onGround ? PH.accG : PH.accA) * dt;
      p.vx = p.vx < target ? Math.min(target, p.vx + acc) : Math.max(target, p.vx - acc);
      if (dir) p.face = dir;
    }
    const wall = p.onGround ? 0 : wallSide(dir);
    if (wall) { p.wc = PH.wallCoyote; p.lastWall = wall; } else p.wc = Math.max(0, p.wc - dt);
    p.coyote = p.onGround ? PH.coyote : Math.max(0, p.coyote - dt);
    if (p.buffer > 0 && (p.coyote > 0 || p.wc > 0)) {
      if (p.coyote > 0) { p.vy = -PH.jv * grav; sfx.jump(); }
      else { p.vy = -PH.wjy * grav; p.vx = -p.lastWall * PH.wjx; p.lock = PH.wjLock; p.face = -p.lastWall; sfx.wall(); }
      p.buffer = 0; p.coyote = 0; p.wc = 0; p.onGround = false; p.ride = null; p.sx = 0.72; p.sy = 1.32;
      puff(p.x + p.w / 2, grav > 0 ? p.y + p.h : p.y, 5);
      if (A.onJump) A.onJump(s, view(), G);
    }
    const falling = p.vy * grav;
    const gm = falling < 0 && !input.j ? PH.cut : input.j && Math.abs(p.vy) < PH.hangV ? PH.hang : 1;
    p.vy += PH.g * grav * gm * dt;
    if (wall && dir === wall && p.vy * grav > PH.slide) p.vy = PH.slide * grav;
    if (p.vy * grav > PH.maxFall) p.vy = PH.maxFall * grav;
    const was = p.onGround, impact = Math.abs(p.vy), prevBottom = p.y + p.h;
    moveX(p.vx * dt);
    p.onGround = false;
    moveY(p.vy * dt);
    p.ride = null;
    if (grav > 0 && p.vy >= 0 && !p.onGround) {
      for (const m of movers) {
        if (p.x + p.w > m.x + 2 && p.x < m.x + m.w - 2 && prevBottom <= m.py + 1 && p.y + p.h >= m.y) {
          p.y = m.y - p.h; p.vy = 0; p.onGround = true; p.ride = m; break;
        }
      }
    }
    if (p.onGround && !was && impact > 350) { p.sx = 1.3; p.sy = 0.72; sfx.land(); puff(p.x + p.w / 2, grav > 0 ? p.y + p.h : p.y, 4); }
    if (p.onGround && !p.ride) {
      const fy = grav > 0 ? Math.floor((p.y + p.h + 1) / T) : Math.floor((p.y - 1) / T);
      for (let tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 0.01) / T); tx++) {
        const key = fy * COLS + tx, c = tileAt(tx, fy);
        if ((c === 'C' || c === 'F') && !crumbles.has(key)) { crumbles.set(key, { t: 0, gone: false, noReturn: c === 'F' }); sfx.crack(); }
      }
    }
    springs();
    if ((p.tt += dt) > 0.025) {
      p.tt = 0;
      if (Math.abs(p.vx) > 40 || !p.onGround) { p.trail.push({ x: p.x + p.w / 2, y: p.y + p.h / 2 }); if (p.trail.length > 7) p.trail.shift(); }
      else if (p.trail.length) p.trail.shift();
    }
    if (A.ghost) { ghostCur.push(Math.round(p.x), Math.round(p.y)); ghostI++; }
    if (A.tick) A.tick(s, view(), G, dt);
    checkHazards();
  }

  function springs() {
    const x0 = Math.floor(p.x / T), x1 = Math.floor((p.x + p.w - 0.01) / T), y0 = Math.floor(p.y / T), y1 = Math.floor((p.y + p.h - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tileAt(tx, ty) !== 'S' || p.vy * grav < 0) continue;
      const sx = tx * T, sy = ty * T;
      if (p.x + p.w > sx + 4 && p.x < sx + T - 4 && p.y + p.h > sy + T - 16 && p.y < sy + T) {
        p.vy = -PH.spring * grav; p.onGround = false; p.coyote = 0; p.ride = null; p.sx = 0.7; p.sy = 1.4;
        springAnim.set(ty * COLS + tx, clock); sfx.spring();
        return;
      }
    }
  }

  function updateFx(dt) {
    for (let i = timers.length - 1; i >= 0; i--) { if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      if ((d.d -= dt) > 0) continue;
      d.vy += PH.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt;
      if (d.y > H + 80) debris.splice(i, 1);
    }
    for (const [key, c] of crumbles) {
      c.t += dt;
      const tx = key % COLS, ty = (key - tx) / COLS;
      if (!c.gone && c.t >= PH.crumble) {
        c.gone = true; grid[ty][tx] = '.';
        debris.push({ x: tx * T, y: ty * T, vx: 0, vy: 0, r: 0, vr: (Math.random() - 0.5) * 4, d: 0, crumble: true, fall: c.noReturn });
        if (c.noReturn) { crumbles.delete(key); sfx.collapse(); }
      } else if (c.gone && c.t >= PH.crumble + PH.crumbleBack) {
        const sx = tx * T, sy = ty * T;
        if (!(p.x < sx + T && p.x + p.w > sx && p.y < sy + T && p.y + p.h > sy)) { grid[ty][tx] = 'C'; crumbles.delete(key); }
      }
    }
    for (let i = crushers.length - 1; i >= 0; i--) {
      const c = crushers[i];
      if (c.wait > 0) { c.wait -= dt; continue; }
      if (c.landed) continue;
      c.vy += 5000 * dt; c.y += c.vy * dt;
      const ty = Math.floor((c.y + c.h) / T);
      let hitGround = false;
      for (let tx = Math.floor(c.x / T); tx <= Math.floor((c.x + c.w - 1) / T); tx++) if (ty >= 0 && ty < ROWS && solid(tx, ty)) hitGround = true;
      if (hitGround) {
        c.y = ty * T - c.h; shake = Math.max(shake, 0.6); sfx.slam(); buzz(30);
        if (c.shatter) { burst(c.x + c.w / 2, c.y + c.h, 30, ['#ff6b9d', '#ff2e63', '#ffffff']); crushers.splice(i, 1); continue; }
        c.landed = true;
      }
      if (c.y > H + 200) c.landed = true;
    }
    for (const b of blocks) {
      if (b.st === 'wait') { if ((b.t -= dt) <= 0) b.st = 'fall'; continue; }
      if (b.st !== 'fall') continue;
      b.vy += 3000 * dt; b.y += b.vy * dt;
      const ty = Math.floor((b.y + b.h) / T);
      let hitGround = false;
      for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 1) / T); tx++) if (ty >= 0 && ty < ROWS && solid(tx, ty)) hitGround = true;
      if (hitGround) { b.y = ty * T - b.h; b.st = 'rest'; shake = Math.max(shake, 0.7); sfx.slam(); buzz(40); }
    }
    if (laser) { if (laser.delay > 0) laser.delay -= dt; else laser.x += laser.speed * dt; }
    if (riser) { if (riser.delay > 0) riser.delay -= dt; else riser.y -= riser.speed * dt; }
    for (const h of hazards) {
      h.t += dt;
      if (h.type === 'ball') { const a = (h.amp || 1.1) * Math.sin(h.t * h.speed); h.bx = h.x * T + Math.sin(a) * h.len; h.by = h.y * T + Math.cos(a) * h.len; }
      else if (h.type === 'saw') { const u = (1 - Math.cos(h.t * h.speed)) / 2; h.bx = lerp(h.x0 * T, h.x1 * T, u); h.by = lerp(h.y0 * T, h.y1 * T, u); }
      else if (h.type === 'cannon') {
        const every = h.every || 1.5;
        if (h.t >= every) { h.t -= every; bullets.push({ x: (h.x + 0.5) * T + (h.dir || 1) * 24, y: (h.y + 0.5) * T, vx: (h.dir || 1) * (h.speed || 420), vy: 0, r: 10 }); sfx.pop(); }
      }
    }
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20 || solid(Math.floor(b.x / T), Math.floor(b.y / T))) { burst(b.x, b.y, 6, ['#ff6b9d', '#ffffff']); bullets.splice(i, 1); }
    }
    for (const q of portals) {
      if (q.md <= 0) continue;
      q.mt += dt;
      const e = ease(Math.min(1, q.mt / q.md));
      q.x = lerp(q.fx, q.tx, e); q.y = lerp(q.fy, q.ty, e);
      if (q.mt >= q.md) q.md = 0;
    }
  }

  function checkHazards() {
    if (p.y > H + 60 || p.y + p.h < -60) return die();
    const ax = p.x + 3, ay = p.y + 3, bx = p.x + p.w - 3, by = p.y + p.h - 3;
    const hit = (x0, y0, x1, y1) => bx > x0 && ax < x1 && by > y0 && ay < y1;
    const circle = (cx, cy, r) => { const dx = cx - clamp(cx, ax, bx), dy = cy - clamp(cy, ay, by); return dx * dx + dy * dy < r * r; };
    for (const h of hazards) if (h.r && circle(h.bx, h.by, h.r)) return die();
    for (const b of bullets) if (circle(b.x, b.y, b.r)) return die();
    for (const sp of spikes) {
      const sx = sp.x * T, sy = sp.y * T;
      if (sp.c === '^' ? hit(sx + 5, sy + 18, sx + 35, sy + 40) : hit(sx + 5, sy, sx + 35, sy + 22)) return die();
    }
    for (const c of crushers) if (c.wait <= 0 && hit(c.x, c.y, c.x + c.w, c.y + c.h)) return die();
    for (const b of blocks) if (b.st === 'fall' && hit(b.x, b.y, b.x + b.w, b.y + b.h)) return die();
    if (laser && laser.delay <= 0 && (laser.speed > 0 ? p.x < laser.x : p.x + p.w > laser.x)) return die();
    if (riser && p.y + p.h - 4 > riser.y) return die();
    const gp = ghostPos();
    if (gp && hit(gp.x + 5, gp.y + 5, gp.x + p.w - 5, gp.y + p.h - 5)) return die();
    for (const q of portals) {
      if (q.md > 0 || q.dead) continue;
      const dx = q.x - (p.x + p.w / 2), dy = q.y - (p.y + p.h / 2);
      if (dx * dx + dy * dy >= 26 * 26) continue;
      if (q.troll) {
        q.dead = true; burst(q.x, q.y, 30, ['#3ef2ff', '#b26bff', '#ffffff']); sfx.win(); flash = 0.8; flashCol = '255,255,255';
        if (A.onTroll) A.onTroll(s, view(), G);
        continue;
      }
      if (q.fake) {
        q.dead = true; texts.push({ t: 'FAKE!', x: q.x, y: q.y - 40, life: 1.2 });
        burst(q.x, q.y, 30, ['#ff2e63', '#ff8fab', '#ffffff']);
        return die();
      }
      return win(q);
    }
  }

  function die() {
    state = 'dead'; stateT = 0;
    deaths++; levelDeaths++; store.set('deaths', deaths);
    aura--; saveMeta();
    if (A.ghost) ghostPrev = ghostCur;
    burst(p.x + p.w / 2, p.y + p.h / 2, 34, ['#ffd23f', '#ffb703', '#fff3a3', '#ff6b9d']);
    shake = 0.7; flash = 1; flashCol = '255,46,99'; sfx.die(); buzz(45);
    let line;
    if (levelDeaths === 1 && A.taunt) line = A.taunt;
    else if (deaths % 7 === 0) line = `Death #${deaths}. Still trusting me?`;
    else { let i; do i = Math.floor(Math.random() * TAUNTS.length); while (i === lastTaunt); lastTaunt = i; line = TAUNTS[i]; }
    say(line); narr.hidden = false; narr.restoreAt = clock + 2.0;
  }

  function win(q) {
    state = 'win'; stateT = 0; winQ = q; winFrom = { x: p.x + p.w / 2, y: p.y + p.h / 2 };
    sfx.win(); flash = 0.8; flashCol = '255,255,255';
    if (!cleared.includes(li)) {
      const gain = SUB_AURA + (levelDeaths === 0 ? 1 : 0);
      cleared.push(li); aura += gain; saveMeta();
      toast(`+${gain} AURA${levelDeaths === 0 ? ' · deathless' : ''}`);
    }
    burst(q.x, q.y, 24, ['#3ef2ff', '#b26bff', '#ffffff']);
  }

  // ---------- particles & narrator ----------
  function burst(x, y, n, cols) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 150 + Math.random() * 450, life = 0.5 + Math.random() * 0.5;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150, life, max: life, sz: 3 + Math.random() * 5, col: cols[i % cols.length], g: 1400 });
    }
  }
  function puff(x, y, n) {
    for (let i = 0; i < n; i++) {
      const life = 0.3 + Math.random() * 0.3;
      parts.push({ x: x + (Math.random() - 0.5) * 20, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 60 * grav, life, max: life, sz: 3 + Math.random() * 3, col: '#c9b8ff', g: 0 });
    }
  }
  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      if ((q.life -= dt) <= 0) { parts.splice(i, 1); continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - Math.min(1, dt * 1.5);
    }
    for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; if ((t.life -= dt) <= 0) texts.splice(i, 1); else t.y -= 40 * dt; }
  }
  function updateNarr(dt) {
    if (narr.restoreAt && clock >= narr.restoreAt && state === 'play') say(A.say);
    const before = Math.floor(narr.shown);
    narr.shown = Math.min(narr.text.length, narr.shown + dt * 45);
    const now = Math.floor(narr.shown);
    if (now > before && now % 2 === 0 && narr.text[now - 1] !== ' ') sfx.tick();
  }

  function update(dt) {
    clock += dt; stateT += dt; cardT += dt;
    shake = Math.max(0, shake - dt * 1.8); flash = Math.max(0, flash - dt * 2.8);
    flipT = Math.max(0, flipT - dt); darkT = Math.max(0, darkT - dt);
    p.sx += (1 - p.sx) * Math.min(1, dt * 12); p.sy += (1 - p.sy) * Math.min(1, dt * 12);
    if ((p.blink -= dt) < 0) p.blink = 2 + Math.random() * 3;
    if ((narr.blink -= dt) < 0) narr.blink = 2.5 + Math.random() * 3;
    updateNarr(dt); updateParts(dt);
    for (let i = toasts.length - 1; i >= 0; i--) if ((toasts[i].t -= dt) <= 0) toasts.splice(i, 1);
    for (const e of embers) { e.y -= e.v * dt; e.ph += dt; if (e.y < -10) { e.y = H + 10; e.x = Math.random() * W; } }
    if (state === 'play') { updatePlay(dt); if (state === 'play' || state === 'dead') updateFx(dt); }
    else if (state === 'dead') { updateFx(dt); if (stateT > 0.6) afterDeath(); }
    else if (state === 'win') {
      updateFx(dt);
      fade = clamp((stateT - 0.55) / 0.3, 0, 1);
      if (stateT > 0.9) {
        if (subOf(li) < WORLD_SIZE - 1 && li + 1 < LEVELS.length) loadLevel(li + 1);
        else worldClear();
      }
    }
    if (state !== 'win') fade = Math.max(0, fade - dt * 3);
    input.jPressed = false;
  }

  // ---------- rendering ----------
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const inMenu = state === 'title' || state === 'end';
    const par = inMenu ? Math.sin(clock * 0.3) * 6 : -((p.x + p.w / 2) - W / 2) / (W / 2) * 8;
    ctx.drawImage(bgLayer, (cvs.width - W * kb) / 2 + par * dpr, (cvs.height - H * kb) / 2);
    const shx = shake > 0 ? (Math.random() * 2 - 1) * shake * 10 : 0, shy = shake > 0 ? (Math.random() * 2 - 1) * shake * 10 : 0;
    ctx.setTransform(k, 0, 0, k, ox + shx * k, oy + shy * k);
    if (flipT > 0) { ctx.translate(W / 2, H / 2); ctx.rotate(Math.PI); ctx.translate(-W / 2, -H / 2); }
    drawEmbers();
    hits = [];
    if (state === 'title') drawTitle();
    else if (state === 'shop') drawShop();
    else if (state === 'end') drawEnd();
    else if (state === 'continue') { drawWorld(); drawContinue(); }
    else if (state === 'worldclear') { drawWorld(); drawWorldClear(); }
    else drawWorld();
    drawToasts();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawTouch();
    if (flash > 0) { ctx.fillStyle = `rgba(${flashCol},${flash * 0.28})`; ctx.fillRect(0, 0, cvs.width, cvs.height); }
    if (fade > 0) { ctx.fillStyle = `rgba(7,2,26,${fade})`; ctx.fillRect(0, 0, cvs.width, cvs.height); }
    if (sh > sw * 1.1) {
      ctx.fillStyle = 'rgba(7,2,26,0.94)'; ctx.fillRect(0, 0, cvs.width, cvs.height);
      ctx.fillStyle = '#e9fdff'; ctx.font = `800 ${22 * dpr}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Rotate your phone ↻', cvs.width / 2, cvs.height / 2);
    }
  }

  function drawEmbers() {
    for (const e of embers) {
      ctx.fillStyle = `rgba(${e.c},${0.25 + 0.25 * Math.sin(e.ph * 2)})`;
      ctx.fillRect(e.x + Math.sin(e.ph) * 12, e.y, 3, 3);
    }
  }

  function drawWorld() {
    if (tilesDirty) { tileLayer = renderTiles(); tilesDirty = false; }
    ctx.drawImage(tileLayer, 0, 0, W, H);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const c = grid[ty][tx];
      if (c === 'C' || c === 'F') drawCrumble(tx, ty, c === 'F');
      else if (c === 'S') drawSpring(tx, ty);
    }
    drawHazards();
    for (const sp of spikes) {
      const a = spikeAnim.get(sp.y * COLS + sp.x), rise = a === undefined ? 1 : clamp((clock - a) / 0.09, 0, 1);
      if (sp.c === '^') ctx.drawImage(spikeSprite, sp.x * T, sp.y * T + (1 - rise) * 26, T, T);
      else { ctx.save(); ctx.translate(sp.x * T, sp.y * T + T); ctx.scale(1, -1); ctx.drawImage(spikeSprite, 0, (1 - rise) * 26, T, T); ctx.restore(); }
    }
    for (const m of movers) drawMover(m);
    for (const d of debris) drawDebris(d);
    for (const b of blocks) {
      const jx = b.st === 'wait' ? (Math.random() - 0.5) * 6 : 0;
      if (b.kind === 'narr') drawBubble(b.x + jx, b.y, b.w, b.h); else drawPopup(b, jx);
    }
    for (const c of crushers) drawCrusher(c);
    for (const q of portals) if (!q.dead) drawPortal(q);
    const gp = ghostPos();
    if (gp && state === 'play') drawGhost(gp.x + p.w / 2, gp.y + p.h / 2);
    if (state === 'play') { drawTrail(); drawPlayer(p.x + p.w / 2, p.y + p.h / 2, 1, 0); }
    else if (state === 'win') { const e = ease(Math.min(1, stateT / 0.45)); drawPlayer(lerp(winFrom.x, winQ.x, e), lerp(winFrom.y, winQ.y, e), 1 - e, e * 6); }
    drawParts();
    if (riser) drawRiser();
    if (laser) drawLaser();
    if (darkT > 0) {
      const px = p.x + p.w / 2, py = p.y + p.h / 2, g = ctx.createRadialGradient(px, py, 80, px, py, 190);
      g.addColorStop(0, 'rgba(5,2,15,0)'); g.addColorStop(1, 'rgba(5,2,15,0.985)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    drawTexts();
    if (!narr.hidden) { const b = narrBox(); drawBubble(b.x, b.y, b.w, b.h); }
    drawHud(); drawCard();
  }

  function drawPlayer(cx, cy, sc, rot, sk = SKINS[skin]) {
    if (sc <= 0.02) return;
    const w = p.w * p.sx * sc, h = p.h * p.sy * sc, foot = p.h * sc / 2;
    ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot); if (grav < 0) ctx.scale(1, -1);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45;
    ctx.drawImage(glowGold, -48 * sc, -48 * sc, 96 * sc, 96 * sc);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, foot - h, 0, foot);
    g.addColorStop(0, sk.c[0]); g.addColorStop(0.45, sk.c[1]); g.addColorStop(1, sk.c[2]);
    rr(ctx, -w / 2, foot - h, w, h, 7 * sc); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2 * sc; ctx.strokeStyle = sk.line; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; rr(ctx, -w / 2 + 4 * sc, foot - h + 3 * sc, w * 0.38, 4 * sc, 2 * sc); ctx.fill();
    const ey = foot - h * 0.56, look = p.face * 2.6 * sc, ly = clamp(p.vy * grav / 450, -2, 2) * sc, shut = p.blink < 0.12;
    for (const ex of [-5.5, 5.5]) {
      const x = ex * sc * p.sx + look * 0.5;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, ey, 4.3 * sc, (shut ? 0.9 : 5.2) * sc, 0, 0, Math.PI * 2); ctx.fill();
      if (!shut) { ctx.fillStyle = '#1a0838'; ctx.beginPath(); ctx.arc(x + look * 0.45, ey + ly, 2.3 * sc, 0, Math.PI * 2); ctx.fill(); }
    }
    const top = foot - h;
    if (sk.acc === 'shades') { ctx.fillStyle = '#0b0b0b'; rr(ctx, -11.5 * sc, ey - 4.5 * sc, 23 * sc, 7 * sc, 2 * sc); ctx.fill(); }
    else if (sk.acc === 'crown') {
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-9 * sc, top + 1); ctx.lineTo(-9 * sc, top - 8 * sc); ctx.lineTo(-4.5 * sc, top - 3 * sc);
      ctx.lineTo(0, top - 11 * sc); ctx.lineTo(4.5 * sc, top - 3 * sc); ctx.lineTo(9 * sc, top - 8 * sc); ctx.lineTo(9 * sc, top + 1); ctx.fill();
    } else if (sk.acc === 'halo') {
      ctx.strokeStyle = '#fff3a3'; ctx.lineWidth = 2.5 * sc; ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.ellipse(0, top - 7 * sc, 11 * sc, 3.5 * sc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function button(x, y, w, h, label, fn, primary) {
    rr(ctx, x, y, w, h, 14); ctx.fillStyle = primary ? 'rgba(62,242,255,0.18)' : 'rgba(255,255,255,0.07)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = primary ? '#3ef2ff' : 'rgba(255,255,255,0.35)'; ctx.stroke();
    ctx.font = `800 ${Math.min(26, h * 0.5)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = primary ? '#e9fdff' : 'rgba(244,236,255,0.85)'; ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    hits.push({ x, y, w, h, fn });
  }

  function drawToasts() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 22px ${FONT}`;
    toasts.forEach((t, i) => {
      const a = Math.min(1, t.t), y = 110 + i * 46, w = ctx.measureText(t.text).width + 40;
      ctx.globalAlpha = a; rr(ctx, W / 2 - w / 2, y - 19, w, 38, 19); ctx.fillStyle = 'rgba(12,4,34,0.85)'; ctx.fill();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff3a3'; ctx.fillText(t.text, W / 2, y + 1);
    });
    ctx.globalAlpha = 1;
  }

  function drawContinue() {
    ctx.fillStyle = 'rgba(7,2,26,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.font = `900 76px ${FONT}`; ctx.shadowColor = '#ff2e63'; ctx.shadowBlur = 26; ctx.fillStyle = '#ffe9fb'; ctx.fillText('SKILL ISSUE', W / 2, 250); ctx.restore();
    ctx.font = `600 24px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.8)';
    ctx.fillText(`World ${worldOf(li) + 1} · you reached ${subOf(li) + 1}/${WORLD_SIZE} · ☠ ${deaths} · AURA ${aura}`, W / 2, 318);
    ctx.font = `italic 600 20px ${FONT}`; ctx.fillStyle = '#ff6b9d'; ctx.fillText('No checkpoints. The level will be different next time. Cry.', W / 2, 356);
    button(W / 2 - 170, 400, 340, 64, 'RESTART WORLD', restartRun, true);
    if (!touchMode) { ctx.font = `600 16px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.5)'; ctx.fillText('ENTER / SPACE', W / 2, 490); }
  }

  function drawWorldClear() {
    ctx.fillStyle = 'rgba(7,2,26,0.78)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = worldOf(li), last = w + 1 >= WORLDS.length;
    ctx.save(); ctx.font = `900 72px ${FONT}`; ctx.shadowColor = '#3ef2ff'; ctx.shadowBlur = 28; ctx.fillStyle = '#e9fdff'; ctx.fillText(`WORLD ${w + 1} CLEARED`, W / 2, 230); ctx.restore();
    ctx.font = `italic 600 26px ${FONT}`; ctx.fillStyle = '#ffb3f0'; ctx.fillText(`“${WORLDS[w].name}” · ☠ ${deaths} · AURA ${aura}`, W / 2, 300);
    if (stateT > 0.8) button(W / 2 - 170, 390, 340, 64, last ? 'THE END?' : `WORLD ${w + 2}: ${WORLDS[w + 1].name.toUpperCase()}`, nextWorld, true);
  }

  function drawShop() {
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.save(); ctx.font = `900 46px ${FONT}`; ctx.shadowColor = '#ff2fd0'; ctx.shadowBlur = 20; ctx.fillStyle = '#ffe9fb'; ctx.fillText('SHOP', 70, 58); ctx.restore();
    ctx.textAlign = 'right'; ctx.font = `800 26px ${FONT}`; ctx.fillStyle = aura < 0 ? '#ff2e63' : '#ff6b9d'; ctx.fillText(`AURA ${aura}`, W - 70, 58);
    const ids = Object.keys(SKINS), cw = 270, ch = 225, gap = 20, x0 = (W - (4 * cw + 3 * gap)) / 2;
    ids.forEach((id, n) => {
      const sk = SKINS[id], x = x0 + (n % 4) * (cw + gap), y = 100 + Math.floor(n / 4) * (ch + gap);
      const isOn = id === skin, has = owned.includes(id);
      rr(ctx, x, y, cw, ch, 16); ctx.fillStyle = 'rgba(12,4,34,0.72)'; ctx.fill();
      ctx.lineWidth = isOn ? 3 : 2; ctx.strokeStyle = isOn ? '#3ef2ff' : has ? 'rgba(178,107,255,0.8)' : 'rgba(255,255,255,0.18)'; ctx.stroke();
      drawPlayer(x + cw / 2, y + 92, 2.2, 0, sk);
      ctx.textAlign = 'center'; ctx.font = `800 22px ${FONT}`; ctx.fillStyle = '#f4ecff'; ctx.fillText(sk.name, x + cw / 2, y + 165);
      ctx.font = `700 18px ${FONT}`; ctx.fillStyle = isOn ? '#3ef2ff' : has ? '#b26bff' : aura >= sk.price ? '#ffd23f' : 'rgba(255,255,255,0.45)';
      ctx.fillText(isOn ? 'EQUIPPED' : has ? 'tap to equip' : `${sk.price} AURA`, x + cw / 2, y + 196);
      hits.push({ x, y, w: cw, h: ch, fn: () => buySkin(id) });
    });
    button(70, 600, 180, 54, '← BACK', () => { state = 'title'; stateT = 0; }, false);
    button(W - 70 - 420, 600, 420, 54, '+500 AURA · ₹79', () => { toast('In-app purchases: coming soon (Play Billing).'); }, true);
    ctx.font = `600 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(244,236,255,0.5)';
    ctx.fillText('Earn aura: +10 per first clear, +5 clean clear, +3 daily, +40 week streak. −1 per death.', W / 2, 685);
  }

  function drawGhost(cx, cy) {
    ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = 0.6;
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowViolet, -50, -50, 100, 100); ctx.globalCompositeOperation = 'source-over';
    rr(ctx, -13, -13, 26, 26, 7); ctx.fillStyle = 'rgba(178,107,255,0.75)'; ctx.fill();
    ctx.strokeStyle = '#e6d4ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#1a0838'; ctx.lineWidth = 2.2;
    for (const ex of [-5.5, 5.5]) { ctx.beginPath(); ctx.moveTo(ex - 3, -4); ctx.lineTo(ex + 3, 2); ctx.moveTo(ex + 3, -4); ctx.lineTo(ex - 3, 2); ctx.stroke(); }
    ctx.restore();
  }

  function drawTrail() {
    const n = p.trail.length;
    for (let i = 0; i < n; i++) {
      const t = p.trail[i], sz = p.w * (0.5 + 0.4 * i / n);
      ctx.fillStyle = `rgba(255,210,63,${((i + 1) / n) * 0.22})`; rr(ctx, t.x - sz / 2, t.y - sz / 2, sz, sz, 5); ctx.fill();
    }
  }

  function drawPortal(q) {
    ctx.save(); ctx.translate(q.x, q.y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.75 + Math.sin(clock * 4) * 0.15; ctx.drawImage(glowCyan, -75, -75, 150, 150); ctx.globalAlpha = 1;
    const cols = ['#3ef2ff', '#b26bff', '#ffffff'];
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.rotate(clock * (1.4 + i * 0.8) * (i % 2 ? -1 : 1));
      ctx.strokeStyle = cols[i]; ctx.lineWidth = 3.2 - i * 0.7;
      ctx.beginPath(); ctx.ellipse(0, 0, 20 - i * 4.5, 28 - i * 6, 0, 0.3, Math.PI * 2 - 0.5); ctx.stroke();
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#05010f'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawHazards() {
    for (const h of hazards) {
      if (h.type === 'ball') {
        const px = h.x * T, py = h.y * T;
        ctx.strokeStyle = '#9d8bc7'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(h.bx, h.by); ctx.stroke();
        ctx.fillStyle = '#c9b8ff'; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.arc(lerp(px, h.bx, i / 6), lerp(py, h.by, i / 6), 3, 0, Math.PI * 2); ctx.fill(); }
        ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(clock * 2);
        ctx.fillStyle = '#ff2e63'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.25) * 18, Math.sin(a - 0.25) * 18); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a + 0.25) * 18, Math.sin(a + 0.25) * 18); ctx.fill(); }
        const g = ctx.createRadialGradient(-6, -6, 2, 0, 0, 20); g.addColorStop(0, '#5a4a7a'); g.addColorStop(1, '#14082a');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      } else if (h.type === 'saw') {
        ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(clock * 9);
        ctx.fillStyle = '#ff2e63'; ctx.shadowColor = '#ff2e63'; ctx.shadowBlur = 12;
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.2) * 15, Math.sin(a - 0.2) * 15); ctx.lineTo(Math.cos(a + 0.12) * 25, Math.sin(a + 0.12) * 25); ctx.lineTo(Math.cos(a + 0.35) * 15, Math.sin(a + 0.35) * 15); ctx.fill(); }
        ctx.shadowBlur = 0; ctx.fillStyle = '#ffd0d8'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8c0c34'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (h.type === 'cannon') {
        const x = h.x * T, y = h.y * T, d = h.dir || 1;
        rr(ctx, x + 4, y + 6, T - 8, T - 8, 6); ctx.fillStyle = '#2a0f45'; ctx.fill(); ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#12052e'; ctx.fillRect(d > 0 ? x + T - 12 : x - 8, y + T / 2 - 7, 20, 14);
        const f = clamp(1 - (h.t % (h.every || 1.5)) * 5, 0, 1);
        if (f > 0) { ctx.globalAlpha = f; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x + T / 2 + d * 26, y + T / 2, 10 * f, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      }
    }
    for (const b of bullets) {
      ctx.fillStyle = 'rgba(255,107,157,0.35)'; ctx.beginPath(); ctx.arc(b.x - Math.sign(b.vx) * 12, b.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff6b9d'; ctx.shadowColor = '#ff2e63'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x - 3, b.y - 3, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawCrumble(tx, ty, falls) {
    const c = crumbles.get(ty * COLS + tx), jit = c && !c.gone ? (Math.random() - 0.5) * 4 * (1 + c.t * 6) : 0;
    const x = tx * T + jit, y = ty * T;
    rr(ctx, x + 1, y + 1, T - 2, T - 2, 5); ctx.fillStyle = falls ? '#4a1a2a' : '#3d2156'; ctx.fill();
    ctx.strokeStyle = falls ? '#ff6b6b' : '#ffb347'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 8, y + 6); ctx.lineTo(x + 18, y + 18); ctx.lineTo(x + 12, y + 30); ctx.moveTo(x + 18, y + 18); ctx.lineTo(x + 32, y + 22);
    ctx.strokeStyle = 'rgba(255,179,71,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function drawSpring(tx, ty) {
    const a = springAnim.get(ty * COLS + tx), sq = a === undefined ? 0 : Math.max(0, 1 - (clock - a) / 0.25);
    const x = tx * T, base = ty * T + T, top = base - 16 + sq * 8;
    ctx.fillStyle = '#1b4d3e'; ctx.fillRect(x + 4, base - 4, T - 8, 4);
    ctx.strokeStyle = '#7cffb2'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 4; i++) { const yy = lerp(base - 4, top + 4, i / 4); ctx.lineTo(x + (i % 2 ? 12 : 28), yy); }
    ctx.stroke();
    ctx.shadowColor = '#4dffa0'; ctx.shadowBlur = 12; ctx.fillStyle = '#4dffa0'; rr(ctx, x + 3, top, T - 6, 6, 3); ctx.fill(); ctx.shadowBlur = 0;
  }

  function drawMover(m) {
    const g = ctx.createLinearGradient(0, m.y, 0, m.y + m.h);
    g.addColorStop(0, '#8f6bff'); g.addColorStop(1, '#2b1680');
    rr(ctx, m.x, m.y, m.w, m.h, 5); ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = '#c9a6ff'; ctx.shadowBlur = 10; ctx.fillStyle = '#e2d4ff'; ctx.fillRect(m.x + 4, m.y, m.w - 8, 2.5); ctx.shadowBlur = 0;
  }

  function drawDebris(d) {
    ctx.save(); ctx.translate(d.x + T / 2, d.y + T / 2); ctx.rotate(d.r);
    ctx.fillStyle = d.fall ? '#4a1a2a' : d.crumble ? '#3d2156' : '#232a6e'; ctx.fillRect(-T / 2, -T / 2, T, T);
    ctx.fillStyle = d.fall ? '#ff6b6b' : d.crumble ? '#ffb347' : '#3ef2ff'; ctx.fillRect(-T / 2, -T / 2, T, 3);
    ctx.restore();
  }

  function drawCrusher(c) {
    const jx = c.wait > 0 ? (Math.random() - 0.5) * 5 : 0, x = c.x + jx;
    if (c.label) {
      rr(ctx, x, c.y, c.w, c.h, 12); ctx.fillStyle = 'rgba(60,8,30,0.92)'; ctx.fill();
      ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = `900 28px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff6b9d';
      ctx.fillText(c.label, x + c.w / 2, c.y + c.h / 2 + 1);
      return;
    }
    rr(ctx, x, c.y, c.w, c.h - 14, 8); ctx.fillStyle = '#2a0f45'; ctx.fill();
    ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ff2e63';
    const tw = (c.w - 8) / 5;
    for (let i = 0; i < 5; i++) {
      const sx = x + 4 + i * tw;
      ctx.beginPath(); ctx.moveTo(sx, c.y + c.h - 14); ctx.lineTo(sx + tw / 2, c.y + c.h); ctx.lineTo(sx + tw, c.y + c.h - 14); ctx.fill();
    }
    ctx.fillStyle = '#ff4fd8'; ctx.fillRect(x + 24, c.y + 22, 12, 5); ctx.fillRect(x + c.w - 36, c.y + 22, 12, 5);
  }

  function drawLaser() {
    const right = laser.speed < 0;
    if (laser.delay > 0) { if (Math.sin(clock * 30) > 0) { ctx.fillStyle = 'rgba(255,46,99,0.5)'; ctx.fillRect(right ? W - T - 3 : T, 0, 3, H); } return; }
    const x = laser.x;
    ctx.fillStyle = 'rgba(255,30,80,0.14)';
    if (right) ctx.fillRect(x, 0, Math.max(0, W - x), H); else ctx.fillRect(0, 0, Math.max(0, x), H);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x - 26, 0, x + 26, 0);
    g.addColorStop(0, 'rgba(255,40,90,0)'); g.addColorStop(0.5, 'rgba(255,40,90,0.75)'); g.addColorStop(1, 'rgba(255,40,90,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 26, 0, 52, H);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1.5 + (Math.random() - 0.5) * 2, 0, 3, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawRiser() {
    const y = riser.y;
    if (y >= H) return;
    const g = ctx.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, 'rgba(77,255,160,0.55)'); g.addColorStop(1, 'rgba(20,90,60,0.85)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.03 + clock * 4) * 4);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9dffc9'; ctx.lineWidth = 3; ctx.shadowColor = '#4dffa0'; ctx.shadowBlur = 14; ctx.beginPath();
    for (let x = 0; x <= W; x += 32) { const yy = y + Math.sin(x * 0.03 + clock * 4) * 4; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
    ctx.stroke(); ctx.shadowBlur = 0;
  }

  function drawParts() {
    for (const q of parts) { ctx.globalAlpha = clamp(q.life / q.max, 0, 1); ctx.fillStyle = q.col; ctx.fillRect(q.x - q.sz / 2, q.y - q.sz / 2, q.sz, q.sz); }
    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 40px ${FONT}`;
    for (const t of texts) { ctx.globalAlpha = clamp(t.life, 0, 1); ctx.fillStyle = '#ff2e63'; ctx.fillText(t.t, t.x, t.y); }
    ctx.globalAlpha = 1;
  }

  // The narrator's speech bubble; also drawn as a physical block when it falls.
  function drawBubble(bx, by, bw, bh) {
    if (!narr.text) return;
    let size = 24;
    ctx.font = `700 ${size}px ${FONT}`;
    while (ctx.measureText(narr.text).width > bw - 104 && size > 12) { size--; ctx.font = `700 ${size}px ${FONT}`; }
    const ey = by + bh / 2, ex = bx + 40;
    rr(ctx, bx, by, bw, bh, 20); ctx.fillStyle = 'rgba(12,4,34,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(178,107,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    const shut = narr.blink < 0.14;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, 18, shut ? 1.5 : 12, 0, 0, Math.PI * 2); ctx.fill();
    if (!shut) {
      const a = Math.atan2(p.y - ey, p.x - ex);
      ctx.fillStyle = '#ff2fd0'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 7, ey + Math.sin(a) * 4, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#12052e'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 8, ey + Math.sin(a) * 4.5, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f4ecff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(narr.text.slice(0, Math.floor(narr.shown)), ex + 32, ey + 1);
  }

  function drawPopup(b, jx) {
    const d = POPUPS[b.kind], x = b.x + jx, y = b.y;
    rr(ctx, x, y, b.w, b.h, 10); ctx.fillStyle = '#f4f1ff'; ctx.fill();
    ctx.strokeStyle = '#2a1a4a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = b.kind === 'ad' ? '#ffb703' : b.kind === 'battery' ? '#ff2e63' : '#5d6bff';
    rr(ctx, x, y, b.w, 26, 10); ctx.fill(); ctx.fillRect(x, y + 14, b.w, 12);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `800 15px ${FONT}`; ctx.fillStyle = '#12052e';
    ctx.fillText(d.title, x + 12, y + 13);
    ctx.textAlign = 'right'; ctx.fillText('✕', x + b.w - 12, y + 13);
    ctx.textAlign = 'center'; ctx.font = `900 ${b.kind === 'rate' ? 30 : 22}px ${FONT}`; ctx.fillStyle = b.kind === 'rate' ? '#ffb703' : '#2a1a4a';
    ctx.fillText(d.body, x + b.w / 2, y + 26 + (b.h - 26) * (d.foot ? 0.42 : 0.5));
    if (d.foot) { ctx.font = `700 13px ${FONT}`; ctx.fillStyle = '#6b5a8a'; ctx.fillText(d.foot, x + b.w / 2, y + b.h - 16); }
  }

  function drawHud() {
    ctx.font = `800 22px ${FONT}`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillStyle = '#3ef2ff'; ctx.fillText(`W${worldOf(li) + 1} · ${subOf(li) + 1}/${WORLD_SIZE}`, 56, 48);
    if (!hudHidden) { ctx.textAlign = 'right'; ctx.fillStyle = aura < 0 ? '#ff2e63' : '#ff6b9d'; ctx.fillText(`AURA ${aura}`, W - 56, 48); }
  }

  function drawLag() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, cvs.width, cvs.height);
    const bw = 340 * dpr, bh = 90 * dpr, bx = cvs.width / 2 - bw / 2, by = cvs.height / 2 - bh / 2;
    rr(ctx, bx, by, bw, bh, 12 * dpr); ctx.fillStyle = '#1b1430'; ctx.fill(); ctx.strokeStyle = '#8f6bff'; ctx.lineWidth = 2 * dpr; ctx.stroke();
    ctx.font = `800 ${22 * dpr}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e9fdff';
    ctx.fillText('Reconnecting…', cvs.width / 2, cvs.height / 2 - 8 * dpr);
    ctx.font = `600 ${14 * dpr}px ${FONT}`; ctx.fillStyle = '#9d8bc7'; ctx.fillText('the game is not frozen. you are.', cvs.width / 2, cvs.height / 2 + 20 * dpr);
  }

  function drawCard() {
    if (cardT > 1.7) return;
    const a = cardT < 0.2 ? cardT / 0.2 : cardT > 1.2 ? (1.7 - cardT) / 0.5 : 1;
    ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 76px ${FONT}`; ctx.shadowColor = '#3ef2ff'; ctx.shadowBlur = 24; ctx.fillStyle = '#e9fdff';
    ctx.fillText(cardText ? cardText.big : `${subOf(li) + 1} / ${WORLD_SIZE}`, W / 2, 290);
    ctx.shadowBlur = 0; ctx.font = `italic 600 30px ${FONT}`; ctx.fillStyle = '#ffb3f0';
    ctx.fillText(cardText ? cardText.small : `“${L.title}”`, W / 2, 352);
    ctx.restore();
  }

  function drawTitle() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const flick = Math.sin(clock * 17) > 0.97 || Math.sin(clock * 5.3) > 0.992 ? 0.35 : 1;
    ctx.save(); ctx.font = `900 120px ${FONT}`; ctx.shadowBlur = 34;
    ctx.globalAlpha = flick; ctx.shadowColor = '#ff2fd0'; ctx.fillStyle = '#ffe9fb'; ctx.fillText('TRUST', W / 2, 200);
    ctx.globalAlpha = 1; ctx.shadowColor = '#3ef2ff'; ctx.fillStyle = '#e9fdff'; ctx.fillText('ISSUES', W / 2, 315);
    ctx.restore();
    ctx.font = `italic 600 28px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.85)';
    ctx.fillText('the game is lying to you. and it changes every time you die.', W / 2, 400);
    drawPlayer(W / 2, 470 + Math.sin(clock * 3) * 10, 2.2, 0);
    button(W / 2 - 150, 530, 300, 56, `PLAY  ·  WORLD ${selWorld + 1}`, () => anyPress(), true);
    const cw = 150, gap = 10, x0 = W / 2 - (WORLDS.length * cw + (WORLDS.length - 1) * gap) / 2;
    WORLDS.forEach((w, i) => {
      const open = i < unlocked, x = x0 + i * (cw + gap);
      button(x, 596, cw, 40, open ? `${i + 1} · ${w.name}` : `${i + 1} · 🔒`, () => { if (open) { selWorld = i; saveMeta(); } else toast(`Locked. Clear world ${i} first.`); }, open && i === selWorld);
    });
    button(W / 2 - 150, 648, 300, 40, 'SHOP', () => { state = 'shop'; stateT = 0; unlockAudio(); }, false);
    ctx.font = `600 17px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.6)'; ctx.textAlign = 'center';
    ctx.fillText(`AURA ${aura}  ·  streak ${streak}/7  ·  best W${worldOf(Math.max(0, best - 1)) + 1}-${subOf(Math.max(0, best - 1)) + 1}  ·  ☠ ${deaths}`, W / 2, 705);
    if (!touchMode) { ctx.textAlign = 'right'; ctx.font = `600 14px ${FONT}`; ctx.fillText('← → move · SPACE jump (hold = higher) · cyan walls = wall jump', W - 30, 20); }
  }

  function drawEnd() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.font = `900 92px ${FONT}`; ctx.shadowBlur = 30; ctx.shadowColor = '#3ef2ff'; ctx.fillStyle = '#e9fdff';
    ctx.fillText('YOU MADE IT.', W / 2, 230); ctx.restore();
    ctx.font = `800 54px ${FONT}`; ctx.fillStyle = '#ff6b9d'; ctx.fillText(`☠ ${deaths} deaths  ·  AURA ${aura}`, W / 2, 340);
    const b = narrBox(); drawBubble(b.x, b.y, b.w, b.h);
    ctx.textAlign = 'center'; ctx.font = `italic 600 24px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.7)';
    ctx.fillText('Screenshot this. Make a friend suffer.', W / 2, 420);
    if (stateT > 1) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(clock * 3.2); ctx.font = `800 30px ${FONT}`; ctx.fillStyle = '#3ef2ff';
      ctx.fillText('TAP FOR TITLE', W / 2, 560); ctx.globalAlpha = 1;
    }
  }

  function drawTouch() {
    if (!touchMode || state === 'title' || state === 'end') return;
    const r = Math.min(sw, sh) * 0.11 * dpr, y = cvs.height - r * 1.45;
    const btn = (x, on, kind) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = on ? 'rgba(62,242,255,0.28)' : 'rgba(255,255,255,0.08)'; ctx.fill();
      ctx.lineWidth = 2 * dpr; ctx.strokeStyle = on ? 'rgba(62,242,255,0.9)' : 'rgba(255,255,255,0.28)'; ctx.stroke();
      ctx.fillStyle = on ? '#e9fdff' : 'rgba(255,255,255,0.6)';
      const a = r * 0.36;
      ctx.beginPath();
      if (kind === 'l') { ctx.moveTo(x - a, y); ctx.lineTo(x + a * 0.7, y - a); ctx.lineTo(x + a * 0.7, y + a); }
      else if (kind === 'r') { ctx.moveTo(x + a, y); ctx.lineTo(x - a * 0.7, y - a); ctx.lineTo(x - a * 0.7, y + a); }
      else { ctx.moveTo(x, y - a); ctx.lineTo(x + a, y + a * 0.7); ctx.lineTo(x - a, y + a * 0.7); }
      ctx.closePath(); ctx.fill();
    };
    btn(cvs.width * 0.09, input.l, 'l'); btn(cvs.width * 0.27, input.r, 'r'); btn(cvs.width * 0.89, input.j, 'j');
  }

  // ---------- input ----------
  function anyPress() {
    unlockAudio();
    if (state === 'title') { forcedVariant = -1; runSeed = 1 + Math.floor(Math.random() * 1e9); loadLevel(qLevel ? startLevel : selWorld * WORLD_SIZE); return true; }
    if (state === 'end') { if (stateT > 1) { deaths = 0; store.set('deaths', 0); once.clear(); state = 'title'; stateT = 0; } return true; }
    if (state === 'worldclear') { if (stateT > 0.8) nextWorld(); return true; }
    return false;
  }
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyZ: 'j' };
  function tap(clientX, clientY) {
    unlockAudio();
    const wx = (clientX * dpr - ox) / k, wy = (clientY * dpr - oy) / k;
    const h = hits.find(r => wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h);
    if (h) { h.fn(); return true; }
    if (state === 'shop' || state === 'continue') return true;
    return anyPress();
  }
  addEventListener('keydown', e => {
    const a = KEYS[e.code];
    if (a) e.preventDefault();
    if (e.repeat) return;
    if (state === 'shop') { if (e.code === 'Escape') { state = 'title'; stateT = 0; } return; }
    if (state === 'continue') { if (e.code === 'Escape' || e.code === 'KeyR' || e.code === 'Enter' || a === 'j') restartRun(); return; }
    if (anyPress()) return;
    if (a) { if (a === 'j') input.jPressed = true; input[a] = true; }
  });
  addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) input[a] = false; });

  const touches = new Map();
  const zone = x => (x < sw * 0.18 ? 'l' : x < sw * 0.36 ? 'r' : x > sw * 0.6 ? 'j' : null);
  function syncTouch() {
    const z = new Set(touches.values());
    if (z.has('j') && !input.j) input.jPressed = true;
    input.l = z.has('l'); input.r = z.has('r'); input.j = z.has('j');
  }
  cvs.addEventListener('touchstart', e => {
    e.preventDefault(); touchMode = true;
    const t0 = e.changedTouches[0];
    if (t0 && tap(t0.clientX, t0.clientY)) return;
    for (const t of e.changedTouches) touches.set(t.identifier, zone(t.clientX));
    syncTouch();
  }, { passive: false });
  cvs.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (touches.has(t.identifier)) touches.set(t.identifier, zone(t.clientX));
    syncTouch();
  }, { passive: false });
  const lift = e => { e.preventDefault(); for (const t of e.changedTouches) touches.delete(t.identifier); syncTouch(); };
  cvs.addEventListener('touchend', lift, { passive: false });
  cvs.addEventListener('touchcancel', lift, { passive: false });
  cvs.addEventListener('mousedown', e => tap(e.clientX, e.clientY));
  addEventListener('blur', () => { touches.clear(); input.l = input.r = input.j = false; });

  // shortcut: test hook for test/bot.js level-solver; harmless in release, remove if you want zero globals.
  window.__ti = {
    start: (i, v = -1) => { forcedVariant = v; loadLevel(i); }, step: n => { for (let i = 0; i < n; i++) update(STEP); },
    variants: i => (LEVELS[i].variants || []).length, get count() { return LEVELS.length; }, get worldSize() { return WORLD_SIZE; },
    get state() { return state; }, get li() { return li; }, get deaths() { return deaths; }, get variant() { return variantIdx; },
  };

  // ---------- main loop ----------
  resize();
  addEventListener('resize', resize);
  claimDaily();
  let last = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    acc += dt; last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    // fake lag: the sim keeps running, the picture freezes
    if (lagT > 0) { lagT -= dt; if (!lagShown) { render(); drawLag(); lagShown = true; } }
    else render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
