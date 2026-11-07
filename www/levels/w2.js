// World 2 "Touch grass": gym/outdoors. Wrecking balls, sawblades, falling platforms, the first cannon.
// Narrator is a toxic gym bro. Balls and saws are deterministic (angle = amp·sin(t·speed) from attempt start),
// so every timed crossing has a safe spot to wait on; variants change the trap after the timed part.
(function (root) {
  'use strict';
  const { build, defineWorld } = root;
  const at = (x, fn) => (s, p, G) => { if (!s.a && p.tx >= x) { s.a = 1; fn(s, p, G); } };
  // a variant's tick replaces the sublevel's on merge, so levels with a base tick chain it explicitly
  const seq = (...fns) => (s, p, G, dt) => fns.forEach(f => f(s, p, G, dt));
  const cardio = (s, p, G) => { if (!s.z && p.tx >= 3) { s.z = 1; G.speed(1.7); } };
  const deadlift = (s, p, G) => {
    if (!s.g && p.onGround && p.tx >= 3) { s.g = 1; G.gravity(-1); G.say('Up. Walk the ceiling. Spikes, then the saw. Jump DOWN over it.'); }
    if (s.g === 1 && p.tx >= 25) { s.g = 2; G.gravity(1); G.say('Rack it. Down you go.'); }
  };
  const sweat = (s, p, G) => { if (!s.r) { s.r = 1; G.riser(80, 0.5); } };
  const top = fn => (s, p, G) => { if (!s.a && p.onGround && p.ty <= 4) { s.a = 1; fn(s, p, G); } };
  function grass(s, p, G) {
    s.t = 1; G.card('GRASS TOUCHED', '"now go home"'); G.addPortal(2, 12); G.laser(-280, 0.8);
    G.say('Home is at spawn. Coach is behind you. Same ball. Go.');
  }

  // 11: a second narrator flag (s.b) so the mid-level line never collides with the variant's at() (s.a)
  const rest = (s, p, G) => { if (!s.b && p.tx >= 13) { s.b = 1; G.say('Ice packs above are hung SECURELY. Do not stop to check. Checkpoint ahead.'); } };
  // 12: fires once the player goes over the first bench instead of under the camera
  const form = (s, p, G) => { if (!s.b && p.onGround && p.ty <= 9) { s.b = 1; G.say('Over the top? Fine. Bench 2 is a treadmill. The ball is NOT decor this time.'); } };

  // 13: lane-aware triggers for the two-screen map (the upper deck is rows <= 4, the lower lane rows >= 11)
  const deck = (x, fn) => (s, p, G) => { if (!s.a && p.ty <= 4 && p.tx >= x) { s.a = 1; fn(s, p, G); } };
  const twoADay = (s, p, G) => {
    if (!s.b && p.ty <= 4 && p.tx >= 31) { s.b = 1; G.say('Cardio deck. Checkpoint, treadmill, exit. Do NOT fall in the hole. Hole is lava.'); }
    if (!s.c && p.ty >= 11 && p.tx >= 55) { s.c = 1; G.say('Hole was the way. Wings: jump, then jump AGAIN mid-air. Next cam is form-check only.'); }
  };

  // 7: one narrator cue per floor of the 32x36 climb (flags s.c0..s.c9; s.v is the variant's roof trap)
  const cue = (s, G, k, cond, line) => { if (!s[k] && cond) { s[k] = 1; G.say(line); return true; } return false; };
  const stairs = (s, p, G) => {
    const f1 = p.ty <= 25 && p.ty >= 20, f2 = p.ty <= 18 && p.ty >= 14, f3 = p.ty <= 12 && p.ty >= 8;
    cue(s, G, 'c0', p.ty >= 27 && p.tx >= 8, 'lobby floor is premium marble. stand on it. stretch.');
    cue(s, G, 'c1', p.ty >= 27 && p.tx >= 21, 'grippy wall. jump, touch it, jump again. that is the whole workout.');
    cue(s, G, 'c2', f1 && p.tx <= 24, 'trampoline. hold jump the WHOLE bounce or you will not clear the pit.');
    cue(s, G, 'c3', f1 && p.tx <= 4, 'shaft. wall to wall. same move, twice.');
    cue(s, G, 'c4', f2 && p.tx >= 4, 'checkpoint on the first plate. a real one. stop and save.');
    cue(s, G, 'c5', f2 && p.tx >= 17, 'big spring. tap it. the ball is on a timer, it will not swing at you.');
    cue(s, G, 'c6', f3 && p.tx <= 22, 'breather. legit. the ball cannot reach this ledge.');
    cue(s, G, 'c7', f3 && p.tx <= 16, 'saw is out of reps. wait for it on the cracked bit. it is fine.');
    cue(s, G, 'c8', f3 && p.tx <= 4, 'chimney. the grass is RIGHT on top. one more set.');
    if (cue(s, G, 'c9', p.ty <= 6, 'grass saw you coming. it is on the planter now. jump.')) G.movePortal(0, 18, 3, 0.6);
  };
  const roof = fn => (s, p, G) => { stairs(s, p, G); if (!s.v && p.ty <= 6 && p.tx >= 6) { s.v = 1; fn(s, p, G); } };

  defineWorld('Touch grass', 'no pain, no gain. mostly pain.', [
    {
      title: 'Do you even lift',
      say: 'Welcome to the gym, unc. Warm-up set. The ball is decor. Nobody gets hit by decor.',
      taunt: 'Warm-up. You died in the warm-up.',
      map: build(m => { m.pit(7, 8); m.pit(13, 18); m.fill(13, 18, 13, 13, 'F'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'ball', x: 23.5, y: -2, len: 300, speed: 1.6, snap: 19 }], // the "decor" snaps off its chain when it is over your head
      variants: [
        { tick: at(21, (s, p, G) => { G.spikes(25, 26, 12); G.say('Spikes. Part of the set. Push through.'); }) },
        { tick: at(21, (s, p, G) => { G.collapse(25, 26, 13, 17); G.say('Floor skipped leg day.'); }) },
        { tick: at(21, (s, p, G) => { G.hazard({ type: 'saw', x0: 24.6, y0: 12.45, x1: 26.4, y1: 12.45, speed: 3 }); G.say('Saw. That is cardio, bro.'); }) },
      ],
    },
    {
      title: 'Skipped leg day',
      say: 'Leg day. The ball swings slow. Just go. Overthinking is for cardio people.',
      taunt: 'Overthink it next time.',
      map: build(m => { m.pit(12, 15); m.fill(9, 11, 13, 13, 'F'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }), // the run-up falls away: time the ball from solid ground
      hazards: [{ type: 'ball', x: 14, y: 1, len: 350, speed: 2 }],
      variants: [
        { tick: at(18, (s, p, G) => { G.spikes(22, 23, 12); G.say('Lunges. Over the spikes. Form matters.'); }) },
        { tick: at(18, (s, p, G) => { G.collapse(22, 23, 13, 17); G.say('Floor said "not my set".'); }) },
        { tick: at(18, (s, p, G) => { G.laser(380, 0.3); G.say('Coach is walking over. Coach does not walk slow.'); }) },
      ],
    },
    {
      title: 'Spot me, bro',
      say: 'Take the bench. The saw is your spotter. It spots you right in the ribs if you hesitate.',
      taunt: 'Spotter did his job.',
      map: build(m => { m.fill(10, 21, 10, 10, '#'); m.spikes(10, 21); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'saw', x0: 15.5, y0: 7, x1: 15.5, y1: 11.2, speed: 2.2 }],
      variants: [
        { tick: at(22, (s, p, G) => { G.spikes(24, 25, 12); G.say('Dismount. Over the spikes. Stick the landing.'); }) },
        { tick: at(22, (s, p, G) => { G.collapse(24, 25, 13, 17); G.say('Floor is a construct. Build your own.'); }) },
        { tick: at(22, (s, p, G) => { G.dark(99); G.say('Gym closes at 9. Lights off. Find the door.'); }) },
      ],
    },
    {
      title: 'Medicine ball diff',
      say: 'Medicine ball launcher. Jump over the balls, obviously. Obviously.',
      taunt: 'Obviously not.',
      map: build(m => { m.pit(7, 8); m.fill(16, 16, 11, 12, '#'); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      hazards: [{ type: 'cannon', x: 30, y: 11, dir: -1, every: 1.3, speed: 420 }],
      variants: [
        { tick: at(19, (s, p, G) => { G.lag(0.5); G.say('Reconnecting. The balls are not.'); }) },
        { tick: at(19, (s, p, G) => { G.spikes(22, 23, 12); G.say('Spikes. Now you HAVE to jump. Time it, twig.'); }) },
        { tick: at(19, (s, p, G) => { G.riser(120, 0.5); G.say('Sweat is rising. Mostly yours.'); }) },
      ],
    },
    {
      title: 'Bench press or ER',
      say: 'Plates drop when you step. Ball swings over the rack. Wait on the solid bench only.',
      taunt: 'Bench held. You did not.',
      map: build(m => {
        m.pit(7, 28); m.fill(9, 12, 12, 12, 'F'); m.fill(15, 17, 12, 12, '#'); m.fill(19, 22, 12, 12, 'F'); m.fill(25, 28, 12, 12, 'F');
        m.put(2, 12, 'P'); m.put(30, 12, 'O');
      }),
      hazards: [{ type: 'ball', x: 16, y: 0, len: 400, speed: 1.8 }],
      // once you leave the start floor a slow acid rise starts, so burning every plate and retreating is a death, not a strand
      onJump(s, p, G) { if (!s.riser && p.tx <= 6) { s.riser = 1; G.riser(35, 2); } },
      variants: [
        { tick: at(20, (s, p, G) => { G.laser(150, 0.5); G.say('Coach is coming to check your form.'); }) },
        { tick: at(20, (s, p, G) => { G.spikes(29, 29, 12); G.say('Grass! Lol no. Spikes.'); }) },
        { tick: at(16, (s, p, G) => { G.dropHud(0.6); G.say('Your aura is heavy. Like, physically.'); }) },
      ],
    },
    {
      title: 'Cardio is a scam',
      say: 'Treadmill set to "oops". Everything comes at you faster now. Do not slow down.',
      taunt: 'Treadmill wins. It does not even have legs.',
      map: build(m => {
        m.pit(7, 8); m.spikes(12, 13); m.pit(17, 19); m.put(2, 12, 'P'); m.put(30, 12, 'O');
      }),
      hazards: [{ type: 'saw', x0: 28.5, y0: 12.45, x1: 29.5, y1: 12.45, speed: 4 }],
      tick: cardio,
      variants: [
        { tick: seq(cardio, at(15, (s, p, G) => { G.spikes(21, 22, 12); G.say('Incline mode. Spikes are the incline.'); })) },
        { tick: seq(cardio, at(15, (s, p, G) => { G.speed(1); G.say('Treadmill broke. You run like a normal person now.'); })) },
        { tick: seq(cardio, at(15, (s, p, G) => { G.size(16); G.say('Cut weight. You are tiny now. Tiny jumps the same, fr.'); })) },
      ],
    },
    {
      // 7: the stairs, 32x36, one continuous climb with switchbacks. Lobby (crumble bridge, one wall jump) → floor 1 left
      // (forced trampoline over a spike pit, ceiling spikes catch a held bounce) → grip shaft → floor 2 right (fake
      // checkpoint on a falling plate over spikes) → atrium (big spring, wrecking ball across the shaft, landing on a
      // breather ledge) → floor 3 left (floor saw over crumble that drops onto floor 2's spikes) → grip chimney → roof:
      // the grass runs to the planter and the variant's trap fires on the way.
      title: 'Take the stairs, twig',
      say: "elevator's broken, twig. stairs to the roof. real grass up there. every floor is load-bearing. probably.",
      taunt: 'the stairs won. the stairs always win.',
      map: build(m => {
        // lobby (rows 27-30): crumble bridge over a pit, grip wall up the right side, hole in floor 1 at cols 29-30
        m.pit(12, 14); m.fill(12, 14, 31, 31, 'C'); m.fill(31, 31, 21, 30, 'H'); m.fill(1, 28, 26, 26, '#');
        // floor 1 (rows 20-25): spike pit with a trampoline, ceiling spikes over it; grip shaft at cols 1-2
        m.fill(6, 14, 25, 25, '^'); m.fill(9, 10, 25, 25, 'S'); m.fill(6, 10, 20, 20, 'v');
        m.fill(0, 0, 13, 25, 'H'); m.fill(3, 3, 19, 21, 'H'); m.fill(4, 30, 19, 19, '#');
        // floor 2 (rows 14-18): checkpoint plate (falls) and a crumble plate over spikes; atrium (cols 23-30) with the spring
        m.fill(8, 15, 18, 18, '^'); m.fill(8, 9, 17, 17, 'F'); m.fill(12, 13, 17, 17, 'C'); m.put(24, 18, 'S');
        m.fill(1, 22, 13, 13, '#');
        // floor 3 (rows 8-12): crumble over floor 2's spike gap; grip chimney at cols 1-2 up to the roof
        m.fill(10, 11, 13, 13, 'C'); m.fill(0, 0, 2, 12, 'H'); m.fill(3, 3, 7, 10, 'H'); m.fill(4, 30, 7, 7, '#');
        // roof (rows 0-6): the planter
        m.fill(16, 19, 4, 6, '#');
        m.put(6, 30, 'P'); m.put(7, 6, 'O');
      }, 32, 36),
      hazards: [
        { type: 'flag', x: 8, y: 16, line: 'checkpoint unsubscribed. so did the plate.' },
        { type: 'ball', x: 26.5, y: 8, len: 200, speed: 1.6, amp: 0.8 },
        { type: 'saw', x0: 7, y0: 12.45, x1: 14, y1: 12.45, speed: 1.4 },
      ],
      tick: stairs,
      variants: [
        { tick: roof((s, p, G) => { G.spikes(10, 11, 6); G.say('landscaping. spiky landscaping.'); }) },
        { tick: roof((s, p, G) => { G.hazard({ type: 'saw', x0: 9.6, y0: 6.45, x1: 11.4, y1: 6.45, speed: 3 }); G.say('lawnmower is on. for the grass. obviously.'); }) },
        { tick: roof((s, p, G) => { G.collapse(10, 11, 7, 7); G.say('roof skipped leg day.'); }) },
      ],
    },
    {
      title: 'Deadlift (you)',
      say: 'Deadlift. Pick up the whole gym. With your back. Gravity is negotiable.',
      taunt: 'Back snapped. Thought so.',
      map: build(m => { m.ceiling(); m.fill(11, 12, 1, 1, 'v'); m.put(2, 12, 'P'); m.put(30, 12, 'O'); }),
      hazards: [{ type: 'saw', x0: 16, y0: 1.3, x1: 22, y1: 1.3, speed: 2 }],
      tick: deadlift,
      variants: [
        { tick: seq(deadlift, at(8, (s, p, G) => { G.spikes(14, 14, 1, 'v'); G.say('Extra plate. Extra spike.'); })) },
        { tick: seq(deadlift, at(8, (s, p, G) => { G.lag(0.5); G.say('Reconnecting. Hold the lift.'); })) },
        { tick: seq(deadlift, at(8, (s, p, G) => { G.flipScreen(99); G.say('Vertigo. Part of the lift.'); })) },
      ],
    },
    {
      title: 'Shaker bottle trauma',
      say: 'Jump the wrecking ball. Walk through the launcher balls. Trust the shaker.',
      taunt: 'Shaken, not alive.',
      map: build(m => { m.fill(20, 20, 12, 12, '#'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'ball', x: 14, y: -1, len: 460, speed: 1.7 }, { type: 'cannon', x: 30, y: 12, dir: -1, every: 1.6, speed: 420 }],
      variants: [
        { tick: at(9, (s, p, G) => { G.spikes(14, 15, 12); G.say('Spikes under the ball. Jump when it is NOT there. Easy.'); }) },
        { tick: at(9, (s, p, G) => { G.collapse(14, 15, 13, 17); G.say('Rack collapsed. Jump it. Mind the ball.'); }) },
        { tick: at(9, (s, p, G) => { G.spikes(14, 15, 12); G.dark(99); G.say('Spikes under the ball. Also lights off. Also you are fine.'); }) },
      ],
    },
    {
      title: 'Gym crush is watching',
      say: 'PR attempt. Sweat is rising, climb the rack. The ball at the top is where PRs go to die.',
      taunt: 'No PR. Only L.',
      map: build(m => {
        m.ceiling(); m.fill(5, 8, 10, 10, '#'); m.fill(10, 13, 7, 7, '#'); m.fill(15, 30, 4, 4, '#');
        m.put(1, 12, 'P'); m.put(29, 3, 'O');
      }),
      hazards: [{ type: 'ball', x: 24, y: -4, len: 300, speed: 1.5 }],
      tick: sweat,
      variants: [
        { tick: seq(sweat, top((s, p, G) => { G.lag(0.6); G.say('Reconnecting. The ball is not.'); })) },
        { tick: seq(sweat, top((s, p, G) => { G.flipScreen(99); G.say('Vertigo. The top is upside down. The ball is not.'); })) },
        { tick: seq(sweat, top((s, p, G) => { G.dark(99); G.say('Lights. Off. Listen for the rope.'); })) },
      ],
    },
    {
      title: 'Touch grass (fake grass)',
      say: 'Last set. Touch the grass at the end and you are free. I would never lie on a rest day.',
      taunt: 'Grass was fake. Like your gains.',
      troll: [0],
      map: build(m => { m.spikes(13, 14); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'ball', x: 13.5, y: -2, len: 420, speed: 1.8 }],
      onTroll: grass,
      variants: [
        { onTroll(s, p, G) { grass(s, p, G); G.spikes(22, 23, 12); } },
        { onTroll(s, p, G) { grass(s, p, G); G.collapse(22, 23, 13, 17); } },
        { onTroll(s, p, G) { grass(s, p, G); G.speed(1.5); G.dropHud(0.5); G.say('Sigma mode. Coach is faster too. Also catch.'); } },
      ],
    },
    {
      title: 'Rest day is a myth',
      say: 'Rest day, twig. Belts on low, ice packs racked, CHECKPOINT halfway. Coach got soft.',
      taunt: 'You died on a REST DAY. That is not even a day.',
      // treadmill 1 carries you into a 3-wide pit at 440 px/s; the ice packs hang over plain floor (a belt would carry a
      // stopped player out from under them) and drop when you get close: a steady walk clears them, stopping to look does not
      map: build(m => {
        m.fill(4, 9, 13, 13, ']'); m.pit(10, 12); m.fill(19, 24, 13, 13, '['); m.put(2, 12, 'P'); m.put(30, 12, 'O');
      }),
      hazards: [
        { type: 'flag', x: 15, y: 12, line: 'Checkpoint got deleted. HR called it a liability. Keep going.' },
        { type: 'drop', x: 15, y: 0 }, { type: 'drop', x: 26, y: 0 }, // the first one hangs over the flag: stop to celebrate, die
      ],
      tick: rest,
      variants: [
        { tick: seq(rest, at(23, (s, p, G) => { G.spikes(28, 29, 12); G.say('Cooldown: spikes. Stretch over them.'); })) },
        { tick: seq(rest, at(23, (s, p, G) => { G.collapse(28, 29, 13, 17); G.say('Floor took the rest day too.'); })) },
        { tick: seq(rest, at(23, (s, p, G) => { G.set(25, 27, 13, '['); G.spikes(28, 29, 12); G.say('Last treadmill. Reverse. Spikes after it. Jump off a treadmill, yes that is a thing.'); })) },
      ],
    },
    {
      title: 'Form check: cooked',
      say: 'Final set. Cams under every bench. Red light = good form. Walk under, let Coach see.',
      taunt: 'Form check failed. The camera does not lie. Coach does.',
      // the lie: the beams under the benches kill. The route is over the benches, timed against the ball; bench 2 is a
      // reverse treadmill, so waiting for the ball walks you backwards off it onto the spikes
      map: build(m => {
        m.fill(5, 8, 10, 10, '#'); m.spikes(9, 11); m.fill(12, 15, 10, 10, '['); m.spikes(16, 18); m.fill(19, 22, 10, 10, '#');
        m.put(2, 12, 'P'); m.put(30, 12, 'O');
      }),
      hazards: [
        { type: 'cam', x: 6, y: 10, a0: -0.8, a1: 0.8, speed: 1.2 }, { type: 'cam', x: 13, y: 10, a0: -0.8, a1: 0.8, speed: 1.2 },
        { type: 'cam', x: 21, y: 10, a0: -0.8, a1: 0.8, speed: 1.2 },
        { type: 'ball', x: 14, y: -2, len: 410, speed: 1.6 },
      ],
      tick: form,
      variants: [
        { tick: seq(form, at(24, (s, p, G) => { G.spikes(28, 29, 12); G.say('Cooldown. Spikes. Form matters.'); })) },
        { tick: seq(form, at(24, (s, p, G) => { G.collapse(28, 29, 13, 17); G.say('Floor quit the gym.'); })) },
        { tick: seq(form, at(24, (s, p, G) => { G.speed(1.6); G.spikes(28, 29, 12); G.say('Pre-workout kicked in. You are fast now. The spikes are still spikes.'); })) },
      ],
    },
    {
      title: 'Two-a-day, zero aura',
      say: "Two rooms, twig. The glass bridge is bulletproof. Rest on it. You'll need to.",
      taunt: 'Two rooms. You cleared zero.',
      fake: [0],
      // 64 wide. Lower lane: glass bridge over lava (the glass switches off while you "rest"), treadmill pulling back into the
      // pit, crumble floor over lava, elevator + grip-wall shaft. Upper deck: fake checkpoint, spikes/hole variant, treadmill
      // into the hole (the hole is the route: it drops onto the wings island). Back along the bottom: double jump the basin,
      // dash under the camera while the bench hides the beam, real door at the far left. The deck's door is fake.
      map: build(m => {
        m.fill(1, 4, 9, 9, '#'); m.put(2, 10, 'w'); m.put(2, 12, 'P');
        m.lava(11, 20); m.fill(15, 16, 13, 13, 'w'); m.fill(21, 23, 13, 13, '['); m.lava(24, 25, 14, 17); m.fill(24, 25, 13, 13, 'C');
        m.fill(27, 27, 1, 11, 'H'); m.fill(30, 30, 5, 12, 'H');
        m.fill(31, 55, 5, 5, '#'); m.fill(50, 55, 5, 5, ']'); m.fill(58, 62, 5, 5, '#');
        m.fill(37, 40, 8, 8, '#'); m.lava(35, 45, 14, 17); m.lava(48, 54);
        m.put(58, 12, 'j'); m.put(61, 4, 'O'); m.put(32, 12, 'O');
      }, 64, 18),
      movers: [{ x0: 28, x1: 28, y: 12, y1: 9, w: 2, speed: 120 }],
      hazards: [
        { type: 'flag', x: 36, y: 4, line: 'Checkpoint got relocated. To my pocket. Keep going.' },
        { type: 'cam', x: 38, y: 5, a0: -0.6, a1: 0.7, speed: 1.2 },
      ],
      tick: twoADay,
      variants: [
        { tick: seq(twoADay, deck(44, (s, p, G) => { G.spikes(48, 49, 4); G.say('Incline. Spikes on the deck. Hop them, then the treadmill.'); })) },
        { tick: seq(twoADay, deck(44, (s, p, G) => { G.collapse(48, 49, 5, 5); G.say('Deck skipped leg day. Hop the gap. Not the hole. The gap.'); })) },
        { tick: seq(twoADay, deck(44, (s, p, G) => { G.spikes(48, 49, 4); G.dark(99); G.say('Lights off, spikes on. Same hop, twig.'); })) },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
