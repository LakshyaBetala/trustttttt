// Custom levels: prop catalogue, compiler (grid of prop codes → engine level object) and share codes.
// Shared by the editor (browser) and the headless harness (node).
(function (root) {
  'use strict';
  const COLS = 32, ROWS = 18, MAXW = 32 + 30 * 7; // one screen is 32 wide; a longer level adds screens of 30 (up to eight)

  // The prop catalogue. `k` is the grid code. kind: tile (solid/physics), thing (visible object), zone (invisible trigger).
  const PROPS = [
    { k: '#', name: 'Block', kind: 'tile', hint: 'Solid ground.' },
    { k: 'H', name: 'Grip wall', kind: 'tile', hint: 'Wall-jumpable.' },
    { k: 'C', name: 'Crumble', kind: 'tile', hint: 'Looks like floor. Breaks 0.3s after a step, then comes back.' },
    { k: 'F', name: 'Falling', kind: 'tile', hint: 'Looks like floor. Falls after a step, gone for good.' },
    { k: 'T', name: 'Trapdoor', kind: 'tile', hint: 'Looks like floor. Opens the instant you stand on it.' },
    { k: ']', name: 'Belt →', kind: 'tile', hint: 'Conveyor. Carries you right while you stand on it.' },
    { k: '[', name: 'Belt ←', kind: 'tile', hint: 'Conveyor. Carries you left. Into things.' },
    { k: 'S', name: 'Spring', kind: 'thing', hint: 'Hold jump = high. Tap = low.' },
    { k: 'f', name: 'Checkpoint', kind: 'thing', hint: 'Says CHECKPOINT. Then leaves. There are no checkpoints.' },
    { k: 'N', name: 'NPC', kind: 'thing', hint: 'A bystander. Harmless. Says something random when you pass. Probably wrong.' },
    { k: 'i', name: 'Icicle', kind: 'thing', hint: 'Hangs here. Drops when you get close. Keep running and it misses.' },
    { k: 'c', name: 'Camera', kind: 'thing', hint: 'Sweeps a red laser below it. Cross when the beam is away.' },
    { k: '^', name: 'Spikes', kind: 'thing', hint: 'Floor spikes.' },
    { k: 'v', name: 'Ceiling spikes', kind: 'thing', hint: 'Hang from the block above.' },
    { k: '!', name: 'Hidden spikes', kind: 'zone', hint: 'Invisible until you get close. Rude.' },
    { k: 'P', name: 'Start', kind: 'thing', hint: 'Where the player spawns. Exactly one.' },
    { k: 'O', name: 'Portal', kind: 'thing', hint: 'The real exit. Place two for two endings: either one wins.' },
    { k: 'o', name: 'Fake portal', kind: 'thing', hint: 'Looks real. Kills.' },
    { k: 'r', name: 'Troll portal', kind: 'thing', hint: 'Plays the win jingle, then the real portal appears at the marker.' },
    { k: 'R', name: 'Portal marker', kind: 'zone', hint: 'Where the real portal appears after the troll portal.' },
    { k: 'M', name: 'Mover', kind: 'thing', hint: '3-wide platform, patrols 5 tiles to the right.' },
    { k: 'B', name: 'Wrecking ball', kind: 'thing', hint: 'Swings from this pivot on a 4-tile rope.' },
    { k: 'W', name: 'Saw', kind: 'thing', hint: 'Patrols 4 tiles to the right.' },
    { k: '>', name: 'Cannon →', kind: 'thing', hint: 'Shoots right every 1.5s.' },
    { k: '<', name: 'Cannon ←', kind: 'thing', hint: 'Shoots left every 1.5s.' },
    { k: 'L', name: 'Laser', kind: 'zone', hint: 'Step here: a laser wall starts sweeping from the left.' },
    { k: 'A', name: 'Acid', kind: 'zone', hint: 'Step here: acid starts rising.' },
    { k: 'K', name: 'Crusher', kind: 'zone', hint: 'Step here: a crusher drops where you are.' },
    { k: 'G', name: 'Gravity', kind: 'zone', hint: 'Step here: gravity flips.' },
    { k: 'I', name: 'Inverted', kind: 'zone', hint: 'Step here: left is right. Step on another: back to normal.' },
    { k: 'Z', name: 'Sigma speed', kind: 'zone', hint: 'Step here: 1.8x speed. Good luck stopping.' },
    { k: 'D', name: 'Blackout', kind: 'zone', hint: 'Step here: low power mode.' },
    { k: 'Q', name: 'Lag', kind: 'zone', hint: 'Step here: the picture freezes for 0.5s. The game does not.' },
    { k: 'U', name: 'Screen flip', kind: 'zone', hint: 'Step here: the screen turns upside down.' },
    { k: 's', name: 'Shrink', kind: 'zone', hint: 'Step here: you get ratioed (smaller).' },
    { k: 'a', name: 'Ad popup', kind: 'zone', hint: 'Step here: an ad drops ahead of you. It is solid.' },
    { k: 'n', name: 'Bubble drop', kind: 'zone', hint: 'Step here: the narrator bubble falls.' },
    { k: 'h', name: 'Aura drop', kind: 'zone', hint: 'Step here: your aura counter falls on you.' },
  ];
  const BY_KEY = Object.fromEntries(PROPS.map(p => [p.k, p]));
  const ZONES = {
    L: (G, x, y) => { G.laser(220, 0.4); G.say('Oh. You moved. RUN.'); },
    A: G => { G.riser(120, 0.6); G.say('Acid. Up you go.'); },
    K: (G, x, y, p) => { G.crusher(p.cx); G.say('Heads up.'); },
    G: G => { G.gravity(G.grav > 0 ? -1 : 1); G.say(G.grav < 0 ? 'Gravity is a social construct.' : 'Jk. Gravity is real.'); },
    I: G => { G.invert(!G.inv); G.say(G.inv ? 'Hands reversed. Cope.' : 'Hands back. Do not get used to it.'); }, // toggles, like gravity
    Z: G => { G.speed(1.8); G.say("Sigma mode. You're him."); },
    D: G => { G.dark(99); G.card('LOW POWER MODE', '1% aura.'); },
    Q: G => { G.lag(0.5); G.say('Reconnecting...'); },
    U: G => { G.flipScreen(99); G.say('Up is down. Screen too.'); },
    s: G => { G.size(16); G.say('Fun size now. Same spikes.'); },
    a: (G, x, y, p) => { G.popup('ad', p.cx + 200, 0.8); G.say('AD: hot traps in your area. Tap now.'); },
    n: G => { G.dropBubble(0.6); G.say("I'm not part of the level. Don't look at me."); },
    X: G => G.calm(), // internal (two-screen dailies): the seam undoes screen one's gravity / controls / screen tricks
    h: G => { G.dropHud(0.5); G.say('Your aura is getting heavy.'); },
  };

  function blank() { const g = []; for (let y = 0; y < ROWS; y++) { let r = ''; for (let x = 0; x < COLS; x++) r += x === 0 || x === COLS - 1 || y >= 13 ? '#' : '.'; g.push(r); } return g; }

  // Returns {ok, errors} — structural sanity before testing or sharing.
  function validate(rows) {
    const errors = [];
    const w = Array.isArray(rows) && typeof rows[0] === 'string' ? rows[0].length : 0;
    if (w < COLS || w > MAXW || rows.length !== ROWS || rows.some(r => typeof r !== 'string' || r.length !== w)) return { ok: false, errors: ['bad grid'] };
    let P = 0, O = 0, r = 0, R = 0;
    for (const row of rows) for (const c of row) { if (!BY_KEY[c] && c !== '.') return { ok: false, errors: [`unknown prop ${c}`] }; if (c === 'P') P++; if (c === 'O') O++; if (c === 'r') r++; if (c === 'R') R++; }
    if (P !== 1) errors.push('Place exactly one Start.');
    if (O === 0 && !(r > 0 && R > 0)) errors.push('Place a Portal (or a Troll portal + Portal marker).');
    if (r > 0 && R === 0) errors.push('Troll portal needs a Portal marker.');
    return { ok: !errors.length, errors };
  }

  // Compile to an engine level: tiles stay tiles, things become hazards/movers/portals, zones become tick triggers.
  function compile(custom) {
    const rows = custom.rows, cols = rows[0].length, map = [], hazards = [], movers = [], zones = [], pops = [], traps = [], fake = [], troll = [];
    let marker = null, portalN = 0;
    for (let y = 0; y < ROWS; y++) {
      let out = '';
      for (let x = 0; x < cols; x++) {
        const c = rows[y][x];
        let m = c;
        if (c === 'T') { m = '#'; traps.push([x, y]); }
        else if (c === '!') { m = '.'; pops.push([x, y]); }
        else if (c === 'o') { m = 'O'; fake.push(portalN++); }
        else if (c === 'r') { m = 'O'; troll.push(portalN++); }
        else if (c === 'O') portalN++;
        else if (c === 'R') { m = '.'; marker = [x, y]; }
        else if (c === 'M') { m = '.'; movers.push({ x0: x, x1: Math.min(cols - 4, x + 5), y, w: 3, speed: 140 }); }
        else if (c === 'B') { m = '.'; hazards.push({ type: 'ball', x: x + 0.5, y: y + 0.5, len: 160, speed: 2.2, amp: 1.1 }); }
        else if (c === 'f') { m = '.'; hazards.push({ type: 'flag', x, y }); }
        else if (c === 'i') { m = '.'; hazards.push({ type: 'drop', x, y }); }
        else if (c === 'N') { m = '.'; hazards.push({ type: 'npc', x, y }); }
        else if (c === 'c') { m = '.'; hazards.push({ type: 'cam', x, y, a0: -0.8, a1: 0.8, speed: 1.2 }); }
        else if (c === 'W') { m = '.'; hazards.push({ type: 'saw', x0: x + 0.5, y0: y + 0.5, x1: Math.min(cols - 1.5, x + 4.5), y1: y + 0.5, speed: 3 }); }
        else if (c === '>' || c === '<') { m = '.'; hazards.push({ type: 'cannon', x, y, dir: c === '>' ? 1 : -1, every: 1.5, speed: 420, range: 1200 }); }
        else if (ZONES[c]) { m = '.'; zones.push([x, y, c]); }
        out += m;
      }
      map.push(out);
    }
    return {
      title: custom.title || 'Custom level', say: custom.say || 'A friend made this. Trust them? Lol.', custom: true,
      map, hazards, movers, fake, troll,
      tick(s, p, G) {
        s.z = s.z || {};
        for (const [x, y, c] of zones) { const k = y * cols + x; if (!s.z[k] && p.tx === x && p.ty === y) { s.z[k] = 1; ZONES[c](G, x, y, p); } }
        for (const [x, y] of pops) { const k = 'p' + (y * cols + x); if (!s.z[k] && Math.abs(p.tx - x) <= 1 && (p.ty === y || p.ty === y - 1)) { s.z[k] = 1; G.spikes(x, x, y); } }
        for (const [x, y] of traps) { const k = 't' + (y * cols + x); if (!s.z[k] && p.onGround && p.tx === x && p.ty === y - 1) { s.z[k] = 1; G.collapse(x, x, y, y); G.say('Trapdoor. Classic.'); } }
      },
      onTroll(s, p, G) { if (marker) { G.card('CLEARED', '"lol no"'); G.addPortal(marker[0], marker[1]); G.say('The real one just spawned. Somewhere.'); } },
    };
  }

  // Share codes: TI1.<base64url(json)> with run-length encoded rows. ~150-300 chars.
  const b64 = { enc: s => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    dec: s => { const t = s.replace(/-/g, '+').replace(/_/g, '/'); return typeof atob === 'function' ? decodeURIComponent(escape(atob(t))) : Buffer.from(t, 'base64').toString('utf8'); } };
  const rle = s => s.replace(/(.)\1*/g, m => (m.length > 1 ? m.length : '') + m[0]);
  const unrle = s => s.replace(/(\d*)(\D)/g, (_, n, c) => c.repeat(n ? +n : 1));
  function encode(custom) { return 'TI1.' + b64.enc(JSON.stringify({ t: (custom.title || '').slice(0, 24), s: (custom.say || '').slice(0, 80), m: rle(custom.rows.join('')) })); }
  function decode(code) {
    try {
      const m = String(code).match(/TI1\.[A-Za-z0-9_-]+/), s = m ? m[0] : ''; // accepts the code pasted inside a share message
      if (!s) return null;
      const o = JSON.parse(b64.dec(s.slice(4))), flat = unrle(o.m);
      const w = flat.length / ROWS; if (w !== (w | 0) || w < COLS || w > MAXW) return null;
      const rows = []; for (let y = 0; y < ROWS; y++) rows.push(flat.slice(y * w, (y + 1) * w));
      const custom = { v: 1, title: String(o.t || '').slice(0, 24), say: String(o.s || '').slice(0, 80), rows };
      return validate(rows).ok ? custom : null;
    } catch (e) { return null; }
  }
  // Fingerprint of the playable content: SHARE is only allowed when the creator beat exactly this grid.
  const hashRows = rows => { let h = 2166136261; for (const ch of rows.join('')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };

  root.CUSTOM = { PROPS, BY_KEY, COLS, ROWS, MAXW, blank, validate, compile, encode, decode, hashRows };
  if (typeof module !== 'undefined') module.exports = root.CUSTOM;
})(typeof window !== 'undefined' ? window : globalThis);
