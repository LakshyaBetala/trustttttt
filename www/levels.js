// Trust Issues: level data and per-level troll logic.
// Grid is 32x18 tiles (40px). Legend: # solid, H grippy wall, C crumble, S spring, ^ floor spike, v ceiling spike, P start, O portal.
// tick(s, p, G, dt): s = per-attempt state (reset on death), G.mem = per-level state (survives deaths), p = player view, G = game API.
(function (root) {
  'use strict';
  const COLS = 32, ROWS = 18, FLOOR = 13;

  function build(edit) {
    const g = [];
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
    };
    edit(m);
    return g.map(r => r.join(''));
  }

  const LEVELS = [
    {
      title: 'No cap',
      say: 'Jump the gap. Grip the cyan wall. No tricks, no cap.',
      taunt: 'Okay that was cap.',
      map: build(m => { m.pit(8, 9); m.fill(15, 16, 9, 12, 'H'); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      tick(s, p, G) { if (!s.a && p.tx >= 22) { s.a = 1; G.collapse(24, 26, 13, 17); G.say('The floor was cap too.'); } },
    },
    {
      title: 'Skill issue',
      say: 'This level learns how you die. Skill issue incoming.',
      map: build(m => { m.ceiling(); m.pit(6, 7); m.fill(12, 13, 12, 12, '^'); m.pit(19, 21); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      tick(s, p, G) {
        if (!s.i) {
          s.i = 1; G.mem.tries = (G.mem.tries || 0) + 1; s.trap = (G.mem.tries - 1) % 3;
          if (s.trap === 1) G.say("Died to the floor? It's spikes now."); else if (s.trap === 2) G.say('Spikes are old. Gravity is in.');
        }
        if (s.trap === 0 && !s.a && p.tx >= 24) { s.a = 1; G.collapse(25, 26, 13, 17); G.say('Floor gone. Skill issue.'); }
        if (s.trap === 1 && !s.a && !p.onGround && p.tx >= 19 && p.tx <= 21) { s.a = 1; G.spikes(22, 22, 12); }
        if (s.trap === 2 && !s.a && p.onGround && p.tx >= 15) { s.a = 1; G.gravity(-1); G.say('Up we go.'); }
        if (s.trap === 2 && s.a === 1 && p.tx >= 27) { s.a = 2; G.gravity(1); G.say('And down. Lol.'); }
      },
    },
    {
      title: 'Ad break',
      say: "Ads keep this game free. Please don't skip.",
      taunt: 'That ad was load-bearing.',
      map: build(m => { m.fill(21, 30, 9, 12, '#'); m.put(2, 12, 'P'); m.put(28, 8, 'O'); }),
      tick(s, p, G) {
        if (!s.a && p.tx >= 12) { s.a = 1; G.popup('ad', 600, 0.9); G.say('AD: hot singles in your level.'); }
        if (s.a && !s.b && p.onGround && p.ty <= 8 && p.tx >= 21) { s.b = 1; G.movePortal(0, 3, 12); G.laser(-340, 0.3); G.say('Portal moved to spawn. Run. Bye.'); }
      },
    },
    {
      title: 'Sigma speed',
      say: "Sigma mode engaged. Speed x2. You're him.",
      taunt: 'Too fast. Too furious. Too dead.',
      map: build(m => { m.pit(9, 11); m.fill(15, 16, 12, 12, '^'); m.pit(21, 23); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      tick(s, p, G) {
        if (!s.a && p.tx >= 4) { s.a = 1; G.speed(1.8); }
        if (!s.b && p.tx >= 10) { s.b = 1; G.dark(99); G.card('LOW POWER MODE', '1% battery. Good luck.'); }
        if (!s.c && p.tx >= 18) { s.c = 1; G.popup('battery', 1000, 0.5); }
      },
    },
    {
      title: 'Hold it',
      say: 'Hold JUMP on springs for max height. Trust.',
      taunt: 'You held. Cute.',
      map: build(m => {
        m.fill(5, 12, 1, 3, '#'); m.fill(5, 12, 4, 4, 'v'); m.put(6, 12, 'S'); m.fill(9, 12, 8, 12, '#');
        m.put(17, 12, 'S'); m.pit(18, 22); m.fill(23, 30, 8, 12, '#');
        m.put(2, 12, 'P'); m.put(28, 7, 'O');
      }),
      tick(s, p, G) { if (!s.a && p.tx >= 14) { s.a = 1; G.say('Okay THIS time actually hold. Pinky promise.'); } },
    },
    {
      title: 'Reconnecting',
      say: '99% of players quit here. Climb. Acid is coming.',
      taunt: 'Lag? Never heard of her.',
      troll: [0],
      map: build(m => {
        m.ceiling(); m.fill(6, 9, 10, 12, '#'); m.fill(12, 15, 7, 8, '#'); m.fill(18, 21, 4, 5, '#');
        m.fill(24, 30, 2, 3, '#'); m.fill(1, 4, 2, 3, '#');
        m.put(2, 12, 'P'); m.put(28, 1, 'O');
      }),
      tick(s, p, G) {
        if (!s.r) { s.r = 1; G.riser(150, 1.0); }
        if (!s.l && !p.onGround && p.tx >= 16 && p.ty <= 7) { s.l = 1; G.lag(0.5); G.say('Reconnecting...'); }
      },
      onTroll(s, p, G) {
        s.t = 1; G.card('LEVEL 7', '"lol no"'); G.riserSpeed(0); G.set(5, 23, 2, 'C'); G.addPortal(2, 1);
        G.say("Real one's over there. Bridge crumbles. Don't stop. Fr.");
      },
    },
    {
      title: 'No rush',
      say: 'No rush. Take your time. Chill. Relax. Breathe.',
      taunt: 'Okay, maybe a LITTLE rush.',
      map: build(m => { m.pit(8, 23); m.fill(24, 26, 13, 13, 'C'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      movers: [{ x0: 8, x1: 13, y: 12, w: 3, speed: 140 }, { x0: 25, x1: 13, y: 11, w: 3, speed: 160 }],
      tick(s, p, G, dt) {
        s.t = (s.t || 0) + dt;
        if (!s.a && (Math.abs(p.vx) > 5 || s.t > 2)) { s.a = 1; G.laser(180, 0.5); G.say('Oh. You moved. Okay. RUN.'); }
      },
    },
    {
      title: 'Upside down',
      say: 'Gravity is a social construct.',
      taunt: 'Down bad. Literally.',
      map: build(m => {
        m.ceiling(); m.fill(14, 15, 1, 1, 'v'); m.fill(22, 24, 1, 3, '#'); m.fill(25, 27, 12, 12, '^');
        m.put(2, 12, 'P'); m.put(30, 12, 'O');
      }),
      tick(s, p, G) {
        if (!s.a && p.onGround && p.tx >= 8) { s.a = 1; G.gravity(-1); G.flipScreen(99); G.say('Up is down. Screen too. Cope.'); }
        if (s.a && !s.b && p.cx >= 1000) { s.b = 1; G.gravity(1); G.flipScreen(0); G.say('Jk. Gravity is real.'); }
      },
    },
    {
      title: 'Ratioed',
      say: "You've been ratioed. Everything about you is smaller now.",
      taunt: 'Smol and gone.',
      troll: [0],
      map: build(m => { m.pit(5, 6); m.fill(11, 12, 12, 12, '^'); m.pit(17, 19); m.put(2, 12, 'P'); m.put(24, 12, 'O'); m.put(29, 12, 'O'); }),
      tick(s, p, G) {
        if (!s.z && p.tx >= 3) { s.z = 1; G.size(16); }
        if (!s.a && p.tx >= 14) { s.a = 1; G.invert(true); G.say('Hands reversed. Ratioed again.'); }
        if (!s.h && p.tx >= 25) { s.h = 1; G.dropHud(0.5); G.say('Your aura is getting heavy.'); }
      },
      onTroll(s, p, G) {
        if (G.once('kick')) G.back('back to level 8. skill issue.');
        else G.say("That one's fake. You knew that. Right?");
      },
    },
    {
      title: 'Honest',
      say: "Last one. I'm being honest now. Fr fr.",
      taunt: 'Honestly? Skill issue.',
      troll: [0],
      map: build(m => {
        m.fill(7, 9, 8, 12, 'H'); m.pit(10, 25); m.fill(22, 25, 13, 13, 'C');
        m.put(2, 12, 'P'); m.put(28, 12, 'O');
      }),
      movers: [{ x0: 10, x1: 18, y: 11, w: 3, speed: 170 }],
      onTroll(s, p, G) {
        s.t = 1; G.card('LEVEL 11', '"you wish"'); G.addPortal(2, 12); G.set(22, 25, 13, '#'); G.set(10, 21, 13, 'C'); G.laser(-250, 0.8);
        G.say("Real one's at spawn. Run. Bye.");
      },
    },
  ];

  root.LEVELS = LEVELS;
  if (typeof module !== 'undefined') module.exports = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
