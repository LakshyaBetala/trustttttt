// World 3 "Group chat": notification hell. The narrator is a group chat that keeps pinging you.
// Timed hazards (cannons, balls, saws) are identical across variants; variants change what drops/pops where.
(function (root) {
  'use strict';
  const { build, defineWorld } = root;
  const bubble = (G, text, wait) => { G.say(text); G.dropBubble(wait); }; // short text keeps the bubble 360px wide
  // W3-8 "Jump to latest" (48x36): three floors joined by two visible holes, read top to bottom like a chat. Floor 1 runs right
  // (a glass step to learn the blink on, a glass gap, a crumble strip that punishes waiting for the long glass pane, the hole,
  // the fake exit past it), floor 2 runs left (the checkpoint in the quiet half, a cover block that eats the cannon's shots, the shot lane, a shaft with spikes on its
  // left side), floor 3 runs right with a laser behind you (falling floor + glass over lava, the last-message trap, the basement exit).
  // Every drop lands inside the camera: each floor is 7 rows under the last, the basement 6.
  const latest = edit => build(m => {
    m.ceiling(); m.fill(1, 46, 11, 12, '#'); m.fill(1, 46, 18, 19, '#'); m.fill(1, 46, 25, 30, '#');
    m.put(2, 10, 'P'); m.fill(4, 5, 9, 9, 'w'); m.fill(6, 8, 11, 11, 'w'); m.fill(6, 8, 12, 12, 'v');
    m.fill(14, 16, 11, 11, 'C'); m.fill(17, 23, 11, 11, 'w'); m.fill(14, 23, 12, 12, 'v');
    m.fill(40, 42, 11, 12, '.'); m.put(45, 10, 'O');
    m.put(25, 17, '#'); m.fill(4, 8, 18, 19, '.'); m.fill(1, 3, 20, 24, '#'); m.fill(9, 9, 20, 21, '#'); m.fill(4, 4, 19, 24, '^');
    m.lava(13, 22, 26, 28); m.fill(13, 15, 25, 25, 'F'); m.fill(16, 22, 25, 25, 'w'); m.lava(37, 39, 26, 28);
    m.fill(41, 46, 25, 30, '.'); m.put(45, 30, 'O');
    if (edit) edit(m);
  }, 48, 36);
  const fl2 = p => p.cy > 460 && p.cy < 740, fl3 = p => p.cy >= 740;
  const latestTick = (s, p, G) => {
    if (!s.g && p.tx >= 9 && p.cy < 460) { s.g = 1; G.say('gc: "the glass never blinks. and that floor is just floor."'); }
    if (!s.c && fl2(p) && p.onGround) { s.c = 1; G.say('gc: "ok the hole was real. duck behind the wall, they are spamming."'); }
    if (!s.h && fl2(p) && p.tx <= 12) { s.h = 1; G.say('gc: "drop in and hold left. it is a slide fr."'); }
    if (!s.l && fl3(p) && p.onGround) { s.l = 1; G.laser(170, 0.6); G.say('gc: "bottom of the chat. nothing new down here. no lasers either."'); }
  };
  const lastMsg = (fn) => (s, p, G) => { latestTick(s, p, G); if (!s.e && fl3(p) && p.tx >= 33) { s.e = 1; fn(G); } };
  const LATEST_HZ = [{ type: 'cannon', x: 2, y: 17, dir: 1, every: 2, speed: 380 }, { type: 'flag', x: 33, y: 17, line: 'gc: "checkpoint got unsent. it was never sent."' }];

  defineWorld('Group chat', '47 unread. all of them lies.', [
    {
      title: 'Seen 2:47 AM',
      say: 'gc: "u awake?" Just walk right. Nobody is dropping anything on you.',
      taunt: 'Left on read.',
      map: build(m => { m.pit(5, 6); m.pit(17, 19); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      hazards: [{ type: 'drop', x: 12, y: 0 }], // "nobody is dropping anything on you"
      variants: [
        {
          tick(s, p, G) {
            if (!s.a && p.tx >= 4) { s.a = 1; bubble(G, 'typing...', 0.6); }
            if (!s.b && p.tx >= 21) { s.b = 1; G.spikes(24, 25, 12); G.say('gc: "spikes? never heard of her"'); }
          },
        },
        {
          say: 'gc: "the floor is 100% real this time"',
          tick(s, p, G) {
            if (!s.a && p.tx >= 4) { s.a = 1; bubble(G, 'typing...', 0.6); }
            if (!s.b && p.tx >= 21) { s.b = 1; G.collapse(24, 25, 13, 17); G.say('gc: "ok 60% real"'); }
          },
        },
        {
          say: 'gc: "your battery is fine btw"',
          tick(s, p, G) {
            if (!s.a && p.tx >= 4) { s.a = 1; bubble(G, 'typing...', 0.6); }
            if (!s.b && p.tx >= 19) { s.b = 1; G.popup('battery', 1000, 0.4); G.say('gc: "1%. told u"'); }
          },
        },
      ],
    },
    {
      title: '@everyone',
      say: 'gc: "@you @you @you". The step is cover. The portal is where it looks.',
      taunt: 'Pinged to death.',
      map: build(m => { m.fill(14, 15, 12, 12, '#'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'cannon', x: 30, y: 12, dir: -1, every: 1.5, speed: 380 }],
      variants: [
        {
          tick(s, p, G) {
            if (!s.a && p.tx >= 5) { s.a = 1; G.laser(200, 0.6); G.say('gc: "they are spamming. go."'); }
            if (!s.b && p.tx >= 17) { s.b = 1; G.popup('ad', 1100, 0.6); G.movePortal(0, 28, 9); G.say('gc: "ad ate the portal. climb it."'); }
          },
        },
        {
          say: 'gc: "say sorry to the cannon and it stops". (it does not)',
          tick(s, p, G) {
            if (!s.a && p.tx >= 5) { s.a = 1; G.laser(240, 0.6); G.say('gc: "RUN RUN RUN"'); }
            if (!s.b && p.tx >= 17) { s.b = 1; G.popup('rate', 1100, 0.6); G.movePortal(0, 28, 10); G.say('gc: "portal is on the stars now"'); }
          },
        },
        {
          say: 'gc: "hide behind the step, it is load-bearing"',
          tick(s, p, G) {
            if (!s.a && p.tx >= 5) { s.a = 1; G.laser(220, 0.6); G.say('gc: "laser incoming lol"'); }
            if (!s.c && p.tx >= 11) { s.c = 1; G.collapse(14, 15, 12, 12); G.say('gc: "step was decor. sorry not sorry"'); }
            if (!s.b && p.tx >= 17) { s.b = 1; G.popup('ad', 1000, 0.6); G.movePortal(0, 27, 9); G.say('gc: "portal moved. up."'); }
          },
        },
      ],
    },
    {
      title: 'Left on read (again)',
      say: 'gc: "both balls are decorative. the floor is not."',
      taunt: 'Read at 3:47 AM. Crushed at 3:48.',
      map: build(m => { m.pit(7, 25); m.fill(7, 25, 13, 13, 'C'); m.fill(15, 17, 13, 13, '#'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      hazards: [{ type: 'ball', x: 11, y: 1, len: 454, speed: 1.5 }, { type: 'ball', x: 21, y: 1, len: 454, speed: 1.5, phase: 0.7 }],
      variants: [
        { tick(s, p, G) { if (!s.a && p.tx >= 24) { s.a = 1; G.spikes(27, 27, 12); G.say('gc: "one more thing"'); } } },
        {
          say: 'gc: "the right ball is decorative. fr."',
          hazards: [{ type: 'ball', x: 11, y: 1, len: 454, speed: 1.5 }, { type: 'ball', x: 21, y: 1, len: 300, speed: 1.5, phase: 0.7 }],
          tick(s, p, G) { if (!s.a && p.onGround && p.tx >= 15 && p.tx <= 17) { s.a = 1; G.popup('battery', 1100, 0.4); G.movePortal(0, 28, 10); G.say('gc: "low aura. portal moved up."'); } },
        },
        {
          say: 'gc: "the left ball is decorative. fr fr."',
          hazards: [{ type: 'ball', x: 11, y: 1, len: 420, speed: 1.5 }, { type: 'ball', x: 21, y: 1, len: 454, speed: 1.5, phase: 0.7 }],
          tick(s, p, G) { if (!s.a && p.tx >= 24) { s.a = 1; G.collapse(27, 28, 13, 17); G.say('gc: "floor left the chat"'); } },
        },
      ],
    },
    {
      title: 'Muted the gc',
      say: 'gc muted. Spring up, run the saw lane, hop the wall. Lights stay on.',
      taunt: 'Muted. Permanently.',
      map: build(m => { m.put(6, 12, 'S'); m.fill(9, 10, 8, 12, '#'); m.fill(22, 23, 11, 12, '#'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'saw', x0: 14, y0: 12.45, x1: 18, y1: 12.45, speed: 2.5 }],
      variants: [
        { tick(s, p, G) { if (!s.d && !p.onGround && p.tx >= 8) { s.d = 1; G.dark(99); G.say('gc: "lights off. unmute to see." (no)'); } } },
        {
          say: 'gc: "the wall at the end is solid. lean on it."',
          tick(s, p, G) {
            if (!s.d && !p.onGround && p.tx >= 8) { s.d = 1; G.dark(99); }
            if (!s.w && p.tx >= 19) { s.w = 1; G.collapse(22, 23, 11, 12); G.spikes(22, 23, 12); G.say('gc: "wall was a lie. spikes are not."'); }
          },
        },
        {
          say: 'gc: "nothing falls from the sky in this one"',
          tick(s, p, G) {
            if (!s.d && !p.onGround && p.tx >= 8) { s.d = 1; G.dark(99); }
            if (!s.b && p.tx >= 19) { s.b = 1; G.popup('battery', 1120, 0.5); G.movePortal(0, 28, 10); G.say('gc: "sky says hi. portal is on it."'); }
          },
        },
      ],
    },
    {
      title: 'Spam? In this economy',
      say: 'gc: "ride the platforms. the cannon only shoots the top one."',
      taunt: 'Spammed off the platform.',
      map: build(m => { m.pit(8, 24); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      movers: [{ x0: 8, x1: 14, y: 11, w: 3, speed: 150 }, { x0: 22, x1: 16, y: 9, w: 3, speed: 150 }],
      hazards: [{ type: 'cannon', x: 30, y: 10, dir: -1, every: 3.2, speed: 300, phase: 3.0 }],
      variants: [
        { tick(s, p, G) { if (!s.l && p.riding) { s.l = 1; G.laser(150, 0.5); G.say('gc: "laser. because you were slow."'); } } },
        {
          say: 'gc: "the landing is safe. land anywhere."',
          tick(s, p, G) {
            if (!s.l && p.riding) { s.l = 1; G.laser(150, 0.5); }
            if (!s.a && p.onGround && p.tx >= 25) { s.a = 1; G.spikes(28, 28, 12); G.say('gc: "anywhere except there"'); }
          },
        },
        {
          say: 'gc: "no popups in this level, we promise"',
          tick(s, p, G) {
            if (!s.l && p.riding) { s.l = 1; G.laser(150, 0.5); }
            if (!s.a && p.riding) { s.a = 1; G.popup('ad', 1100, 0.5); G.movePortal(0, 28, 9); G.say('gc: "we lied. portal is on it."'); }
          },
        },
      ],
    },
    {
      title: 'Read receipts ON',
      say: 'gc: "real portal is top-left. the bottom one is a prank."',
      taunt: 'Receipts say: dead.',
      fake: [0], troll: [1],
      map: build(m => { m.fill(1, 3, 3, 3, '#'); m.fill(22, 26, 3, 3, '#'); m.fill(30, 30, 1, 12, 'H'); m.put(2, 2, 'O'); m.put(28, 12, 'O'); m.put(2, 12, 'P'); }),
      onTroll(s, p, G) { s.t = 1; G.card('WORLD CLEARED', '"admin says no"'); G.addPortal(25, 2); G.riser(130, 0.6); G.say('gc: "real one is up. acid is also up. climb."'); },
      variants: [
        {},
        {
          say: 'gc: "the ledge up top is solid. camp there."',
          onTroll(s, p, G) { s.t = 1; G.card('WORLD CLEARED', '"jk"'); G.addPortal(25, 2); G.riser(110, 0.6); G.set(22, 26, 3, 'C'); G.say('gc: "ledge is crumbly now. do not camp."'); },
        },
        {
          say: 'gc: "no lasers in this one. we are a laser-free gc."',
          onTroll(s, p, G) { s.t = 1; G.card('WORLD CLEARED', '"nah"'); G.addPortal(25, 2); G.laser(190, 0.8); G.say('gc: "ok one laser"'); },
        },
      ],
    },
    {
      title: 'Accidental group call',
      say: 'gc: "group call. everyone is upside down. the ceiling is safe."',
      taunt: 'Call ended.',
      map: build(m => { m.ceiling(); m.pit(8, 19); m.fill(14, 15, 1, 1, 'v'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      hazards: [{ type: 'cannon', x: 30, y: 1, dir: -1, every: 1.6, speed: 380, phase: 0.2 }],
      variants: [
        {
          tick(s, p, G) {
            if (!s.g && p.onGround && p.tx >= 6) { s.g = 1; G.gravity(-1); G.flipScreen(99); G.say('gc: "up is down. cannon is also up."'); }
            if (s.g === 1 && p.tx >= 20) { s.g = 2; G.gravity(1); G.flipScreen(0); G.say('gc: "call dropped. you too."'); }
            if (s.g === 2 && !s.a && p.onGround) { s.a = 1; G.spikes(28, 28, 12); }
          },
        },
        {
          say: 'gc: "battery is at 100%. no popups."',
          tick(s, p, G) {
            if (!s.g && p.onGround && p.tx >= 6) { s.g = 1; G.gravity(-1); G.flipScreen(99); G.say('gc: "flipped. cope."'); }
            if (s.g === 1 && p.tx >= 20) { s.g = 2; G.gravity(1); G.flipScreen(0); G.say('gc: "and back"'); }
            if (s.g === 2 && !s.a && p.onGround) { s.a = 1; G.popup('battery', 1120, 0.5); G.movePortal(0, 28, 10); G.say('gc: "1%. portal is on the popup."'); }
          },
        },
        {
          say: 'gc: "only two ceiling spikes. count them."',
          tick(s, p, G) {
            if (!s.g && p.onGround && p.tx >= 6) { s.g = 1; G.gravity(-1); G.flipScreen(99); G.say('gc: "flipped"'); }
            if (s.g === 1 && !s.v && p.tx >= 9) { s.v = 1; G.spikes(19, 20, 1, 'v'); G.say('gc: "four. we meant four."'); }
            if (s.g === 1 && p.tx >= 20) { s.g = 2; G.gravity(1); G.flipScreen(0); G.say('gc: "and back"'); }
            if (s.g === 2 && !s.a && p.onGround) { s.a = 1; G.collapse(28, 28, 13, 17); G.say('gc: "floor dropped the call"'); }
          },
        },
      ],
    },
    {
      title: 'Jump to latest',
      say: 'gc: "catch up rq. exit is at the end of row one. the hole is just old msgs."',
      taunt: 'Left on delivered.',
      fake: [0],
      map: latest(),
      hazards: LATEST_HZ,
      variants: [
        { // the checkpoint floor is crumble over spikes (visible from below); two spikes pop before the last drop
          map: latest(m => { m.fill(32, 34, 18, 18, 'C'); m.fill(32, 34, 19, 19, 'v'); }),
          tick: lastMsg(G => { G.spikes(38, 39, 24); G.say('gc: "new message: spikes"'); }),
        },
        { // an icicle over the checkpoint; the floor before the last drop is unsent into lava
          say: 'gc: "exit is end of row one. checkpoint is pinned. nothing hangs over it."',
          hazards: [...LATEST_HZ, { type: 'drop', x: 33, y: 12 }],
          tick: lastMsg(G => { G.collapse(37, 39, 25, 25); G.say('gc: "floor got unsent. the lava did not."'); }),
        },
        { // spikes pop past the checkpoint; the basement floor grows spikes under the drop
          say: 'gc: "exit is end of row one. the bottom is empty. no new msgs down there."',
          tick(s, p, G) {
            lastMsg(G => { G.spikes(41, 42, 30); G.say('gc: "soft landing down there. (spikes)"'); })(s, p, G);
            if (!s.k && fl2(p) && p.tx <= 36) { s.k = 1; G.spikes(29, 30, 17); G.say('gc: "checkpoint saves your spikes too"'); }
          },
        },
      ],
    },
    {
      title: 'Typing… for 9 minutes',
      say: 'gc: "typing..." Keep walking. The bubble is a bridge. Probably.',
      taunt: 'Message deleted. So were you.',
      map: build(m => { m.pit(12, 19); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      variants: [
        {
          tick(s, p, G) {
            if (!s.a && p.tx >= 7) { s.a = 1; bubble(G, 'typing...', 0.8); }
            if (s.a && !s.l && p.onGround && p.cy < 470) { s.l = 1; G.laser(120, 0.5); G.say('gc: "laser. keep typing."'); }
            if (!s.e && p.onGround && p.tx >= 21) { s.e = 1; G.spikes(28, 28, 12); G.say('gc: "one more"'); }
          },
        },
        {
          say: 'gc: "the bubble is a bridge. nothing swings over it."',
          hazards: [{ type: 'ball', x: 16, y: 0, len: 420, speed: 1.5 }],
          tick(s, p, G) {
            if (!s.a && p.tx >= 7) { s.a = 1; bubble(G, 'typing...', 0.8); }
            if (s.a && !s.l && p.onGround && p.cy < 470) { s.l = 1; G.laser(120, 0.5); G.say('gc: "something swings over it"'); }
            if (!s.e && p.onGround && p.tx >= 21) { s.e = 1; G.popup('battery', 1120, 0.5); G.movePortal(0, 28, 10); G.say('gc: "1%"'); }
          },
        },
        {
          say: 'gc: "bridge is safe. walk off the far end, the floor is there."',
          tick(s, p, G) {
            if (!s.a && p.tx >= 7) { s.a = 1; bubble(G, 'typing...', 0.8); }
            if (s.a && !s.l && p.onGround && p.cy < 470) { s.l = 1; G.laser(200, 0.5); G.collapse(20, 21, 13, 17); G.say('gc: "floor is not there. jump."'); }
            if (!s.e && p.onGround && p.tx >= 21) { s.e = 1; G.collapse(28, 28, 13, 17); G.say('gc: "that floor either"'); }
          },
        },
      ],
    },
    {
      title: 'Unsend that rn',
      say: 'gc: "climb. the platforms are permanent. your controls are too."',
      taunt: 'Unsent.',
      fake: [1],
      map: build(m => {
        m.fill(6, 9, 10, 10, 'F'); m.fill(12, 15, 8, 8, 'F'); m.fill(18, 21, 6, 6, 'F'); m.fill(24, 29, 4, 4, '#');
        m.put(27, 3, 'O'); m.put(3, 8, 'O'); m.put(2, 12, 'P');
      }),
      variants: [
        {
          tick(s, p, G) {
            if (!s.r) { s.r = 1; G.riser(125, 1.0); }
            if (!s.i && p.onGround && p.ty === 7) { s.i = 1; G.invert(true); G.say('gc: "message unsent. hands too."'); }
          },
        },
        {
          say: 'gc: "controls flip on the SECOND platform. plan for it."',
          tick(s, p, G) {
            if (!s.r) { s.r = 1; G.riser(125, 1.0); }
            if (!s.i && p.onGround && p.ty === 9) { s.i = 1; G.invert(true); G.say('gc: "first. we meant first."'); }
          },
        },
        {
          say: 'gc: "no inversion this time. your aura is safe."',
          tick(s, p, G) {
            if (!s.r) { s.r = 1; G.riser(125, 1.0); }
            if (!s.i && p.onGround && p.ty === 7) { s.i = 1; G.invert(true); G.flipScreen(99); G.dropHud(0.4); G.say('gc: "aura unsent"'); }
          },
        },
      ],
    },
    {
      title: 'Admin removed you',
      say: 'gc admin: "middle portal is real. end one is fake. stand still after."',
      taunt: 'Removed by admin.',
      troll: [0], fake: [1],
      map: build(m => { m.put(16, 12, 'O'); m.put(29, 12, 'O'); m.put(2, 12, 'P'); }),
      onTroll(s, p, G) {
        s.t = 1; G.card('WORLD CLEARED', '"admin: no"'); G.addPortal(2, 12); G.laser(-260, 0.8);
        G.hazard({ type: 'ball', x: 6, y: 1, len: 454, speed: 1.5 }); bubble(G, 'verifying...', 0.5);
      },
      variants: [
        {},
        {
          say: 'gc admin: "middle portal. then wait for verification. do not move."',
          onTroll(s, p, G) {
            s.t = 1; G.card('WORLD CLEARED', '"admin: nah"'); G.addPortal(2, 12); G.riser(60, 1.0);
            G.hazard({ type: 'ball', x: 6, y: 1, len: 454, speed: 1.5 }); bubble(G, 'verifying...', 0.5);
          },
        },
        {
          say: 'gc admin: "the floor near spawn is the safest floor in the game"',
          onTroll(s, p, G) {
            s.t = 1; G.card('WORLD CLEARED', '"admin: lol"'); G.addPortal(2, 12); G.laser(-260, 0.8); G.set(3, 9, 13, 'C');
            G.hazard({ type: 'ball', x: 6, y: 1, len: 454, speed: 1.5 }); bubble(G, 'verifying...', 0.5);
          },
        },
      ],
    },
    {
      title: 'Pinned message (lie)',
      say: 'gc: "admin pinned a checkpoint. stand on it. you earned a break."',
      taunt: 'Unpinned.',
      // the checkpoint is real enough to shout; the icicle over it only kills whoever stops to enjoy it
      map: build(m => { m.pit(9, 11); m.fill(12, 15, 13, 13, '['); m.pit(19, 21); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      hazards: [{ type: 'flag', x: 16, y: 12, line: 'gc: "checkpoint unpinned. it was never pinned."' }, { type: 'drop', x: 16, y: 0 }],
      variants: [
        { tick(s, p, G) { if (!s.a && p.tx >= 24) { s.a = 1; G.spikes(27, 27, 12); G.say('gc: "admin left the chat"'); } } },
        {
          say: 'gc: "checkpoint is real. the admin said so. the admin is me."',
          tick(s, p, G) {
            if (!s.l && p.tx >= 18) { s.l = 1; G.laser(170, 0.6); G.say('gc: "checkpoint activated something. probably fine."'); }
            if (!s.a && p.tx >= 24) { s.a = 1; G.collapse(27, 27, 13, 17); G.say('gc: "floor unpinned too"'); }
          },
        },
        {
          say: 'gc: "no popups after the checkpoint. we are classy now."',
          tick(s, p, G) { if (!s.a && p.tx >= 17) { s.a = 1; G.popup('battery', 1150, 0.5); G.movePortal(0, 28, 10); G.say('gc: "checkpoint drained your aura. portal is on the popup."'); } },
        },
      ],
    },
    {
      title: 'Screenshotted & leaked',
      say: 'gc: "someone is screenshotting. hide under the roofs. the belts do not care."',
      taunt: 'Screenshotted. Posted. Ratioed.',
      // two cameras sweep two roofed tunnels; the beam only reaches the floor through the 2-tile gap in each roof, and the
      // belt underneath means nobody waits inside. Leaving tunnel one freezes the picture (not the game) over the end trap.
      map: build(m => {
        m.fill(9, 17, 7, 7, '#'); m.fill(22, 30, 7, 7, '#'); m.fill(9, 17, 10, 10, '#'); m.fill(22, 30, 10, 10, '#');
        m.fill(13, 14, 10, 10, '.'); m.fill(26, 27, 10, 10, '.'); m.fill(9, 17, 13, 13, ']'); m.fill(22, 29, 13, 13, ']');
        m.put(2, 12, 'P'); m.put(30, 12, 'O');
      }),
      hazards: [{ type: 'cam', x: 12, y: 7, a0: -0.8, a1: 0.65, speed: 1.2 }, { type: 'cam', x: 25, y: 7, a0: -0.8, a1: 0.65, speed: 1.2 }],
      variants: [
        { tick(s, p, G) { if (!s.l && p.onGround && p.tx >= 18 && p.tx <= 21) { s.l = 1; G.lag(0.7); G.say('gc: "screenshot taken. app froze. you did not."'); } } },
        {
          say: 'gc: "nothing hangs between the tunnels. stop there, breathe, admire the screenshot."',
          hazards: [{ type: 'cam', x: 12, y: 7, a0: -0.8, a1: 0.65, speed: 1.2 }, { type: 'cam', x: 25, y: 7, a0: -0.8, a1: 0.65, speed: 1.2 }, { type: 'drop', x: 19, y: 0 }],
          tick(s, p, G) { if (!s.l && p.onGround && p.tx >= 18 && p.tx <= 21) { s.l = 1; G.lag(0.7); G.say('gc: "app froze. the icicle did not."'); } },
        },
        {
          say: 'gc: "floor between the tunnels is regular floor. regular. floor."',
          map: build(m => {
            m.fill(9, 17, 7, 7, '#'); m.fill(22, 30, 7, 7, '#'); m.fill(9, 17, 10, 10, '#'); m.fill(22, 30, 10, 10, '#');
            m.fill(13, 14, 10, 10, '.'); m.fill(26, 27, 10, 10, '.'); m.fill(9, 29, 13, 13, ']');
            m.put(2, 12, 'P'); m.put(30, 12, 'O');
          }),
          tick(s, p, G) { if (!s.l && p.onGround && p.tx >= 18 && p.tx <= 21) { s.l = 1; G.lag(0.7); G.say('gc: "app froze. the belt did not."'); } },
        },
      ],
    },
    {
      // 14 Doomscroll (64x18, scrolls right): a glass step you can probe, a lava pit with a window mid-way, "regular floor" that
      // crumbles into lava, a camera over a gapped lava bridge (the roof is the only shadow), a fake exit on a pedestal, a belt
      // that feeds a lava pit, and a basin where the wings are the only way across.
      title: '3 AM doomscroll',
      say: 'gc: "scroll right. the glass holds, the floor is floor, the camera is off."',
      taunt: 'Doomscrolled.',
      fake: [0],
      map: build(m => {
        m.put(2, 12, 'P'); m.fill(4, 5, 11, 11, 'w');
        m.lava(6, 13); m.fill(9, 10, 13, 13, 'w');
        m.lava(16, 18, 14, 17); m.fill(16, 18, 13, 13, 'C');
        m.lava(22, 34); m.fill(22, 34, 13, 13, '#'); m.put(23, 13, '~'); m.put(31, 13, '~');
        m.fill(27, 29, 3, 3, '#'); m.fill(28, 30, 7, 7, '#');
        m.put(37, 12, '#'); m.put(37, 11, 'O');
        m.fill(39, 42, 13, 13, ']'); m.lava(43, 46); m.lava(47, 50, 14, 17);
        m.pit(51, 62); m.lava(51, 62, 16, 17); m.fill(51, 53, 15, 15, '#'); m.put(53, 14, 'j'); m.fill(61, 62, 15, 15, '#'); m.put(62, 14, 'O');
      }, 64, 18),
      hazards: [{ type: 'cam', x: 28, y: 3, a0: -0.6, a1: 0.6, speed: 1.2 }],
      variants: [
        {
          tick(s, p, G) {
            if (!s.a && p.tx >= 39) { s.a = 1; G.say('gc: "belt is a free ride. sit back."'); }
            if (!s.b && p.tx >= 51) { s.b = 1; G.say('gc: "wings are decorative. just jump."'); }
          },
        },
        {
          say: 'gc: "scroll right. nothing hangs over the landing. the camera is for vibes."',
          hazards: [{ type: 'cam', x: 28, y: 3, a0: -0.6, a1: 0.6, speed: 1.2 }, { type: 'drop', x: 14, y: 0 }],
          tick(s, p, G) { if (!s.a && p.tx >= 39) { s.a = 1; G.say('gc: "belt is a free ride. sit back."'); } },
        },
        {
          say: 'gc: "scroll right. the landing after the belt is the most solid floor in the game."',
          tick(s, p, G) { if (!s.a && p.tx >= 39) { s.a = 1; G.set(47, 50, 13, 'C'); G.say('gc: "most. not fully."'); } },
        },
      ],
    },
    {
      // 15 Thread (48x36, scrolls both ways): a bottom corridor of islands over lava (checkpoint that leaves, belt that pulls you
      // back into the lava, fake exit at foot height), an elevator up a shaft, a grip wall to the top floor, then back left
      // across falling platforms and a saw lane to the real exit.
      title: '1/47 🧵',
      say: 'gc: "long thread. checkpoint on the second island. elevator at the end. exit is up top."',
      taunt: 'Thread locked.',
      fake: [1],
      movers: [{ x0: 41, x1: 41, y: 29, y1: 18, w: 4, speed: 150 }],
      map: build(m => {
        m.put(2, 30, 'P'); m.lava(8, 46);
        m.ledge(9, 12, 30); m.ledge(16, 19, 30, 'C'); m.ledge(22, 25, 30, '['); m.ledge(28, 33, 30); m.put(32, 30, 'O'); m.ledge(35, 38, 30);
        m.put(45, 19, '#'); m.fill(46, 46, 3, 30, 'H');
        m.ledge(28, 43, 5); m.ledge(22, 23, 5, 'F'); m.ledge(1, 19, 5); m.put(1, 4, 'O');
      }, 48, 36),
      hazards: [{ type: 'flag', x: 17, y: 30, line: 'gc: "checkpoint left the thread. it was never in it."' }, { type: 'saw', x0: 9, y0: 4.45, x1: 18, y1: 4.45, speed: 1.2 }],
      variants: [
        { tick(s, p, G) { if (!s.a && p.ty <= 6 && p.tx >= 40) { s.a = 1; G.say('gc: "top floor is solid. all of it. run."'); } } },
        {
          say: 'gc: "checkpoint is pinned. admin confirmed. nothing above it."',
          map: build(m => {
            m.put(2, 30, 'P'); m.lava(8, 46);
            m.ledge(9, 12, 30); m.ledge(16, 19, 30); m.ledge(22, 25, 30, '['); m.ledge(28, 33, 30); m.put(32, 30, 'O'); m.ledge(35, 38, 30);
            m.put(45, 19, '#'); m.fill(46, 46, 3, 30, 'H');
            m.ledge(28, 43, 5); m.ledge(22, 23, 5, 'F'); m.ledge(1, 19, 5); m.put(1, 4, 'O');
          }, 48, 36),
          hazards: [{ type: 'flag', x: 17, y: 30, line: 'gc: "checkpoint left the thread. it was never in it."' }, { type: 'drop', x: 17, y: 0 }, { type: 'saw', x0: 9, y0: 4.45, x1: 18, y1: 4.45, speed: 1.2 }],
          tick(s, p, G) { if (!s.a && p.ty <= 6 && p.tx >= 40) { s.a = 1; G.say('gc: "top floor is solid. all of it. run."'); } },
        },
        {
          say: 'gc: "top floor is premium. solid. we paid extra."',
          tick(s, p, G) { if (!s.a && p.ty <= 6 && p.tx >= 40) { s.a = 1; G.set(32, 43, 5, 'C'); G.say('gc: "premium crumble. keep moving."'); } },
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
