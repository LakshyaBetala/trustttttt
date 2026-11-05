// Level-solver bots: prove every level is beatable with the shipped physics.
// Serve the game/ folder, open /test/bot.html, then run `runBots()` in the console.
(function () {
  const hold = (i, dir) => { i.l = dir < 0; i.r = dir > 0; };
  const near = (v, a, b) => v.cx >= a && v.cx <= b;
  const jumpAt = (v, i, ...wins) => { i.j = true; if (v.onGround && wins.some(([a, b]) => near(v, a, b))) i.jPressed = true; };
  const wallClimb = (v, i, side) => { if (!v.onGround && v.wall === side) i.jPressed = true; };

  const BOTS = [
    // 1 No cap: gap, wall climb, collapse
    (v, i) => { hold(i, 1); jumpAt(v, i, [290, 310], [565, 585], [915, 935]); wallClimb(v, i, 1); },
    // 2 Skill issue (trap 0 on first try)
    (v, i) => { hold(i, v.cx > 1160 ? -1 : 1); jumpAt(v, i, [205, 215], [445, 455], [735, 745], [965, 980]); },
    // 3 Ad break: escape the ad, climb it, reach ledge, run home
    (v, i, s) => {
      const b = v.blocks[0], edge = b ? b.x + b.w : 0;
      s.p = s.p || 0;
      if (s.b) s.p = 3;
      else if (s.p === 0 && b && b.st === 'rest' && v.cx > edge + 40) s.p = 1;
      else if (s.p === 1 && v.onGround && v.ty <= 10) s.p = 2;
      i.j = true;
      if (s.p === 0) hold(i, 1);
      else if (s.p === 1) { hold(i, -1); jumpAt(v, i, [edge - 10, edge + 36]); }
      else if (s.p === 2) { hold(i, 1); jumpAt(v, i, [edge - 40, edge - 8]); }
      else { hold(i, -1); i.j = false; }
    },
    // 4 Sigma speed: short (cut) jumps only
    (v, i) => { hold(i, 1); i.j = false; if (v.onGround && (near(v, 325, 345) || near(v, 555, 575) || near(v, 810, 830))) i.jPressed = true; },
    // 5 Hold it: spring 1 short hold, spring 2 full hold
    (v, i, s) => {
      hold(i, 1); s.ph = s.ph || 0;
      if (s.ph === 0) { i.j = false; if (v.vy < -1100) { s.ph = 1; s.n = 0; } }
      if (s.ph === 1) { s.n++; i.j = s.n <= 22; if (v.vy >= 0) s.ph = 2; }
      if (s.ph === 2) { i.j = false; if (v.vy < -1100) s.ph = 3; }
      if (s.ph === 3) i.j = true;
    },
    // 6 Reconnecting: climb, fake win, crumble bridge back
    (v, i, s) => { if (s.t) { hold(i, -1); i.j = false; return; } hold(i, 1); jumpAt(v, i, [195, 215], [390, 405], [630, 645], [870, 885]); },
    // 7 No rush: movers under laser pressure
    (v, i) => {
      const [m1, m2] = v.movers;
      i.j = true;
      if (v.riding && v.cy > 450) { hold(i, 0); if (m2.dir < 0 && m2.x - v.cx >= 250 && m2.x - v.cx <= 300) { hold(i, 1); i.jPressed = true; } return; }
      if (v.riding) { hold(i, 0); if (m2.dir > 0 && m2.x >= 700) { hold(i, 1); i.jPressed = true; } return; }
      hold(i, 1);
      if (v.onGround && v.tx <= 7 && v.cx >= 285 && m1.x >= 400 && m1.x <= 470) i.jPressed = true;
    },
    // 8 Upside down
    (v, i) => { hold(i, 1); jumpAt(v, i, [535, 555], [790, 805]); },
    // 9 Ratioed: small, inverted, jump over the troll portal, outrun the aura drop
    (v, i, s) => { hold(i, s.a ? -1 : 1); jumpAt(v, i, [165, 180], [405, 415], [660, 670], [895, 910]); },
    // 10 Honest: wall climb, wait for mover, fake win, climb back under laser
    (v, i, s) => {
      const m = v.movers[0];
      if (s.t) { hold(i, -1); i.j = true; if (v.onGround && v.cx <= 430) i.jPressed = true; wallClimb(v, i, -1); return; }
      i.j = true;
      if (v.riding) { hold(i, 0); if (m.x >= 660) { hold(i, 1); i.jPressed = true; } return; }
      if (v.onGround && v.ty <= 7 && v.cx < 385) { hold(i, m.x >= 410 && m.x <= 450 ? 1 : 0); return; }
      hold(i, 1); jumpAt(v, i, [230, 250]); wallClimb(v, i, 1);
    },
  ];

  // Death on level 2 with enough aura must open the continue screen; Enter retries (−5 aura), Escape restarts at level 1.
  window.runContinueCheck = function () {
    const ti = window.__ti, key = code => window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    const aura = () => +localStorage.getItem('ti_aura');
    localStorage.setItem('ti_aura', '50');
    window.__tiBot = (v, i) => { i.r = true; };
    ti.start(1); for (let n = 0; n < 600 && ti.state !== 'continue'; n++) ti.step(1);
    const opened = ti.state === 'continue', a0 = aura();
    key('Enter'); const retried = ti.state === 'play' && ti.li === 1 && aura() === a0 - 5;
    for (let n = 0; n < 600 && ti.state !== 'continue'; n++) ti.step(1);
    key('Escape'); const restarted = ti.state === 'play' && ti.li === 0;
    window.__tiBot = null;
    return { opened, retried, restarted, ok: opened && retried && restarted };
  };

  // Steps the fixed-timestep sim directly, so results don't depend on the browser's frame rate.
  window.runBots = function (maxSteps = 120 * 20, only) {
    const ti = window.__ti, results = [];
    for (let n = 0; n < BOTS.length; n++) {
      if (only !== undefined && n !== only) continue;
      const d0 = ti.deaths, trace = [];
      window.__tiBot = (v, input, s) => { BOTS[n](v, input, s); trace.push(`${Math.round(v.cx)},${Math.round(v.cy)}${v.onGround ? 'g' : ''}${v.riding ? 'r' : ''}${v.wall ? 'w' : ''}${input.jPressed ? 'J' : ''}`); };
      ti.start(n);
      let steps = 0;
      while (steps < maxSteps && ti.state === 'play' && ti.li === n) { ti.step(1); steps++; }
      const ok = ti.deaths === d0 && (ti.state === 'win' || ti.state === 'end');
      results.push({ level: n + 1, ok, simSeconds: +(steps / 120).toFixed(2), ...(ok ? {} : { last: trace.filter((_, k) => k % 6 === 0).slice(-(only !== undefined ? 60 : 14)).join(' ') }) });
      window.__tiBot = null;
    }
    return results;
  };
})();
