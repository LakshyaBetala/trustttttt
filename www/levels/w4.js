// World 4 "Cooked": everything is on fire. Gravity flips, inverted hands, blackouts, screen flips, fast saws,
// wrecking balls, cannons, crumble/falling platforms over acid, and a narrator who lies about which way is up.
(function (root) {
  'use strict';
  const { build, defineWorld } = root;
  const T = 40, lerp = (a, b, t) => a + (b - a) * t;

  // Mirror of the engine's ball/saw motion so bots (and tells) can read hazard positions from `s.hz`.
  const hzPos = (h, t) => {
    if (h.type === 'ball') { const a = (h.amp || 1.1) * Math.sin(t * h.speed); return { x: h.x * T + Math.sin(a) * h.len, y: h.y * T + Math.cos(a) * h.len }; }
    const u = (1 - Math.cos(t * h.speed)) / 2; return { x: lerp(h.x0 * T, h.x1 * T, u), y: lerp(h.y0 * T, h.y1 * T, u) };
  };
  // track(s, spec): register a hazard spec (static ones with t0 = 0, runtime ones at the time they were added).
  const track = (s, spec, t0 = 0) => { (s.hzSpec = s.hzSpec || []).push({ ...spec, t0 }); };
  const expose = (s, dt) => {
    s.ht = (s.ht || 0) + dt;
    s.hz = (s.hzSpec || []).map(h => {
      const t = (h.phase || 0) + s.ht - h.t0 - dt, q = hzPos(h, t), o = hzPos(h, t - dt);
      return { spec: h, x: q.x, y: q.y, vx: (q.x - o.x) / dt, vy: (q.y - o.y) / dt };
    });
  };

  const BALL = (x, extra) => ({ type: 'ball', x, y: 1, len: 440, speed: 2.0, ...extra });
  const SAW = (x0, x1, y = 12.45, speed = 7) => ({ type: 'saw', x0, y0: y, x1, y1: y, speed });
  const sawLevel = (hz, more) => ({ hazards: hz, tick(s, p, G, dt) { if (!s.hzSpec) hz.forEach(h => track(s, h)); expose(s, dt * (p.tempo || 1)); if (more) more(s, p, G, dt); } }); // mirrors run on hazard time (world tempo)
  // Variant ticks replace the sublevel tick on merge, so shared per-sublevel logic lives in these factories.
  const heat = (x0, x1, line, extra) => (s, p, G) => {
    if (!s.c && p.tx >= 4) { s.c = 1; G.card('COOKED', 'everything is fine'); }
    if (!s.a && p.tx >= 12) { s.a = 1; G.spikes(x0, x1, 12); if (extra) extra(G); G.say(line); }
  };
  const upside = (x0, x1, end) => (s, p, G) => {
    if (!s.g && p.onGround && p.tx >= 4) { s.g = 1; G.gravity(-1); G.flipScreen(99); G.spikes(x0, x1, 1, 'v'); G.say('Up is down. Screen too. The ceiling has teeth.'); }
    if (s.g === 1 && p.cx >= 1000) { s.g = 2; end(G); }
  };

  const DROP = (x, y) => ({ type: 'drop', x, y });
  const CAM = (x, a0, a1, speed, phase = 0) => ({ type: 'cam', x, y: 5, a0, a1, speed, phase });
  // Cameras: mirror of the engine's sweep so bots can wait for the shade. s.cam[i] = { a: beam angle from straight down, da: its change }.
  const camLevel = (hz, more) => ({ hazards: hz, tick(s, p, G, dt) {
    const hdt = dt * (p.tempo || 1); s.ht = (s.ht || 0) + hdt; // hazard time (world tempo)
    const ang = (h, t) => h.a0 + (h.a1 - h.a0) * (0.5 + 0.5 * Math.sin(t * h.speed));
    s.cam = hz.filter(h => h.type === 'cam').map(h => { const t = s.ht + (h.phase || 0), a = ang(h, t - hdt); return { a, da: a - ang(h, t - 2 * hdt) }; });
    if (more) more(s, p, G, dt);
  } });
  const ride = (x, fn) => (s, p, G) => { if (!s.r && p.tx >= x) { s.r = 1; fn(G); } };

  // Multi-screen maps (v1.3). The glass door (x=16) and the glass bridge (x=23..25) share the window clock: the door only
  // opens while the bridge is off, so the tell is "door opens, wait, bridge lights". Lava sits under every trap.
  const mapA = ({ crumble: [c0, c1], belt }) => build(m => {
    m.fill(16, 16, 0, 9, '#'); m.fill(16, 16, 10, 12, 'w');
    m.lava(20, 26); m.fill(23, 25, 13, 13, 'w');
    if (belt) m.fill(27, 31, 13, 13, '[');
    m.lava(c0, c1); m.fill(c0, c1, 13, 13, 'C');
    m.lava(56, 68); m.ledge(56, 68, 11); m.fill(61, 65, 4, 4, '#'); m.fill(61, 62, 7, 7, '#'); // the small block shades the bridge left of x=2500
    m.fill(73, 80, 13, 13, ']'); m.lava(81, 83);
    m.put(2, 12, 'P'); m.put(34, 12, 'O'); m.put(90, 12, 'O');
  }, 96, 18);
  const hzA = phase => [{ type: 'flag', x: 8, y: 12, line: 'Checkpoint had somewhere to be. Three screens is a lot.' }, { type: 'npc', x: 12, y: 12 }, { type: 'cam', x: 63, y: 4, a0: -0.7, a1: 0.8, speed: 1.2, phase }];
  // Zig-zag: bottom corridor right (plateau, wings, lava basin, belt into the lift shaft), lift + grip wall up, top corridor left.
  const mapB = ({ crumble: [c0, c1], pillar }) => build(m => {
    m.fill(1, 62, 0, 1, '#'); m.fill(1, 57, 15, 17, '#');
    m.fill(14, 23, 28, 30, '#'); m.put(21, 27, 'j'); m.lava(24, 33);
    if (pillar) m.fill(29, 30, 30, 30, 'F');
    m.fill(42, 50, 31, 31, ']'); m.lava(53, 61, 32); m.fill(53, 61, 31, 31, '.');
    m.fill(62, 62, 10, 30, 'H'); m.fill(59, 59, 13, 19, 'H'); // shaft wall + a grip pillar: a chimney above the lift
    m.fill(28, 33, 13, 14, '#'); m.fill(c0, c1, 15, 15, 'C'); m.fill(c0, c1, 16, 17, '~');
    m.fill(16, 26, 15, 15, '['); m.fill(20, 21, 15, 17, '~');
    m.put(2, 30, 'P'); m.put(12, 14, 'O'); m.put(50, 14, 'O');
  }, 64, 36);
  const LIFT = { x0: 53, x1: 53, y: 25, y1: 32, w: 6, speed: 120 }; // y1 = lava surface: the lift bottoms out in the lava

  // W4-8 lava run (96×22): bottom lane → lift → top lane → drop → furnace climb. Each trap sets up the next: the belt
  // throws you at a pit, the crumble bridge only ends on the step, the step is the one spot the cannon's shots pass under
  // you, the next bridge crumbles so you cannot wait out a shot on it (and ends in a lava tile, so nobody stands in the
  // cannon's mouth), the landing's checkpoint sits under an icicle right where you would wait for the lift, the top belts
  // feed a pit and icicles, and the furnace cannon guards the drop and the middle of the climb while acid comes up behind you.
  const mapC = ({ step3 = '#', floor = '#' } = {}) => build(m => {
    m.ceiling(); m.fill(1, 36, 1, 11, '#'); m.fill(34, 36, 9, 11, '.'); // rock over the bottom lane, icicle alcove over the checkpoint
    m.fill(4, 9, 17, 17, ']'); m.lava(10, 11); m.fill(13, 18, 17, 17, 'C'); m.lava(13, 18, 18); // belt, pit, crumble bridge
    m.fill(19, 24, 16, 16, '#'); m.fill(25, 31, 17, 17, 'C'); m.lava(25, 31, 18); m.lava(32, 32); m.fill(33, 36, 16, 16, '#'); // step, cannon bridge, landing
    m.fill(37, 39, 9, 18, '.'); m.lava(37, 39, 19); m.fill(40, 76, 9, 21, '#'); // lift shaft, top lane rock
    m.fill(44, 51, 9, 9, ']'); m.lava(52, 55, 9, 11); m.fill(57, 64, 9, 9, ']'); // belt into a pit, belt under icicles
    m.lava(65, 72, 10, 11); m.fill(65, 68, 9, 9, 'C'); m.lava(69, 70, 9, 9); m.fill(71, 72, 9, 9, 'C'); // crumble, gap, crumble
    m.fill(77, 84, 17, 17, floor); m.lava(77, 84, 18); m.lava(85, 94); // furnace floor and pool
    m.fill(86, 89, 14, 14, '#'); m.fill(91, 94, 11, 11, '#'); m.fill(86, 89, 8, 8, step3); m.fill(91, 94, 5, 5, '#'); // the climb
    m.put(2, 16, 'P'); m.put(93, 4, 'O');
  }, 96, 22);
  const hzC = extra => [
    { type: 'cannon', x: 33, y: 16, dir: -1 }, // set in the landing's face, firing down the cannon bridge
    { type: 'flag', x: 35, y: 15, line: 'checkpoint saw the icicle and dipped. respect.' }, DROP(35, 8),
    DROP(59, 0), DROP(62, 0), // stand still on the belt (as told) and these land on you
    { type: 'cannon', x: 95, y: 9, dir: -1 }, // furnace: shots skim under the top lane's edge and between the 2nd and 3rd ledge
    ...(extra || []),
  ];
  const once = (s, k, cond, fn) => { if (!s[k] && cond) { s[k] = 1; fn(); } };
  const lavaRun = extra => (s, p, G, dt) => {
    once(s, 'b', p.tx >= 19 && p.ty >= 13, () => G.say("cannon's decorative. the bridge is load-bearing. stroll."));
    once(s, 'e', p.tx >= 33 && p.ty >= 13, () => G.say("lift's here. it waits for you. (it does not.)"));
    once(s, 'u', p.tx >= 44 && p.ty <= 8, () => G.say('belts do the walking. stand still. let them cook.'));
    once(s, 'x', p.tx >= 73 && p.ty <= 8, () => G.say("exit's downstairs. just drop. it's giving cozy."));
    // acid at 180 px/s: a steady climber stays ~1.1 s ahead of it, a pause on every ledge does not
    once(s, 'r', p.tx >= 77 && p.ty >= 10, () => { G.riser(180, 0.3); G.card('FLOOR IS LAVA', 'it heard you land'); G.say("ok exit's upstairs. acid's coming up too. climb."); });
    if (extra) extra(s, p, G, dt);
  };

  defineWorld('Cooked', 'the floor is lava. so is everything else.', [
    {
      title: 'Mid heat, mid you',
      say: "Welcome to Cooked. Nothing's on fire yet. (Lie.)",
      taunt: 'Lightly toasted.',
      map: build(m => { m.pit(9, 10); m.pit(26, 27); m.fill(6, 8, 13, 13, 'F'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }), // no hesitating at the first gap; the pop-up spikes punish a late jump
      variants: [
        { say: 'Two gaps. Zero spikes. Honest.', tick: heat(16, 17, 'Spikes are a form of fire. Legally.') },
        { say: 'The middle is safe. Walk it.', tick: heat(17, 18, 'The middle is on fire now. My bad.') },
        { say: 'Skip the jump. Save your energy.', tick: heat(16, 18, 'Floor behind you is gone too. Whatever.', G => G.collapse(5, 7, 13, 17)) },
      ],
    },
    {
      title: 'Which way is up, bro',
      say: "Gravity's fine. Up is up. Don't overthink it.",
      taunt: 'Up was down. Classic.',
      map: build(m => { m.ceiling(); m.spikes(24, 26); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      variants: [
        { tick: upside(13, 14, G => { G.gravity(1); G.flipScreen(0); G.say('Gravity restored. You fall now. Hope the floor is ok.'); }) },
        { say: 'Gravity will NOT flip this time. Promise.', tick: upside(14, 15, G => { G.gravity(1); G.flipScreen(0); G.say('Jk. Down you go.'); }) },
        { say: 'Gravity comes back at the end. Pinky promise.', tick: upside(13, 15, G => { G.movePortal(0, 30, 1); G.say('It does not. Portal came to you instead.'); }) },
      ],
    },
    {
      title: 'The floor is lava (real)',
      say: 'Platforms fall when you step. Acid rises. Hold nothing back.',
      taunt: 'Floor said bye.',
      map: build(m => { m.pit(5, 26); m.fill(9, 11, 13, 13, 'F'); m.fill(15, 17, 13, 13, 'F'); m.fill(21, 23, 13, 13, 'F'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      variants: [
        { tick(s, p, G) { if (!s.r) { s.r = 1; G.riser(75, 1.5); } } },
        { say: "Acid's off today. Chill. Take the scenic route.", tick(s, p, G) { if (!s.r) { s.r = 1; G.laser(260, 0.8); G.say('Acid off. Laser on. Scenic.'); } } },
        { tick(s, p, G) { if (!s.r) { s.r = 1; G.riser(75, 1.5); } if (!s.d && p.tx >= 8) { s.d = 1; G.dark(99); G.card('LOW POWER MODE', 'platforms not included'); } } },
      ],
    },
    {
      title: 'Left is right now',
      say: 'Left is left. Right is right. Saws are saws.',
      taunt: 'Wrong hand. Wrong saw.',
      map: build(m => { m.pit(6, 7); m.pit(26, 27); m.fill(23, 25, 13, 13, 'F'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }), // land the saw jump on falling floor, straight into the last gap
      variants: [
        { ...sawLevel([SAW(13, 15)], (s, p, G) => { if (!s.inv && p.tx >= 4) { s.inv = true; G.invert(true); G.say('Left is right. Right is left. Saw is saw.'); } }) },
        { ...sawLevel([SAW(20, 22)], (s, p, G) => { if (!s.inv && p.tx >= 4) { s.inv = true; G.invert(true); G.say('Hands swapped. Saw moved. You noticed, right?'); } }) },
        {
          say: 'Two saws. One brain. Good luck.',
          ...sawLevel([SAW(13, 15), SAW(20, 22)], (s, p, G) => {
            if (!s.inv && p.tx >= 4) { s.inv = true; G.invert(true); G.say('Hands swapped.'); }
            if (s.inv && !s.un && p.tx >= 24) { s.un = 1; s.inv = false; G.invert(false); G.say('Hands back. Just as you got used to it.'); }
          }),
        },
      ],
    },
    {
      title: 'Ball is life (yours)',
      say: 'The ball is on fire. So is the floor. So are you. Wait for it.',
      taunt: 'Bodied by a ball.',
      map: build(m => { m.fill(21, 27, 13, 13, 'C'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }), // past the second ball the floor crumbles: chain both timings, no recovering
      variants: [
        { ...sawLevel([BALL(10), BALL(20)]) },
        { say: 'Balls are slow. Just run under.', ...sawLevel([BALL(13), BALL(23)]) },
        {
          say: 'One ball. Nothing else. Swear.',
          ...sawLevel([BALL(16, { amp: 1.3 })], (s, p, G) => { if (!s.k && p.tx >= 19) { s.k = 1; G.crusher(1080); G.say('Nothing else except the ceiling. Hop it.'); } }),
        },
      ],
    },
    {
      title: 'Hold it (again) (bestie)',
      say: 'Release on the first spring, hold on the second. On my life.',
      taunt: 'You trusted. Again.',
      map: build(m => {
        m.put(6, 12, 'S'); m.fill(11, 11, 7, 12, '#'); m.fill(16, 29, 4, 4, 'v'); m.put(20, 12, 'S'); m.spikes(21, 22);
        m.put(2, 12, 'P'); m.put(28, 12, 'O');
      }),
      variants: [
        { tick(s, p, G) { if (!s.a && p.onGround && p.tx >= 14) { s.a = 1; G.dark(99); G.card('LOW POWER MODE', 'the ceiling is still there'); } } },
        { tick(s, p, G) { if (!s.a && p.onGround && p.tx >= 14) { s.a = 1; G.flipScreen(99); G.say('Screen flipped. Spikes are now on the floor. (They are not.)'); } } },
        {
          say: 'Hold both springs. The ceiling spikes are decorative.',
          tick(s, p, G) {
            if (!s.a && !p.onGround && p.tx >= 19) { s.a = 1; G.lag(0.6); G.say('Reconnecting...'); }
            if (!s.b && p.tx >= 26) { s.b = 1; G.popup('rate', 950, 0.5); G.say('Rate this trap before you leave. Quickly.'); }
          },
        },
      ],
    },
    {
      title: 'In my crumble era',
      say: "Bridge crumbles. Saws are fast. Don't stop. Don't think.",
      taunt: 'You stopped. Or thought.',
      map: build(m => { m.pit(5, 26); m.fill(5, 26, 13, 13, 'C'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      variants: [
        { ...sawLevel([SAW(10, 13), SAW(16, 19)]) },
        { say: 'First saw is gone. Walk the start.', ...sawLevel([SAW(16, 19), SAW(22, 24)]) },
        { say: 'No saws in the middle. Also nothing behind you.', ...sawLevel([SAW(10, 13), SAW(22, 24)], (s, p, G) => { if (!s.l && p.tx >= 5) { s.l = 1; G.laser(260, 1.2); G.say('Something is behind you.'); } }) },
      ],
    },
    {
      title: "Touch grass (it's lava)",
      say: 'lava run. bridges hold. checkpoint halfway. lava stays down. no cap.',
      taunt: 'touched lava. not grass.',
      map: mapC(),
      movers: [{ x0: 37, x1: 37, y: 18, y1: 8, w: 3, speed: 280 }], // dips below the landing (hop on low), tops out above the top lane
      hazards: hzC(),
      tick: lavaRun(),
      variants: [
        {},
        { // the lift's top is not a rest stop, and the third step of the climb is crumble
          say: 'lava run. top of the lift is a chill zone. sit. touch grass.',
          map: mapC({ step3: 'C' }), hazards: hzC([DROP(42, 0)]),
          tick: lavaRun((s, p, G) => once(s, 'k', p.tx >= 40 && p.ty <= 8, () => G.say('chill zone. sit for a sec. you earned it.'))),
        },
        { // the first top belt flips under you and feeds the lift shaft, and the furnace floor crumbles
          say: 'lava run. belts only go right. it is literally the law.',
          map: mapC({ floor: 'C' }),
          tick: lavaRun((s, p, G) => once(s, 'v', p.tx >= 44 && p.ty <= 8, () => { G.set(44, 51, 9, '['); G.say("belt's in its villain era. run it."); })),
        },
      ],
    },
    {
      title: '1% battery energy',
      say: 'Cannon on the right. Bullets are slow. Jump late.',
      taunt: 'Jumped late. As instructed.',
      // portal 7 tiles short of the cannon: a bullet spawning next to the portal would give no tell
      map: build(m => { m.pit(15, 16); m.put(2, 12, 'P'); m.put(25, 12, 'O'); }),
      variants: [
        { hazards: [{ type: 'cannon', x: 30, y: 12, dir: -1, every: 1.4 }], tick(s, p, G) { if (!s.d && p.tx >= 6) { s.d = 1; G.dark(99); G.card('LOW POWER MODE', 'bullets still full brightness'); } } },
        { say: 'Bullets are faster today. Jump early.', taunt: 'Jumped early. As instructed.', hazards: [{ type: 'cannon', x: 30, y: 12, dir: -1, every: 1.1, speed: 460 }], tick(s, p, G) { if (!s.d && p.tx >= 6) { s.d = 1; G.flipScreen(99); G.say('Low power mode flips the screen. Known issue.'); } } },
        { hazards: [{ type: 'cannon', x: 30, y: 12, dir: -1, every: 1.4, speed: 520 }], tick(s, p, G) { if (!s.d && p.tx >= 6) { s.d = 1; G.dark(99); } if (!s.l && p.tx >= 12) { s.l = 1; G.lag(0.5); G.say('Reconnecting... bullets do not wait.'); } } },
      ],
    },
    {
      title: 'Upside down & cooked',
      say: 'Ceiling run. Saws up there. Jump means down. Or up. Figure it out.',
      taunt: 'Down is up. Dead is dead.',
      map: build(m => { m.ceiling(); m.spikes(24, 26); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      variants: [
        { ...sawLevel([SAW(12, 13, 1.55)], (s, p, G) => {
          if (!s.g && p.onGround && p.tx >= 3) { s.g = 1; G.gravity(-1); G.say('Up. Saw ahead. Jump is now a drop.'); }
          if (s.g === 1 && p.cx >= 940) { s.g = 2; G.gravity(1); G.say('Down. Mind the spikes you cannot land on.'); }
        }) },
        { say: 'No hand swap this time. Only gravity.', ...sawLevel([SAW(18.3, 19, 1.55)], (s, p, G) => {
          if (!s.g && p.onGround && p.tx >= 3) { s.g = 1; s.inv = true; G.gravity(-1); G.invert(true); G.say('Gravity AND hands. Cope.'); }
          if (s.g === 1 && p.cx >= 940) { s.g = 2; G.gravity(1); G.say('Hands stay swapped. Gravity does not.'); }
        }) },
        { say: 'One saw. Lights on. Easy mode.', ...sawLevel([SAW(12, 13, 1.55), SAW(18.3, 19, 1.55)], (s, p, G) => {
          if (!s.g && p.onGround && p.tx >= 3) { s.g = 1; G.gravity(-1); G.flipScreen(99); G.dark(99); G.say('Two saws. Lights off. Screen flipped. Easy.'); }
          if (s.g === 1 && p.cx >= 940) { s.g = 2; G.gravity(1); G.flipScreen(0); G.say('Lights still off. Enjoy the landing.'); }
        }) },
      ],
    },
    {
      title: 'World 5 (jk) (jk)',
      say: 'Last one. Portal on the right. No tricks. I grew as a person.',
      taunt: 'Growth was cap.',
      troll: [0],
      map: build(m => { m.spikes(12, 13); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      tick(s, p, G, dt) { expose(s, dt * (p.tempo || 1)); },
      onTroll(s, p, G) { s.t = 1; G.card('WORLD 5', '"lol no"'); G.addPortal(2, 12); G.set(11, 17, 13, 'C'); G.laser(-120, 0.8); const b = BALL(15); G.hazard(b); track(s, b, s.ht - 1 / 120); G.say("Real one's at spawn. Bridge crumbles. Ball's on fire. Laser's slow. Go."); },
      variants: [
        {},
        { say: 'Last one. This time the portal is real. Fr fr.', onTroll(s, p, G) { s.t = 1; G.card('WORLD 5', '"you wish"'); G.addPortal(2, 12); G.set(18, 24, 13, 'C'); G.laser(-120, 0.8); const b = BALL(13); G.hazard(b); track(s, b, s.ht - 1 / 120); G.say('It was not. Back to spawn. Mind the ball.'); } },
        { onTroll(s, p, G) { s.t = 1; G.card('WORLD 5', '"almost"'); G.addPortal(2, 12); G.set(9, 14, 13, 'C'); G.laser(-120, 0.8); G.flipScreen(99); const b = BALL(12); G.hazard(b); track(s, b, s.ht - 1 / 120); G.say('Spawn. Ball over the spikes. Screen upside down. You got this.'); } },
      ],
    },
    {
      title: 'Free ride (not free)',
      say: 'Conveyor to the portal. Stand still. Let the belt do the work.',
      taunt: 'Stood still. As instructed.',
      // icicles: the high ones miss a steady walker even on a reversed belt (220 px/s); the low one only misses a runner
      map: build(m => { m.ceiling(); m.pit(14, 15); m.fill(4, 13, 13, 13, ']'); m.fill(16, 26, 13, 13, ']'); m.fill(8, 10, 7, 7, '#'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      hazards: [DROP(9, 7), DROP(13, 0), DROP(19, 0), DROP(23, 0), DROP(26, 0), { type: 'flag', x: 19, y: 12, line: 'Checkpoints are not real. The belt is. Kinda.' }],
      variants: [
        { tick: ride(19, G => { G.set(16, 26, 13, '['); G.say('Belt reversed. Walk. Do not stop under the pointy bits.'); }) },
        { say: 'Icicles only fall if you look at them. Do not look.', taunt: 'You looked. I said do not look.', tick: ride(12, G => { G.set(12, 13, 13, '['); G.set(16, 26, 13, '['); G.dark(99); G.card('LOW POWER MODE', 'belt runs backwards to save power'); }) },
        { say: 'Belt is one-way. Physics. Look it up.', taunt: 'One-way belt. Wrong way. Physics.', tick: ride(19, G => { G.set(16, 26, 13, '['); G.flipScreen(99); G.say('Belt reversed. Screen reversed. Cancels out. (It does not.)'); }) },
      ],
    },
    {
      title: 'Main character on CCTV',
      say: 'Two cameras. Red line kills. Hide under the blocks. Portal is real. I checked.',
      taunt: 'Caught in 4K.',
      troll: [0],
      // each camera's beam is cut by the floating block beside it: the floor under that block is the only way past
      map: build(m => {
        m.ceiling(); m.pit(14, 15);
        m.fill(6, 10, 5, 5, '#'); m.fill(10, 11, 11, 11, '#');
        m.fill(21, 25, 5, 5, '#'); m.fill(20, 21, 11, 11, '#');
        m.fill(22, 25, 13, 13, '[');
        m.fill(5, 6, 1, 1, 'v'); m.fill(16, 17, 1, 1, 'v');
        m.put(2, 12, 'P'); m.put(30, 12, 'O');
      }),
      ...camLevel([CAM(8, -0.3, 0.8, 1.2, 2), CAM(23, -0.8, 0.7, 1.0)]),
      onTroll(s, p, G) { s.t = 1; G.card('CAUGHT', 'in 4K'); G.gravity(-1); G.invertFor(2.2); G.addPortal(2, 1); G.laser(-200, 0.6); G.say('Portal was footage. Real one: spawn, on the ceiling. Hands flipped for a sec.'); },
      variants: [
        {},
        { say: 'Cameras are off today. Budget cuts. Walk it.', onTroll(s, p, G) { s.t = 1; G.card('CAUGHT', 'in 4K'); G.gravity(-1); G.invertFor(2.2); G.addPortal(2, 1); G.laser(-170, 0.6); G.dark(99); G.say('Budget cuts hit the lights too. Hands flipped for a sec. Ceiling. Spawn. Go.'); } },
        { onTroll(s, p, G) { s.t = 1; s.inv = true; G.card('CAUGHT', 'in 4K'); G.gravity(-1); G.addPortal(2, 1); G.laser(-170, 0.6); G.invert(true); G.flipScreen(99); G.say('Upstairs. Hands swapped. Screen swapped. Spawn. Hurry.'); } },
      ],
    },
    {
      title: 'Three screens, no plan',
      say: 'Three screens. Glass door opens? Go. The glass bridge is always on.',
      taunt: 'Scrolled past the point.',
      map: mapA({ crumble: [38, 42] }),
      fake: [0],
      ...camLevel(hzA(0)),
      variants: [
        {},
        {
          say: 'Exit is on screen one. Three screens was clickbait.',
          map: mapA({ crumble: [44, 48], belt: true }), fake: [], troll: [0], ...camLevel(hzA(2.5)),
          onTroll(s, p, G) { s.t = 1; G.card('EXIT', 'screen one edition'); G.laser(180, 1); G.say('That was a screenshot of an exit. Real one is two screens right. Laser is slow. Be faster.'); },
        },
        {
          say: 'Camera is off. Someone needed the outlet. Walk the lava bridge like you own it.',
          ...camLevel(hzA(4.5), (s, p, G) => { if (!s.f && p.tx >= 30) { s.f = 1; G.flipScreen(99); G.say('Camera is on. Screen is upside down. Lava is still down. Probably.'); } }),
        },
      ],
    },
    {
      title: 'Zig, zag, cooked',
      say: 'Right, up, left. Wings on the ledge. Exit: where you started, one floor up.',
      taunt: 'Zagged. Should have zigged.',
      map: mapB({ crumble: [40, 44] }),
      movers: [LIFT],
      hazards: [{ type: 'flag', x: 9, y: 30, line: "Checkpoints don't do stairs. Bye." }, { type: 'npc', x: 37, y: 30 }],
      fake: [1],
      variants: [
        {},
        {
          say: 'There is a rock in the basin. Rocks are free. Wings are a scam.',
          map: mapB({ crumble: [40, 44], pillar: true }), fake: [], troll: [1],
          onTroll(s, p, G) { s.t = 1; G.card('EXIT', 'other side edition'); G.laser(-200, 0.6); G.say('That exit faces the other way. Real one is far left. Something is behind you.'); },
        },
        { map: mapB({ crumble: [35, 39] }), tick(s, p, G) { if (!s.f && p.ty <= 14 && p.cx < 2400) { s.f = 1; G.flipScreen(99); G.say('Top floor. Screen flipped. Left is still left. (It is.)'); } } },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
