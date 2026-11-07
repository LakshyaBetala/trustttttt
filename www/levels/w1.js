// World 1 "Warm-up": teaches the physics while lying about it. Each sublevel may carry `variants` (one picked per attempt).
(function (root) {
  'use strict';
  const { build, defineWorld } = root;

  // W1-7 "Main character walk" (76x18, scrolls right): run, gap, spring up the cliff, checkpoint, fake exit off the lip,
  // a long thin bridge to the far door, then home along the bridge to the real door inside the cliff. Every variant
  // lies at the gap, on the bridge and on the way home; one route (never stop, hop at the same spots) beats them all.
  const walkMap = edit => build(m => {
    m.pit(20, 28); m.ledge(23, 28, 13); // gap one, then a thin bridge over the drop
    m.put(31, 12, 'S'); m.fill(35, 49, 7, 12, '#'); m.put(47, 6, 'O'); // spring up the cliff; the fake exit sits on its lip
    m.pit(50, 74); m.ledge(50, 74, 13); m.put(73, 12, 'O'); // the long thin bridge to the far door
    m.put(3, 12, 'P'); if (edit) edit(m);
  }, 76, 18);
  const walkTick = (gapLine, lowLine, trap) => (s, p, G) => {
    if (!s.a && p.tx >= 15) { s.a = 1; G.say(gapLine); } // the camera has just started to scroll
    if (!s.b && p.tx >= 24 && p.ty >= 11) { s.b = 1; G.say('spring. hold jump the whole time. honest tip, fr.'); }
    if (!s.c && p.onGround && p.ty <= 6) { s.c = 1; G.say('breather. checkpoint ahead. sit. hydrate.'); }
    if (!s.d && p.onGround && p.ty >= 11 && p.tx >= 50) { s.d = 1; G.say(lowLine); }
    if (trap && !s.e && p.ty >= 11 && p.tx >= 57) { s.e = 1; trap(G); } // 4 tiles ahead of a runner: ~0.45 s to read it and hop
  };
  const walkHome = (s, G, line) => { s.t = 1; G.card('LEVEL CLEARED', '"lol no"'); G.collapse(45, 49, 11, 12); G.addPortal(46, 12); G.say(line); };
  const WALK_FLAG = { type: 'flag', x: 39, y: 6, line: 'checkpoint saw the exit and dipped. follow it. trust.' };

  defineWorld('Warm-up', 'the game is lying to you', [
    {
      title: 'No cap (cap)',
      say: 'Jump the gap, unc. Hop the wall. No tricks, no cap.',
      taunt: 'Okay that was cap.',
      map: build(m => { m.pit(8, 9); m.fill(15, 16, 11, 12, 'H'); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      variants: [
        { tick(s, p, G) { if (!s.a && p.tx >= 22) { s.a = 1; G.collapse(24, 26, 13, 17); G.say('The floor was cap too.'); } } },
        { tick(s, p, G) { if (!s.a && p.tx >= 22) { s.a = 1; G.spikes(24, 26, 12); G.say('Spikes were not in the brochure.'); } } },
        { tick(s, p, G) { if (!s.a && p.tx >= 20) { s.a = 1; G.hazard({ type: 'saw', x0: 24, y0: 12.45, x1: 26.5, y1: 12.45, speed: 4 }); G.say('Oh look, a saw. Who put that there.'); } } },
      ],
    },
    {
      title: 'Skill issue speedrun',
      say: 'Your traps are not your friend\'s traps. Yours are worse. Personally picked.',
      map: build(m => { m.ceiling(); m.pit(6, 7); m.fill(12, 13, 12, 12, '^'); m.pit(19, 21); m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      variants: [
        { tick(s, p, G) { if (!s.a && p.tx >= 24) { s.a = 1; G.collapse(25, 26, 13, 17); G.say('Floor gone. The floor was cap too.'); } } },
        { say: 'Clean jump over the hole. Nothing on the other side. Swear.', tick(s, p, G) { if (!s.a && !p.onGround && p.tx >= 19 && p.tx <= 21) { s.a = 1; G.spikes(22, 22, 12); } } },
        {
          say: 'Spikes are old. Gravity is in.',
          tick(s, p, G) {
            if (!s.a && p.onGround && p.tx >= 15) { s.a = 1; G.gravity(-1); G.say('Up we go.'); }
            if (s.a === 1 && p.tx >= 27) { s.a = 2; G.gravity(1); G.say('And down. Lol.'); }
          },
        },
      ],
    },
    {
      title: 'Sponsored by your L',
      say: "Ads keep this game free. Please don't skip.",
      taunt: 'That ad was load-bearing.',
      map: build(m => { m.fill(21, 30, 9, 12, '#'); m.put(2, 12, 'P'); m.put(28, 8, 'O'); }),
      tick(s, p, G) {
        if (!s.a && p.tx >= 12) { s.a = 1; G.popup('ad', 600, 0.9); G.say('AD: hot traps in your area. Tap now.'); }
        if (s.a && !s.b && p.onGround && p.ty <= 8 && p.tx >= 21) { s.b = 1; G.movePortal(0, 3, 12); G.laser(-340, 0.3); G.say('Portal moved to spawn. Run. Bye.'); }
      },
    },
    {
      title: 'Hold it, bestie',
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
      title: 'Sigma grindset (literal)',
      say: "Sigma mode engaged. Speed x2. You're him.",
      taunt: 'Speed x2. Reaction x0.5. Math.',
      map: build(m => { m.pit(9, 11); m.fill(15, 16, 12, 12, '^'); m.pit(21, 23); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      tick(s, p, G) {
        if (!s.a && p.tx >= 4) { s.a = 1; G.speed(1.8); }
        if (!s.b && p.tx >= 10) { s.b = 1; G.dark(99); G.card('LOW POWER MODE', '1% aura. Good luck.'); }
        if (!s.c && p.tx >= 18) { s.c = 1; G.popup('battery', 1000, 0.5); }
      },
    },
    {
      title: 'Wi-Fi said no',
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
        s.t = 1; G.card('WORLD CLEARED', '"lol no"'); G.riserSpeed(0); G.set(5, 23, 2, 'C'); G.addPortal(2, 1);
        G.say("Real one's over there. Bridge crumbles. Don't stop. Fr.");
      },
    },
    {
      title: 'Main character walk',
      say: 'big map. the screen follows you now. walk right, it keeps going.',
      taunt: 'the camera followed you. right into that.',
      map: walkMap(),
      fake: [0], troll: [1],
      hazards: [WALK_FLAG],
      onTroll(s, p, G) { walkHome(s, G, "real exit was inside the cliff the whole time. bridge is crumble now. don't stop."); G.set(51, 71, 13, 'C'); },
      variants: [
        { // fake floor: the bridge after the gap crumbles, the flat bit collapses ahead of you, the way home crumbles
          map: walkMap(m => m.ledge(23, 28, 13, 'C')),
          tick: walkTick('see? it scrolls. tiny gap, solid bridge. no cap.', 'ok that door was fake. this floor is real though. flat. walk.', G => G.collapse(61, 63, 13, 13)),
        },
        { // the take-off edge crumbles, spikes pop on the flat bit, a laser chases you home
          map: walkMap(m => { m.pit(17, 19); m.ledge(17, 19, 13, 'C'); }),
          tick: walkTick('see? it scrolls. tiny gap. stop at the edge and aim. take your time.', 'ok that door was fake. real one at the end. nothing in between. fr.', G => G.spikes(61, 63, 12)),
          onTroll(s, p, G) { walkHome(s, G, "real exit was inside the cliff. laser's coming. don't stop."); G.laser(-250, 0.8); },
        },
        { // an icicle over the bridge, a second fake exit on the flat bit, the way home crumbles
          map: walkMap(m => m.put(62, 12, 'O')),
          fake: [0, 1], troll: [2],
          hazards: [WALK_FLAG, { type: 'drop', x: 26, y: 0 }],
          tick: walkTick('see? it scrolls. tiny gap. the icicle is decor. vibes only.', 'ok that door was fake. this next one is real. walk right in.'),
        },
      ],
    },
    {
      title: 'Hardest level ever made',
      say: 'This is the hardest level in the game. Nobody has beaten it. Good luck.',
      taunt: 'How. HOW.',
      map: build(m => { m.put(2, 12, 'P'); m.put(28, 12, 'O'); }),
      hazards: [{ type: 'flag', x: 12, y: 12, line: 'Checkpoints? In MY game? It walked. Like you should.' }], // the fake checkpoint gag, harmless
      variants: [
        { tick(s, p, G) { if (!s.a && p.tx >= 20) { s.a = 1; G.say("...that's it. That's the level. Walk."); } } },
        { tick(s, p, G) { if (!s.a && p.tx >= 26) { s.a = 1; s.back = 1; G.movePortal(0, 22, 12); G.say('The door is shy. Go back. Yes, back.'); } } },
        { tick(s, p, G) { if (!s.a && p.tx >= 12) { s.a = 1; G.popup('rate', p.cx - 260, 0.6); G.say('Rate this trap. Five stars. Behind you.'); } } },
      ],
    },
    {
      title: 'Literally nothing',
      say: 'Okay THAT was the easy one. This is the real hardest level.',
      taunt: 'Hm?',
      map: build(m => { m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      variants: [
        { hazards: [{ type: 'saw', x0: 8, y0: 5, x1: 24, y1: 5, speed: 3 }, { type: 'drop', x: 22, y: 0 }], tick(s, p, G) { if (!s.a && p.tx >= 15) { s.a = 1; G.say('The saw is decorative. Probably. Keep walking.'); } } },
        { hazards: [{ type: 'ball', x: 16, y: 2, len: 120, speed: 2.4 }, { type: 'drop', x: 24, y: 0 }], tick(s, p, G) { if (!s.a && p.tx >= 15) { s.a = 1; G.say('The ball can\'t reach you. Allegedly.'); } } },
        { hazards: [{ type: 'cannon', x: 28, y: 5, dir: -1, every: 1.2, speed: 380 }], tick(s, p, G) { if (!s.a && p.tx >= 15) { s.a = 1; G.say('It shoots over your head. Unless you jump. Don\'t jump.'); } } },
      ],
    },
    {
      title: 'No rush (rush)',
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
      title: '100% honest level',
      say: "Last one. Striped wall: jump at it, then jump AGAIN off it. Honest tip. Fr fr.",
      taunt: 'Honest tip. Dishonest thumbs.',
      troll: [0],
      map: build(m => {
        m.fill(7, 9, 8, 12, 'H'); m.pit(10, 25); m.fill(22, 25, 13, 13, 'C');
        m.put(2, 12, 'P'); m.put(28, 12, 'O');
      }),
      movers: [{ x0: 10, x1: 18, y: 11, w: 3, speed: 170 }],
      onTroll(s, p, G) {
        s.t = 1; G.card('WORLD 2', '"you wish"'); G.addPortal(2, 12); G.set(22, 25, 13, '#'); G.set(10, 21, 13, 'C'); G.laser(-250, 0.8);
        G.say("Real one's at spawn. Run. Bye.");
      },
    },
    {
      title: 'Checkpoint has left the chat',
      say: "Patch 1.1: checkpoints! Touch the flag, respawn at the flag. You're welcome.",
      taunt: 'Respawned at the flag. The flag is at the start now. It walked here.',
      map: build(m => { m.ceiling(); m.pit(23, 25); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
      hazards: [
        { type: 'flag', x: 8, y: 12, line: 'Checkpoint saved. Jk. Saved to the void.' },
        { type: 'drop', x: 13, y: 0 }, { type: 'drop', x: 16, y: 0 }, { type: 'drop', x: 20, y: 0 },
      ],
      variants: [
        { // belt against you: 220 px/s still clears every icicle, stopping to think does not
          map: build(m => { m.ceiling(); m.pit(23, 25); m.fill(11, 20, 13, 13, '['); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
          tick(s, p, G) { if (!s.a && p.tx >= 11) { s.a = 1; G.say('Belt goes left. Icicles go down. You go right. Do NOT stop to do the math.'); } },
        },
        { // belt with you, then the picture freezes: whoever lets go of right stops under an icicle
          map: build(m => { m.ceiling(); m.pit(23, 25); m.fill(11, 20, 13, 13, ']'); m.put(2, 12, 'P'); m.put(29, 12, 'O'); }),
          tick(s, p, G) { if (!s.a && p.tx >= 12) { s.a = 1; G.lag(0.6); G.say('Reconnecting... keep holding right. The icicles are not lagging.'); } },
        },
        { // no belt, the screen flips but the controls do not
          tick(s, p, G) { if (!s.a && p.tx >= 11) { s.a = 1; G.flipScreen(2.5); G.say('Screen flipped. Keys did not. Right is still right. Probably.'); } },
        },
      ],
    },
    {
      title: 'Caught lacking on cam',
      say: 'Last one, fr this time. Red beam = dead. Walk under the cam, the beam is slow.',
      taunt: 'Camera 1. You 0. Footage pending. Clip it.',
      troll: [0],
      map: build(m => {
        m.ceiling(); m.fill(5, 10, 1, 8, '#'); m.put(7, 10, '#'); // the shelf under the cam is the only blind spot
        m.fill(18, 19, 1, 1, 'v'); m.fill(12, 13, 1, 1, 'v'); // ceiling teeth: decorative until they are not
        m.pit(13, 15); m.fill(20, 20, 7, 12, 'H'); m.fill(21, 30, 7, 12, '#');
        m.put(2, 12, 'P'); m.put(29, 6, 'O');
      }),
      hazards: [{ type: 'cam', x: 7, y: 8, a0: -0.8, a1: 0.8, speed: 1.0 }, { type: 'drop', x: 27, y: 0 }],
      tick(s, p, G) {
        if (!s.a && p.tx >= 11 && p.ty >= 11) { s.a = 1; G.say('See? Slow beam. I can be honest. Sometimes.'); }
        if (!s.w && p.wall) { s.w = 1; G.say('Striped wall. Jump, jump again. You know this. Icicle up top, do not stop.'); }
      },
      onTroll(s, p, G) {
        s.t = 1; G.card('WORLD 2', '"gravity has been revoked"'); G.gravity(-1); G.collapse(5, 10, 1, 8); G.addPortal(2, 1);
        G.say('Real door is on the ceiling, back at spawn. Mind the teeth. Jump is down now. Cope.');
      },
      variants: [
        {
          map: build(m => {
            m.ceiling(); m.fill(5, 10, 1, 8, '#'); m.put(7, 10, '#'); m.fill(18, 19, 1, 1, 'v'); m.fill(12, 13, 1, 1, 'v');
            m.pit(13, 15); m.fill(16, 19, 13, 13, '['); m.fill(20, 20, 7, 12, 'H'); m.fill(21, 30, 7, 12, '#');
            m.put(2, 12, 'P'); m.put(29, 6, 'O');
          }),
          tick(s, p, G) {
            if (!s.a && p.tx >= 11 && p.ty >= 11) { s.a = 1; G.say('See? Slow beam. I can be honest. Sometimes.'); }
            if (!s.b && p.onGround && p.tx >= 16 && p.ty >= 11) { s.b = 1; G.say('Belt goes backwards. Like your progress. Keep pushing.'); }
            if (s.t && !s.f && p.tx <= 26) { s.f = 1; G.flipScreen(4); G.say('Flipped the screen too. Now it looks normal. You are welcome.'); }
          },
        },
        {
          map: build(m => {
            m.ceiling(); m.fill(5, 10, 1, 8, '#'); m.put(7, 10, '#'); m.fill(18, 19, 1, 1, 'v'); m.fill(12, 13, 1, 1, 'v');
            m.pit(13, 15); m.fill(16, 19, 13, 13, ']'); m.fill(20, 20, 7, 12, 'H'); m.fill(21, 30, 7, 12, '#');
            m.put(2, 12, 'P'); m.put(29, 6, 'O');
          }),
          hazards: [{ type: 'cam', x: 7, y: 8, a0: -0.8, a1: 0.8, speed: 1.0 }, { type: 'drop', x: 25, y: 0 }],
          tick(s, p, G) {
            if (!s.a && p.tx >= 11 && p.ty >= 11) { s.a = 1; G.say('See? Slow beam. I can be honest. Sometimes.'); }
            if (!s.b && p.onGround && p.tx >= 16 && p.ty >= 11) { s.b = 1; G.say('Free speed boost. Suspicious? Correct. Still, go.'); }
            if (s.t && !s.f && p.tx <= 24) { s.f = 1; G.lag(0.5); G.say('Reconnecting... the ceiling has a weak signal.'); }
          },
        },
        {
          hazards: [{ type: 'cam', x: 7, y: 8, a0: -0.8, a1: 0.8, speed: 1.0 }, { type: 'drop', x: 24, y: 0 }, { type: 'drop', x: 27, y: 0 }],
          tick(s, p, G) {
            if (!s.a && p.tx >= 11 && p.ty >= 11) { s.a = 1; G.say('See? Slow beam. I can be honest. Sometimes.'); }
            if (!s.b && p.onGround && p.ty <= 6 && p.tx >= 21) { s.b = 1; G.say('Two icicles. One rule. Do not stop.'); }
            if (s.t && !s.f && p.tx <= 26) { s.f = 1; G.size(16); G.say('Shrunk. Smaller hero, same teeth. Hop.'); }
          },
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
