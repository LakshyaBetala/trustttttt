// World 5 "Final boss": the narrator fights back. Everything combined, fastest hazards, troll portals, fake clears.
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

  defineWorld('Final boss', 'the narrator fights back', [
    {
      title: 'Boss music',
      say: 'Final world. Boss music on. The ball cannot reach you. Jump whenever.',
      taunt: 'It could reach you. If you jumped.',
      map: build(m => { m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'ball', x: 14, y: -2, len: 520, amp: 0.7, speed: 1.5 }],
      variants: [
        { tick(s, p, G) { once(s, 'a', p.tx >= 22, () => { G.collapse(25, 26, 13, 17); G.say('Floor quit. NOW jump. For real.'); }); } },
        { say: 'Final world. Walk under the ball. Then jump the spikes. Easy.', tick(s, p, G) { once(s, 'a', p.tx >= 22, () => { G.spikes(25, 26, 12); G.say('See? Spikes. I said jump.'); }); } },
        { tick(s, p, G) { once(s, 'a', p.tx >= 21, () => { G.hazard({ type: 'saw', x0: 25, y0: 12.45, x1: 27, y1: 12.45, speed: 4 }); G.say('Saw. Mind the saw.'); }); } },
      ],
    },
    {
      title: 'Not that one',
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
      title: 'Cannon fodder',
      say: 'The cannon is decorative. Walk. Do not jump, jumping is cringe.',
      taunt: 'Decorative. Like your aura.',
      map: build(m => { m.pit(7, 9); m.put(14, 12, '#'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [{ type: 'cannon', x: 30, y: 12, dir: -1, every: 2.0, speed: 480, phase: 0.25 }],
      variants: [
        { tick(s, p, G) { once(s, 'a', p.tx >= 17, () => { G.spikes(20, 21, 12); G.say('Spikes AND bullets. Multitask.'); }); } },
        { say: 'The cannon shoots blanks. Walk under them. Trust.', tick(s, p, G) { once(s, 'a', p.tx >= 17, () => { G.collapse(20, 21, 13, 17); G.say('Not blanks. Also the floor left.'); }); } },
        { tick(s, p, G) { once(s, 'a', p.tx >= 15, () => { G.crusher(870); G.say('Incoming. From above. And the right.'); }); } },
      ],
    },
    {
      title: 'Ad break: director\'s cut',
      say: 'One ad. Then the portal. Just one. Wait for it.',
      taunt: 'The ad was load-bearing. Again.',
      map: build(m => { m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      tick(s, p, G) {
        once(s, 'a', p.tx >= 6, () => { G.popup('ad', 560, 0.6); G.say('AD: this ad is physical. Climb it.'); });
        once(s, 'b', s.a && p.onGround && p.ty <= 9 && p.tx >= 9 && p.tx <= 18, () => { G.laser(460, 0.5); G.say('You climbed an ad. The wall is coming. Run.'); });
      },
      variants: [
        {
          tick(s, p, G) {
            once(s, 'a', p.tx >= 6, () => { G.popup('ad', 560, 0.6); G.popup('rate', 900, 0.1); G.say('AD: two ads. Both physical. Climb both.'); });
            once(s, 'b', s.a && p.onGround && p.ty <= 9 && p.tx >= 9 && p.tx <= 18, () => { G.laser(460, 0.5); G.say('Rate 5 stars. Then run. The wall is coming.'); });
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
      title: 'Ceiling gang',
      say: 'Gravity is optional in the final world. Jump at the spikes. Not before.',
      taunt: 'Down bad. Up bad. Just bad.',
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
      title: 'Speedrun',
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
      title: 'Lights out',
      say: 'Climb the cyan wall. Lights stay on. Nothing on the ledge.',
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
          say: 'Climb the cyan wall. The ledge has a cannon. I am honest now.',
          tick(s, p, G) {
            once(s, 'd', p.tx >= 12, () => { G.dark(2.5); G.say('Honest AND dark. Climb by feel.'); });
            once(s, 'top', p.onGround && p.ty <= 4, () => { G.hazard({ type: 'cannon', x: 30, y: 4, dir: -1, every: 1.2, speed: 500, phase: 0.9 }); G.laser(200, 2); G.say('Told you. Cannon. Hop the bullets.'); });
          },
        },
      ],
    },
    {
      title: 'Mirror match',
      say: 'Sigma speed. Controls flipped. The ball cannot reach you. Trust nothing.',
      taunt: 'Flipped. Ratioed. Done.',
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
      title: 'The gauntlet',
      say: 'Last one. Ball, crumble, cannon, wall. The portal at the end is honest. Fr fr.',
      taunt: 'It IS honest. You just died before it.',
      map: build(m => { m.pit(8, 14); m.fill(8, 14, 13, 13, 'C'); m.put(18, 12, '#'); m.spikes(25, 26); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [
        { type: 'ball', x: 11, y: -2, len: 500, amp: 0.45, speed: 1.6 },
        { type: 'cannon', x: 30, y: 12, dir: -1, every: 2.0, speed: 480, phase: 1.0 },
      ],
      variants: [
        { tick(s, p, G) { once(s, 'l', true, () => G.laser(380, 1.0)); } },
        {
          say: 'Last one. Ball, crumble, cannon, wall. Nothing falls from the sky. The portal is honest.',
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
          tick(s, p, G) { once(s, 'l', true, () => { G.laser(380, 1.0); G.say('No spikes this time. The floor after the pillar is also a lie.'); }); },
        },
      ],
    },
    {
      // W5-11: a flat hallway with a checkpoint flag. Stopping at the flag (or anywhere under an icicle) is the death;
      // a steady runner clears everything. The belt is a treadmill: it slows you under the second icicle.
      title: 'Checkpoint (real)',
      say: 'Final world perk: a checkpoint. Stand on the flag, wait for the save. Then the treadmill. Then home.',
      taunt: 'The save failed. The icicle did not.',
      map: build(m => { m.ceiling(); m.fill(15, 20, 13, 13, '['); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [
        { type: 'flag', x: 11, y: 12, line: 'Checkpoints were never real. The icicle is. Was. Keep up.' },
        { type: 'drop', x: 11, y: 1 },
        { type: 'drop', x: 18, y: 1 },
      ],
      variants: [
        { tick(s, p, G) { once(s, 'a', p.tx >= 19, () => { G.spikes(25, 26, 12); G.say('Perk two: spikes. Jump. Now.'); }); } },
        {
          say: 'Checkpoint ahead. Fake. Icicle above it. Real. Do not stop. I am helping. Weird, right.',
          tick(s, p, G) { once(s, 'a', p.tx >= 19, () => { G.collapse(25, 26, 13, 17); G.say('Perk two: no floor. Jump. Now.'); }); },
        },
        {
          say: 'Checkpoint ahead. Real. Icicles above. Decorative. Stand on the flag. Admire them.',
          tick(s, p, G) { once(s, 'a', p.tx >= 19, () => { G.spikes(25, 26, 12); G.dark(1.6); G.say('Perk two: spikes. Perk three: lights out.'); }); },
        },
      ],
    },
    {
      // W5-12: two security cameras under floating booths sweep the floor; the beam stops at the block under each one,
      // so you dash in when the beam is on the far side, hide, dash out. The belt drags idlers into camera one, the
      // icicle punishes stopping after the pit, and the balcony portal is the world's last lie: gravity flips and the
      // real one is back at spawn, on the ceiling, over both cameras, with something behind you.
      title: 'Final boss: the cameras',
      say: 'Two cameras. Hide under the blocks when the beam is on your side. The balcony portal is real. Trust the balcony.',
      taunt: 'Caught in 4K. Literally.',
      troll: [0],
      map: build(m => {
        m.ceiling(); m.fill(5, 7, 13, 13, ']'); m.fill(9, 11, 2, 8, '#'); m.put(10, 11, '#'); m.pit(16, 18);
        m.fill(23, 25, 2, 8, '#'); m.put(24, 11, '#'); m.fill(30, 30, 3, 12, 'H'); m.fill(26, 27, 3, 3, '#');
        m.put(2, 12, 'P'); m.put(27, 2, 'O');
      }),
      hazards: [
        { type: 'cam', x: 10, y: 8, a0: -0.5, a1: 0.5, speed: 1.0 },
        { type: 'cam', x: 24, y: 8, a0: -0.5, a1: 0.5, speed: 1.0 },
        { type: 'drop', x: 19, y: 1 },
      ],
      onTroll(s, p, G) { trollBack(s, G, -450); G.gravity(-1); G.addPortal(2, 1); G.say('Real one is at spawn. On the ceiling. Walk it. Wall behind you. Zoom.'); },
      variants: [
        {},
        {
          say: 'Two cameras. They are off. Budget cuts. Walk under them like you pay rent.',
          onTroll(s, p, G) { s.t = 1; G.card('WORLD CLEARED', '"lol no"'); G.gravity(-1); G.addPortal(2, 1); G.riser(200, 1.0); G.say('Real one is at spawn. On the ceiling. The moat rises anyway. Physics.'); },
        },
        {
          onTroll(s, p, G) { trollBack(s, G, -450); G.gravity(-1); G.addPortal(2, 1); G.invert(true); s.inv = 1; G.say('Real one is at spawn. Ceiling. Controls flipped. Wall behind you. Lock in.'); },
        },
      ],
    },
    {
      // W5-13, the last level: one screen that chains everything. Camera + hide block, a wrecking ball timing the pit
      // jump, a belt with a fake checkpoint feeding a saw, an icicle corridor that kills anyone who stops, a grip-wall
      // climb with a cannon across it, and the balcony portal: the last lie. Gravity flips, acid rises, and the real
      // portal is at spawn on the ceiling, over the whole course, past two "decorative" spike strips.
      title: 'The last lie',
      say: 'Last level. Confession: I lied. Every single level. Not this one. The exit on the balcony is real. I checked.',
      taunt: 'I checked. I never said what I found.',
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
        { type: 'drop', x: 23, y: 1 }, { type: 'drop', x: 24, y: 1 }, { type: 'drop', x: 25, y: 1 },
        { type: 'cannon', x: 26, y: 7, dir: 1, every: 0.7, speed: 300 },
      ],
      onTroll(s, p, G) { s.t = 1; G.card('YOU WIN', '"i checked. i lied."'); G.gravity(-1); G.addPortal(2, 1); G.riser(160, 1.0); G.say('Ok. THAT was the last lie. Real one is at spawn. On the ceiling. The acid is real too. Zoom.'); },
      variants: [
        {},
        {
          say: 'Last level. I lied. A lot. This one is honest. The balcony exit is real. I checked. Lights stay on.',
          onTroll(s, p, G) { s.t = 1; G.card('YOU WIN', '"i checked. i lied."'); G.gravity(-1); G.addPortal(2, 1); G.riser(160, 1.0); G.dark(6); G.say('Last lie, promise. Spawn. Ceiling. Lights off. Acid on. By feel.'); },
        },
        {
          say: 'Last level. I lied. All of it. Clean slate. The balcony exit is real. I checked. Controls stay normal.',
          onTroll(s, p, G) { s.t = 1; G.card('YOU WIN', '"i checked. i lied."'); G.gravity(-1); G.addPortal(2, 1); G.riser(160, 1.0); G.invert(true); s.inv = 1; G.say('Last lie. Spawn. Ceiling. Left is right. Acid is acid. Lock in.'); },
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
