// World 5 "Final boss": the narrator fights back, then gets scared of you (10–13), disappears (14) and comes for you in person (15).
(function (root) {
  'use strict';
  const { build, defineWorld } = root;
  // fire fn once per attempt when cond holds (s is per-attempt scratch)
  const once = (s, k, cond, fn) => { if (!s[k] && cond) { s[k] = 1; fn(); } };

  // W5-2 / W5-9: the "you won" fakeout, then the real portal appears back at spawn with a laser behind you.
  const trollBack = (s, G, laser) => { s.t = 1; G.card('WORLD CLEARED', '"lol no"'); G.laser(laser, 0.8); };

  // W5-5 shared gravity script (variants layer a different ceiling trap on top of it)
  const flipTick = (s, p, G) => {
    once(s, 'g', p.tx >= 7 && p.onGround, () => { G.gravity(-1); G.flipScreen(99); G.say('Up is the new down. Screen too. Cope.'); });
    once(s, 'h', s.g && p.tx >= 18, () => { G.gravity(1); G.flipScreen(0); G.say('Gravity restored. Mid-air. Mind the landing.'); });
  };

  // W5-13 "Glass doors" narrator cues per corridor (variants layer one more trap on top)
  const glassTick = (s, p, G) => {
    once(s, 'e', p.tx >= 38 && p.ty >= 24, () => G.say('Elevator. Hop on low. It goes all the way up. Mostly.'));
    once(s, 'b', p.ty <= 16 && p.ty >= 12 && p.tx <= 39, () => G.say('Second floor. Belt goes your way. Stand on it. Hands free. Relax.'));
    once(s, 'c', p.ty <= 16 && p.tx <= 26, () => G.say('Camera on the bridge. Dash when it looks away. Far end is solid. Promise.'));
    once(s, 'w', p.ty <= 5 && p.tx >= 9, () => G.say('Wings. Jump again mid-air. I am helping. Yes it is suspicious.'));
    once(s, 'x', p.ty <= 5 && p.tx >= 32, () => G.say('Exit. Right there. The close one. I would not do the two-portal bit twice.'));
  };

  // W5-14 "The long way round" narrator cues per corridor
  const longTick = (s, p, G) => {
    once(s, 'f', p.ty <= 5 && p.tx >= 33 && p.tx < 44, () => G.say('Exit. Already. Big map, small effort. Take it.'));
    once(s, 'd', p.ty >= 24, () => G.say('Basement. Wings ahead. Jump twice over the lake. The floor after it is floor.'));
    once(s, 'e', p.ty >= 24 && p.tx >= 66, () => G.say('Elevator. Same deal. Hop on low, ride, wall up, bail left.'));
    once(s, 'b', p.ty <= 16 && p.ty >= 12 && p.tx <= 67, () => G.say('Belt. Hands free. Then the camera. Dash when the beam is on the far side.'));
    once(s, 't', p.ty <= 5 && p.tx >= 49, () => G.say('Last floor. Cannon overhead: stay low. Checkpoint ahead. Real. Exit real. I am done.'));
  };

  // W5-8 "Escape arc" shared script: the floor behind you goes two tiles at a time, the poll, the laser, the exit's floor
  const escTick = (s, p, G, dt) => {
    once(s, 'c', p.ty >= 26 && p.tx >= 5, () => { s.cx = 1; s.ct = 0; G.say('Floor is load-bearing. Was. Keep up.'); });
    if (s.cx && s.cx <= 26 && (s.ct += dt) >= 0.4) { s.ct -= 0.4; G.collapse(s.cx, s.cx + 1, 31, 31); s.cx += 2; }
    once(s, 'sp', p.ty >= 26 && p.tx >= 21, () => G.say('Spring. Hold jump. Steer left up top. The elevator was not in the budget.'));
    once(s, 'm', p.ty >= 19 && p.ty <= 23 && p.tx <= 26, () => G.say('Poll is live: chat picks one trap for the roof. Also a ground floor exit. Skip the roof.'));
    once(s, 'L', p.ty >= 12 && p.ty <= 16 && p.onGround, () => { G.laser(320, 0.7); G.say('Laser. Chat did not vote for that one. I did. Run.'); });
    once(s, 'x', s.L && p.tx >= 40 && p.ty <= 16 && p.onGround, () => { G.collapse(55, 60, 17, 17); G.movePortal(0, 54, 13); G.say('Exit is real. Its floor was not. Portals float. You do not. Jump.'); });
  };
  const pollTick = (s, p, G, line) => once(s, 'v', p.ty >= 19 && p.ty <= 23 && p.tx <= 15, () => G.say(line));

  defineWorld('Final boss', 'the narrator fights back', [
    {
      title: 'Boss music starts',
      say: 'Final world. Boss music on. The ball cannot reach you. Jump whenever.',
      taunt: 'It could reach you. If you jumped.',
      map: build(m => { m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'ball', x: 14, y: -2, len: 520, amp: 0.7, speed: 1.5, snap: 8 }], // "cannot reach you": it can, once the chain snaps
      variants: [
        { tick(s, p, G) { once(s, 'a', p.tx >= 22, () => { G.collapse(25, 26, 13, 17); G.say('Floor quit. NOW jump. For real.'); }); } },
        { say: 'Final world. Walk under the ball. Then jump the spikes. Easy.', tick(s, p, G) { once(s, 'a', p.tx >= 22, () => { G.spikes(25, 26, 12); G.say('See? Spikes. I said jump.'); }); } },
        { tick(s, p, G) { once(s, 'a', p.tx >= 21, () => { G.hazard({ type: 'saw', x0: 25, y0: 12.45, x1: 27, y1: 12.45, speed: 4 }); G.say('Saw. Mind the saw.'); }); } },
      ],
    },
    {
      title: 'Not that door, bestie',
      say: 'Portal at the end. Touch it and the world is cleared. Pinky promise.',
      taunt: 'Pinky promises are not legally binding.',
      troll: [0],
      map: build(m => { m.pit(11, 13); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      onTroll(s, p, G) { trollBack(s, G, -400); G.addPortal(2, 12); G.set(14, 24, 13, 'C'); G.say('Real one is at spawn. Floor is on a timer. Go.'); },
      variants: [
        {},
        {
          say: 'Portal at the end. This time it is real. I would not lie twice.',
          onTroll(s, p, G) { trollBack(s, G, -400); G.addPortal(2, 12); G.spikes(18, 19, 12); G.say('Lied twice. Spikes behind you. Hop.'); },
        },
        { onTroll(s, p, G) { trollBack(s, G, -400); G.addPortal(2, 12); G.crusher(760); G.say('Heads up. Literally. Real one is at spawn.'); } },
      ],
    },
    {
      title: 'Cannon fodder: final cut',
      say: 'The cannon is decorative. Walk. Do not jump, jumping is cringe.',
      taunt: 'Decorative. Like your aura.',
      map: build(m => { m.pit(7, 9); m.put(14, 12, '#'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'cannon', x: 30, y: 12, dir: -1, every: 2.0, speed: 480, phase: 0.25 }],
      variants: [
        { tick(s, p, G) { once(s, 'a', p.tx >= 17, () => { G.spikes(20, 21, 12); G.say('Spikes AND bullets. Multitask.'); }); } },
        { say: 'The cannon shoots blanks. Walk under them. Believe me.', tick(s, p, G) { once(s, 'a', p.tx >= 17, () => { G.collapse(20, 21, 13, 17); G.say('Not blanks. Also the floor left.'); }); } },
        { tick(s, p, G) { once(s, 'a', p.tx >= 15, () => { G.crusher(870); G.say('Incoming. From above. And the right.'); }); } },
      ],
    },
    {
      title: 'Ad break: director\'s cut',
      say: 'One ad. Then the portal. Just one. Wait for it.',
      taunt: 'The ad again. You again. Same result.',
      map: build(m => { m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      tick(s, p, G) {
        once(s, 'a', p.tx >= 6, () => { G.popup('ad', 560, 0.6); G.say('AD: this ad is physical. Climb it.'); });
        once(s, 'b', s.a && p.onGround && p.ty <= 9 && p.tx >= 9 && p.tx <= 18, () => { G.laser(460, 0.5); G.say('You climbed an ad. The wall is coming. Run.'); });
      },
      variants: [
        {
          tick(s, p, G) {
            once(s, 'a', p.tx >= 6, () => { G.popup('ad', 560, 0.6); G.popup('rate', 900, 0.1); G.say('AD: two ads. Both physical. Climb both.'); });
            once(s, 'b', s.a && p.onGround && p.ty <= 9 && p.tx >= 9 && p.tx <= 18, () => { G.laser(460, 0.5); G.say('Rate the trap later. Run now. The wall is coming.'); });
          },
        },
        {
          tick(s, p, G) {
            once(s, 'a', p.tx >= 6, () => { G.popup('ad', 560, 0.6); G.hazard({ type: 'cannon', x: 30, y: 12, dir: -1, every: 1.5, speed: 500 }); G.say('AD: climb it. Ignore the cannon. It is sponsored.'); });
            once(s, 'b', s.a && p.onGround && p.ty <= 9 && p.tx >= 9 && p.tx <= 18, () => { G.laser(460, 0.5); G.say('Wall behind you. Bullets ahead. Keep low.'); });
          },
        },
        {
          tick(s, p, G) {
            once(s, 'a', p.tx >= 6, () => { G.popup('ad', 560, 0.6); G.say('AD: this ad is physical. Climb it.'); });
            once(s, 'b', s.a && p.onGround && p.ty <= 9 && p.tx >= 9 && p.tx <= 18, () => { G.laser(460, 0.5); G.speed(1.7); G.flipScreen(99); G.say('Sigma mode. Also upside down. Wall behind you. Cope.'); });
          },
        },
      ],
    },
    {
      title: 'Ceiling gang only',
      say: 'Gravity is optional in the final world. Jump at the spikes. Not before.',
      taunt: 'Up, down, dead. Pick two.',
      map: build(m => { m.ceiling(); m.put(2, 12, 'P'); m.put(28, 9, 'O'); }),
      variants: [
        { map: build(m => { m.ceiling(); m.fill(17, 18, 1, 1, 'v'); m.put(2, 12, 'P'); m.put(28, 9, 'O'); }), tick: flipTick },
        { say: 'Gravity is optional. The saw is not. Hop it.', hazards: [{ type: 'saw', x0: 17, y0: 1.55, x1: 18.5, y1: 1.55, speed: 2.5 }], tick: flipTick },
        {
          say: 'Gravity is optional. Nothing up there. Enjoy the view.',
          tick(s, p, G) { flipTick(s, p, G); once(s, 'c', s.h, () => { G.spikes(27, 28, 12); G.say('Something is up there. Was. Now it is down here.'); }); },
        },
      ],
    },
    {
      title: 'Any%',
      say: 'Spring, then ledge. Hold JUMP on the spring. The ledge is solid. Mostly.',
      taunt: 'Mostly.',
      map: build(m => { m.put(5, 12, 'S'); m.fill(10, 18, 6, 6, 'C'); m.fill(22, 30, 6, 6, '#'); m.put(2, 12, 'P'); m.put(29, 5, 'O'); }),
      tick(s, p, G) { once(s, 'l', true, () => G.laser(360, 0.7)); },
      variants: [
        {
          map: build(m => { m.put(5, 12, 'S'); m.fill(10, 18, 6, 6, 'C'); m.fill(22, 30, 6, 6, '#'); m.fill(13, 14, 2, 2, '#'); m.fill(13, 14, 3, 3, 'v'); m.put(2, 12, 'P'); m.put(29, 5, 'O'); }),
          tick(s, p, G) { once(s, 'l', true, () => G.laser(360, 0.7)); once(s, 'a', p.onGround && p.ty <= 6, () => G.say('Low ceiling. No hopping. Wall behind you.')); },
        },
        {
          say: 'Spring, ledge, portal. Nothing drops on you this time.',
          tick(s, p, G) {
            once(s, 'l', true, () => G.laser(360, 0.7));
            once(s, 'a', p.onGround && p.ty <= 6, () => { G.popup('battery', 930, 0.1); G.say('Something dropped. Jump it. Wall behind you.'); });
          },
        },
        {
          map: build(m => { m.put(5, 12, 'S'); m.fill(10, 18, 6, 6, 'C'); m.fill(22, 27, 6, 6, '#'); m.fill(28, 30, 6, 6, 'C'); m.put(2, 12, 'P'); m.put(29, 5, 'O'); }),
          onJump(s, p, G) {
            if (!s.m && p.tx >= 18 && p.ty <= 6) { s.m = 1; G.movePortal(0, 29, 12); G.laser(0, 99); G.say('Portal went downstairs. Wall is gone. Stand still at the end.'); }
          },
          tick(s, p, G) { once(s, 'l', true, () => G.laser(360, 0.7)); },
        },
      ],
    },
    {
      title: 'Lights out, no cap',
      say: 'Climb the striped wall. Lights stay on. Nothing on the ledge.',
      taunt: 'Lights off. Ledge on. You off.',
      map: build(m => { m.ceiling(); m.pit(20, 30); m.fill(19, 19, 5, 12, 'H'); m.fill(20, 30, 5, 5, '#'); m.put(2, 12, 'P'); m.put(29, 4, 'O'); }),
      variants: [
        {
          tick(s, p, G) {
            once(s, 'd', p.tx >= 12, () => { G.dark(2.5); G.say('Low aura mode. Climb by feel.'); });
            once(s, 'top', p.onGround && p.ty <= 4, () => { G.set(21, 30, 5, 'F'); G.laser(200, 2); G.say('Ledge is on a timer. Do not stop.'); });
          },
        },
        {
          tick(s, p, G) {
            once(s, 'd', p.tx >= 12, () => { G.dark(2.5); G.say('Low aura mode. Climb by feel.'); });
            once(s, 'top', p.onGround && p.ty <= 4, () => { G.set(23, 24, 5, '.'); G.laser(200, 2); G.say('Something on the ledge. Hop it.'); });
          },
        },
        {
          say: 'Climb the striped wall. The ledge has a cannon. I am honest now.',
          tick(s, p, G) {
            once(s, 'd', p.tx >= 12, () => { G.dark(2.5); G.say('Honest AND dark. Climb by feel.'); });
            once(s, 'top', p.onGround && p.ty <= 4, () => { G.hazard({ type: 'cannon', x: 30, y: 4, dir: -1, every: 1.2, speed: 500, phase: 0.9 }); G.laser(200, 2); G.say('Told you. Cannon. Hop the bullets.'); });
          },
        },
      ],
    },
    {
      // W5-8 "Escape arc" (64×36, a Z climbed bottom-up, then out onto the roof). Bottom →: the floor behind you collapses
      // into a lava seam two tiles at a time (never stop), spikes, a floor saw, spikes, a spring up the shaft. Middle ←: the
      // poll announces this variant's curveball, a lava pit, a fake ground-floor exit, a single grip wall up. Top →: a laser
      // from the left edge for the rest of the level, spikes, ceiling spikes (floor spikes if you are upside down), out the
      // door onto scaffolding over the moat. Landing on the crumble platform drops the exit's floor and the portal floats up
      // over the last gap: one full jump from the last platform. One curveball per variant: a timed gravity + hands flip
      // (top), a blackout as the laser starts (top), a screen flip on the scaffolding.
      title: 'Escape arc',
      say: 'Escape room. Exit is on the roof. Chat votes one trap. I pick the rest.',
      taunt: 'Chat clipped that. Thanks for the content.',
      fake: [1],
      map: build(m => {
        m.ceiling(); m.fill(1, 32, 1, 11, '#'); m.fill(1, 36, 17, 18, '#'); m.fill(1, 30, 24, 25, '#'); // floors: T 12–16, M 19–23, B 26–30
        m.fill(31, 32, 19, 35, '#'); m.lava(33, 62, 23, 35); m.lava(1, 26, 32, 32); // building wall, the moat, the seam under B
        m.spikes(9, 10, 30); m.spikes(24, 25, 30); m.fill(28, 30, 24, 25, '.'); m.put(29, 30, 'S'); // B: spikes, spring shaft
        m.lava(19, 21, 24, 25); m.fill(2, 3, 17, 18, '.'); m.fill(1, 1, 12, 23, 'H'); // M: lava pit, grip shaft
        m.spikes(11, 12, 16); m.fill(22, 23, 12, 12, 'v'); // T: spikes, ceiling spikes
        m.fill(40, 43, 17, 17, 'C'); m.fill(48, 51, 17, 17, '#'); m.fill(55, 60, 17, 17, '#'); // scaffold: crumble, plain, exit floor
        m.put(2, 30, 'P'); m.put(57, 16, 'O'); m.put(11, 23, 'O');
      }, 64, 36),
      hazards: [{ type: 'saw', x0: 16, y0: 30.45, x1: 20, y1: 30.45, speed: 2.6 }],
      tick: escTick,
      variants: [
        {
          tick(s, p, G, dt) {
            escTick(s, p, G, dt); pollTick(s, p, G, 'Poll closed. Chat voted: gravity. Up top, two seconds, hands flipped too. Cope.');
            once(s, 'g', s.L && p.tx >= 14 && p.ty <= 16 && p.onGround, () => { G.gravity(-1); G.invertFor(1.7); G.later(1.7, () => G.gravity(1)); G.say('As voted. Ceiling is the floor. Left is right. Spikes up there. Two seconds.'); });
          },
        },
        {
          tick(s, p, G, dt) {
            escTick(s, p, G, dt); pollTick(s, p, G, 'Poll closed. Chat voted: lights off. Vetoed. Lights stay on. Probably.');
            once(s, 'd', s.L, () => { G.dark(1.6); G.say('Chat overruled me. Lights off. Laser on. Spikes where you saw them. Run.'); });
          },
        },
        {
          tick(s, p, G, dt) {
            escTick(s, p, G, dt); pollTick(s, p, G, 'Poll closed. Chat voted: Australia mode. Screen only. Out on the scaffold.');
            once(s, 'f', s.L && p.tx >= 33, () => { G.flipScreen(1.8); G.say('Australia mode, as voted. Same buttons. Same gaps. Keep going.'); });
          },
        },
      ],
    },
    {
      title: 'Mirror match (it\'s you)',
      say: 'Sigma speed. Controls flipped. The ball cannot reach you. Trust nothing.',
      taunt: 'Flipped. Fumbled. Done.',
      map: build(m => { m.pit(22, 25); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'ball', x: 12, y: -3, len: 560, amp: 0.55, speed: 1.7 }],
      variants: [
        {
          tick(s, p, G) {
            once(s, 'z', p.tx >= 3, () => G.speed(1.5));
            once(s, 'i', p.tx >= 5, () => { G.invert(true); s.inv = 1; G.say('Flipped. Deal with it.'); });
            once(s, 'h', p.tx >= 26 && p.onGround, () => { G.dropHud(0.4); G.say('Your aura is heavy.'); });
          },
        },
        {
          say: 'Sigma speed. Controls flipped. Or are they. Trust nothing.',
          tick(s, p, G) {
            once(s, 'z', p.tx >= 3, () => G.speed(1.5));
            once(s, 'i', p.tx >= 5, () => G.say('Controls are normal. That was the trick.'));
            once(s, 'h', p.tx >= 26 && p.onGround, () => { G.dropHud(0.4); G.say('Your aura is heavy.'); });
          },
        },
        {
          tick(s, p, G) {
            once(s, 'z', p.tx >= 3, () => G.speed(1.5));
            once(s, 'i', p.tx >= 5, () => { G.invert(true); s.inv = 1; G.say('Flipped. Deal with it.'); });
            once(s, 'u', p.tx >= 18, () => { G.invert(false); s.inv = 0; G.say('Flipped back. Keep up.'); });
            once(s, 'h', p.tx >= 26 && p.onGround, () => { G.dropHud(0.4); G.say('Your aura is heavy.'); });
          },
        },
      ],
    },
    {
      title: 'WORLD CLEARED',
      say: 'Two portals. The close one is real. Why would I put the real one far away.',
      taunt: 'Because it is funny. That is why.',
      troll: [0],
      map: build(m => { m.fill(12, 13, 13, 13, 'C'); m.put(2, 12, 'P'); m.put(16, 12, 'O'); m.put(29, 12, 'O'); }),
      onTroll(s, p, G) { trollBack(s, G, -650); G.movePortal(1, 2, 12); G.crusher(240); G.say('Real one moved to spawn. Run. Duck. No, jump.'); },
      variants: [
        {},
        { say: 'Two portals. Far one is real. Close one is a decoy. Honest.', onTroll(s, p, G) { trollBack(s, G, -650); G.movePortal(1, 2, 12); G.spikes(6, 7, 12); G.say('Both were decoys. Spawn. Now. Hop the spikes.'); } },
        { onTroll(s, p, G) { trollBack(s, G, -650); G.movePortal(1, 2, 12); G.collapse(6, 7, 13, 17); G.say('Real one is at spawn. The floor there is not.'); } },
      ],
    },
    {
      title: 'Aura check',
      say: 'Ball, crumble, cannon, wall. The portal is honest. You keep making it this far. Stop that.',
      taunt: 'It IS honest. You just died before it. Good. Good.',
      map: build(m => { m.pit(8, 14); m.fill(8, 14, 13, 13, 'C'); m.put(18, 12, '#'); m.spikes(25, 26); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [
        { type: 'ball', x: 11, y: -2, len: 500, amp: 0.45, speed: 1.6 },
        { type: 'cannon', x: 30, y: 12, dir: -1, every: 2.0, speed: 480, phase: 1.0 },
      ],
      variants: [
        { tick(s, p, G) { once(s, 'l', true, () => G.laser(380, 1.0)); } },
        {
          say: 'Ball, crumble, cannon. Nothing falls from the sky. Why are you here.',
          tick(s, p, G) {
            once(s, 'l', true, () => G.laser(380, 1.0));
            once(s, 'c', p.tx >= 19, () => { G.crusher(1080); G.say('Something fell on the spikes. Jump higher. My bad.'); });
          },
        },
        {
          map: build(m => { m.pit(8, 14); m.fill(8, 14, 13, 13, 'C'); m.put(18, 12, '#'); m.pit(19, 24); m.fill(19, 24, 13, 13, 'C'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
          hazards: [
            { type: 'ball', x: 11, y: -2, len: 500, amp: 0.6, speed: 1.6 },
            { type: 'cannon', x: 30, y: 12, dir: -1, every: 2.0, speed: 480, phase: 1.0 },
          ],
          tick(s, p, G) { once(s, 'l', true, () => G.laser(380, 1.0)); once(s, 'm', p.tx >= 15, () => G.say('No spikes this time. The floor after the pillar is also a lie.')); },
        },
      ],
    },
    {
      // W5-11: a flat hallway with a checkpoint flag. Stopping at the flag (or anywhere under an icicle) is the death;
      // a steady runner clears everything. The belt is a treadmill: it slows you under the second icicle.
      title: 'Real checkpoint',
      say: 'A checkpoint. A real one. A gift. Take it and slow down. Please slow down.',
      taunt: 'The save failed. Ha. See? You can still lose.',
      map: build(m => { m.ceiling(); m.fill(15, 20, 13, 13, '['); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [
        { type: 'flag', x: 11, y: 12, line: 'Checkpoints were never real. The icicle is. Was. Keep up.' },
        { type: 'drop', x: 11, y: 0 },
        { type: 'drop', x: 18, y: 0 },
      ],
      variants: [
        { tick(s, p, G) { once(s, 'a', p.tx >= 19, () => { G.spikes(25, 26, 12); G.say('Gift two: spikes. Jump. Now.'); }); } },
        {
          say: 'Checkpoint: fake. Icicle above it: real. Why am I helping you.',
          tick(s, p, G) { once(s, 'a', p.tx >= 19, () => { G.collapse(25, 26, 13, 17); G.say('Gift two: no floor. Jump. Now.'); }); },
        },
        {
          say: 'Checkpoint ahead. Real. Icicles: decorative. Just stand still. For once. For me.',
          tick(s, p, G) { once(s, 'a', p.tx >= 19, () => { G.spikes(25, 26, 12); G.dark(1.6); G.say('Gift two: spikes. Gift three: lights out.'); }); },
        },
      ],
    },
    {
      // W5-12: two security cameras under floating booths sweep the floor; the beam stops at the block under each one,
      // so you dash in when the beam is on the far side, hide, dash out. The belt drags idlers into camera one, the
      // icicle punishes stopping after the pit, and the balcony portal is the world's last lie: gravity flips and the
      // real one is back at spawn, on the ceiling, over both cameras, with something behind you.
      title: 'Final boss: CCTV',
      say: 'Cameras up. Hide from the beam. The balcony portal is real.',
      taunt: 'The beam saw you first. Stay down. I am asking nicely.',
      troll: [0],
      map: build(m => {
        m.ceiling(); m.fill(5, 7, 13, 13, ']'); m.fill(9, 11, 2, 8, '#'); m.put(10, 11, '#'); m.pit(16, 18);
        m.fill(23, 25, 2, 8, '#'); m.put(24, 11, '#'); m.fill(30, 30, 3, 12, 'H'); m.fill(26, 27, 3, 3, '#');
        m.put(2, 12, 'P'); m.put(27, 2, 'O');
      }),
      hazards: [
        { type: 'cam', x: 10, y: 8, a0: -0.5, a1: 0.5, speed: 1.0 },
        { type: 'cam', x: 24, y: 8, a0: -0.5, a1: 0.5, speed: 1.0 },
        { type: 'drop', x: 19, y: 0 },
      ],
      onTroll(s, p, G) { trollBack(s, G, -450); G.gravity(-1); G.invertFor(2.2); G.addPortal(2, 1); G.say('Real one is at spawn. On the ceiling. Hands flipped for a sec. Wall behind you. Zoom.'); },
      variants: [
        {},
        {
          say: 'Two cameras. Off. I turned them off. I do not want to see you coming anymore.',
          onTroll(s, p, G) { s.t = 1; G.card('WORLD CLEARED', '"lol no"'); G.gravity(-1); G.invertFor(2.2); G.addPortal(2, 1); G.riser(200, 1.0); G.say('Real one is at spawn. On the ceiling. Hands flipped for a sec. The moat rises anyway.'); },
        },
        {
          onTroll(s, p, G) { trollBack(s, G, -450); G.gravity(-1); G.addPortal(2, 1); G.invertFor(2.2); G.say('Real one is at spawn. Ceiling. Hands flipped for a sec. Wall behind you. Lock in.'); },
        },
      ],
    },
    {
      // W5-13 "Glass doors" (64×36, three corridors: → bottom, ← middle, → top; the right side is a lava lake you only
      // see from the shaft). Two glass doors on the bottom floor run on the same timer as the glass pane over the lava
      // pit (a human reads the flicker; the bot learns the phase from the door that blocks it and counts from there).
      // Then a fake checkpoint under an icicle, a short elevator plus a two-wall grip shaft, a belt feeding a lava pool,
      // a camera over a lava bridge (the roof block swallows the beam mid-sweep, so the bridge is one timed dash) ending
      // in crumble, a second grip shaft, wings, a lava basin only a double jump crosses, and two exits: the close one is fake.
      title: 'Glass doors, glass heart',
      say: 'Three floors. Doors and lava glass blink together. Count. Go.',
      taunt: 'The timer never lied. Stay. No. Go. I do not know anymore.',
      fake: [0],
      map: build(m => {
        m.ceiling(); m.fill(1, 62, 6, 11, '#'); m.fill(1, 62, 17, 23, '#'); // corridors: rows 1–5, 12–16, 24–30
        m.put(7, 30, 'w'); m.put(20, 30, 'w'); m.lava(24, 32); m.fill(26, 29, 31, 31, 'w'); // bottom: doors, pit, pane
        m.fill(40, 42, 17, 23, '.'); m.fill(39, 39, 17, 23, 'H'); m.fill(43, 43, 12, 30, 'H'); m.fill(44, 62, 12, 16, '#'); m.lava(44, 62, 27, 35); // shaft 1, lava lake
        m.fill(1, 4, 12, 16, '#'); m.fill(33, 36, 17, 17, '['); m.lava(28, 31, 17, 19); // middle: belt into lava
        m.lava(12, 25, 18, 20); m.lava(12, 13, 17, 17); m.fill(14, 15, 17, 17, 'C'); m.fill(18, 20, 15, 15, '#'); // lava bridge, camera roof block
        m.fill(5, 6, 6, 11, '.'); m.fill(4, 4, 1, 16, 'H'); m.fill(7, 7, 6, 11, 'H'); m.fill(1, 3, 1, 5, '#'); // shaft 2 (two grip walls)
        m.put(10, 5, 'j'); m.fill(13, 31, 6, 8, '.'); m.lava(17, 24, 9, 11); m.fill(50, 62, 1, 5, '#'); // top: wings, basin
        m.put(3, 30, 'P'); m.put(43, 5, 'O'); m.put(49, 5, 'O');
      }, 64, 36),
      movers: [{ x0: 40, x1: 40, y: 30, y1: 26, w: 3, speed: 320 }],
      hazards: [
        { type: 'flag', x: 36, y: 30, line: 'Checkpoint clocked out. The icicle did not.' },
        { type: 'drop', x: 36, y: 23 },
        { type: 'cam', x: 19, y: 11, a0: -0.6, a1: 0.6, speed: 2.5 },
      ],
      tick: glassTick,
      variants: [
        { tick(s, p, G) { glassTick(s, p, G); once(s, 'k', p.ty <= 5 && p.tx >= 28, () => { G.spikes(36, 37, 5); G.say('Spikes. Hop. Then the close exit. Trust the close exit.'); }); } },
        {
          say: 'The doors are for show. I am not shaking. The camera is.',
          hazards: [
            { type: 'flag', x: 36, y: 30, line: 'Checkpoint clocked out. The icicle did not.' },
            { type: 'drop', x: 36, y: 23 },
            { type: 'drop', x: 34, y: 11 },
            { type: 'cam', x: 19, y: 11, a0: -0.6, a1: 0.6, speed: 2.5 },
          ],
          tick(s, p, G) { glassTick(s, p, G); once(s, 'k', p.ty <= 5 && p.tx >= 28, () => { G.spikes(36, 37, 5); G.say('Spikes. Hop. Then the close exit. Trust the close exit.'); }); },
        },
        { tick(s, p, G) { glassTick(s, p, G); once(s, 'l', p.ty <= 5 && p.tx >= 10, () => { G.laser(240, 0.6); G.say('Wings come with a wall. Behind you. Zoom.'); }); } },
      ],
    },
    {
      // W5-14 "The long way round" (96×36, a W: → top-left, drop, → basement, elevator up, ← middle, shaft up, → top-right).
      // Same glass doors + pane pit as 13, then a first exit that is fake and sits right before the drop shaft. Basement:
      // wings, a lava lake only a double jump crosses, a crumble strip over lava, an elevator and a two-wall grip shaft.
      // Middle floor backwards: a belt that feeds lava, a camera over a lava bridge with a roof block (one timed dash) that
      // ends in crumble, a second grip shaft. Top-right: a cannon fires along the ceiling (jump high and you meet it),
      // a checkpoint flag under an icicle, spikes, and the honest exit. The lake on the right is scenery until v2.
      title: 'Signal lost',
      absent: true, intro: 'gone', // the narrator is gone: no hints, no roasts, a dead feed (game.js)
      say: '',
      taunt: '',
      fake: [0],
      map: build(m => {
        m.ceiling(); m.fill(1, 94, 6, 11, '#'); m.fill(1, 94, 17, 23, '#'); // corridors: rows 1–5, 12–16, 24–30
        m.put(7, 5, 'w'); m.put(20, 5, 'w'); m.lava(24, 32, 6, 8); m.fill(26, 29, 6, 6, 'w'); // top-left: doors, pit, pane
        m.fill(1, 39, 24, 30, '#'); m.put(47, 30, 'j'); m.lava(52, 59); m.fill(63, 64, 31, 31, 'C'); m.lava(63, 64, 32, 35); // basement
        m.fill(68, 70, 17, 23, '.'); m.fill(67, 67, 17, 23, 'H'); m.fill(71, 71, 12, 30, 'H'); m.fill(72, 94, 12, 16, '#'); m.lava(72, 94, 27, 35); // shaft 1, lake
        m.fill(1, 44, 12, 16, '#'); m.fill(63, 66, 17, 17, '['); m.lava(59, 62, 17, 19); // middle: belt into lava
        m.fill(40, 43, 6, 23, '.'); m.fill(44, 44, 1, 5, '#'); // drop shaft to the basement (after the middle fill)
        m.lava(48, 55, 18, 20); m.fill(48, 49, 17, 17, 'C'); m.fill(51, 53, 15, 15, '#'); // lava bridge, camera roof block, crumble end
        m.fill(46, 47, 6, 11, '.'); m.fill(45, 45, 1, 16, 'H'); m.fill(48, 48, 6, 11, 'H'); m.fill(62, 94, 1, 5, '#'); // shaft 2, top-right lane
        m.put(3, 5, 'P'); m.put(37, 5, 'O'); m.put(61, 5, 'O');
      }, 96, 36),
      movers: [{ x0: 68, x1: 68, y: 30, y1: 26, w: 3, speed: 320 }],
      hazards: [
        { type: 'cam', x: 52, y: 11, a0: -0.6, a1: 0.6, speed: 2.5 },
        { type: 'cannon', x: 49, y: 2, dir: 1, every: 1.5, speed: 460 },
        { type: 'flag', x: 51, y: 5, line: 'The checkpoint clocked out. The cannon did not. Stay low.' },
        { type: 'drop', x: 51, y: 0 },
      ],
      tick: longTick,
      variants: [
        { tick(s, p, G) { longTick(s, p, G); once(s, 'k', p.ty <= 5 && p.tx >= 50, () => { G.spikes(56, 56, 5); G.say('Spike. One. Hop small. The cannon is still up there.'); }); } },
        {
          say: 'Big map. Four turns. The glass doors are background art. The belt downstairs is safe. The basement floor is floor. Relax.',
          hazards: [
            { type: 'cam', x: 52, y: 11, a0: -0.6, a1: 0.6, speed: 2.5 },
            { type: 'cannon', x: 49, y: 2, dir: 1, every: 1.5, speed: 460 },
            { type: 'flag', x: 51, y: 5, line: 'The checkpoint clocked out. The cannon did not. Stay low.' },
            { type: 'drop', x: 51, y: 0 },
            { type: 'drop', x: 65, y: 11 },
          ],
          tick(s, p, G) { longTick(s, p, G); once(s, 'k', p.ty <= 5 && p.tx >= 50, () => { G.spikes(56, 56, 5); G.say('Spike. One. Hop small. The cannon is still up there.'); }); },
        },
        { tick(s, p, G) { longTick(s, p, G); once(s, 'r', p.ty <= 5 && p.tx >= 49, () => { G.riser(320, 0.5); G.say('The lake noticed you. It is coming up. Stay low. Zoom.'); }); } },
      ],
    },
    {
      // W5-15, the last level: one screen that chains everything. Camera + hide block, a wrecking ball timing the pit
      // jump, a belt with a fake checkpoint feeding a saw, an icicle corridor that kills anyone who stops, a grip-wall
      // climb with a cannon across it, and the balcony portal: the last lie. Gravity flips, acid rises, and the real
      // portal is at spawn on the ceiling, over the whole course, past two "decorative" spike strips.
      title: 'He is the level now',
      intro: 'enter', outro: 'end', // the boss entrance and the ending (game.js scenes)
      say: 'Say less. Just the balcony. The exit up there is real. I checked. Probably.',
      taunt: 'Welcome back to the content, unc.',
      troll: [0],
      map: build(m => {
        m.ceiling(); m.fill(4, 6, 6, 7, '#'); m.put(5, 11, '#'); m.pit(13, 14); m.fill(16, 19, 13, 13, ']');
        m.put(26, 7, '#'); m.fill(26, 27, 3, 3, '#'); m.fill(30, 30, 2, 12, 'H'); m.fill(21, 22, 1, 1, 'v'); m.fill(9, 10, 1, 1, 'v');
        m.put(2, 12, 'P'); m.put(27, 2, 'O');
      }),
      hazards: [
        { type: 'cam', x: 5, y: 7, a0: -0.35, a1: 0.35, speed: 1.0 },
        { type: 'ball', x: 13.5, y: -3.5, len: 600, amp: 0.3, speed: 1.5 },
        { type: 'flag', x: 17, y: 12, line: 'Checkpoints were lie number forty. The belt is real. The saw is real. Jump.' },
        { type: 'saw', x0: 21, y0: 12.45, x1: 22.5, y1: 12.45, speed: 4 },
        { type: 'drop', x: 23, y: 0 }, { type: 'drop', x: 24, y: 0 }, { type: 'drop', x: 25, y: 0 },
        { type: 'cannon', x: 26, y: 7, dir: 1, every: 1.2, speed: 240 },
        { type: 'boss', every: 2.1, speed: 235 }, // the narrator: words fall every 2.1 s, then he hunts you at 235 (very hard; 2.0 s / cannon changes break the bot route)
      ],
      onTroll(s, p, G) { s.t = 1; G.card('YOU WIN', '"i checked. i lied."'); G.gravity(-1); G.addPortal(2, 1); G.riser(160, 1.0); G.say('THAT was the last lie. Real exit: spawn, on the ceiling. And now I come for you myself. RUN.'); },
      variants: [
        {},
        {
          say: 'Say less. The balcony exit is real. Lights stay on. I promise. I always promise.',
          onTroll(s, p, G) { s.t = 1; G.card('YOU WIN', '"i checked. i lied."'); G.gravity(-1); G.addPortal(2, 1); G.riser(160, 1.0); G.dark(6); G.say('Last lie. Spawn. Ceiling. Lights off. Acid on. Me behind you. RUN.'); },
        },
        {
          say: 'Say less. The balcony exit is real. Controls stay normal. Clean slate. For both of us.',
          onTroll(s, p, G) { s.t = 1; G.card('YOU WIN', '"i checked. i lied."'); G.gravity(-1); G.addPortal(2, 1); G.riser(160, 1.0); G.invertFor(2.2); G.say('Last lie. Spawn. Ceiling. Hands flipped for a sec. And I am right behind you.'); },
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
