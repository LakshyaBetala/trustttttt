// Shared bot harness (browser + node). Bots live in test/bots/wN.js as BOTS[N] = [fn × 10]; fn(view, input, s).
// runBots({world, only, maxSteps}) steps the fixed-timestep sim directly, for every variant of every sublevel.
(function (root) {
  'use strict';
  root.BOTS = root.BOTS || {};
  // Daily templates: compiled custom levels, one bot each.
  root.runDaily = function (opts = {}) {
    const ti = root.__ti, results = [];
    (root.DAILY ? root.DAILY.TEMPLATES : []).forEach((t, n) => {
      const bot = (root.BOTS.daily || [])[n], d0 = ti.deaths, trace = [];
      if (!bot) { results.push({ level: `daily-${n}`, ok: false, last: 'no bot' }); return; }
      root.__tiBot = (view, input, s) => { bot(view, input, s); trace.push(`${Math.round(view.cx)},${Math.round(view.cy)}${view.onGround ? 'g' : ''}${input.jPressed ? 'J' : ''}`); };
      ti.load(root.DAILY.forDay(n), 'title');
      let steps = 0; const max = opts.maxSteps || 120 * 25;
      while (steps < max && ti.state === 'play') { ti.step(1); steps++; }
      const ok = ti.deaths === d0 && ti.state === 'win';
      results.push({ level: `daily-${n} ${t.title}`, variant: 0, ok, simSeconds: +(steps / 120).toFixed(2), ...(ok ? {} : { last: trace.filter((_, k) => k % 6 === 0).slice(-(opts.verbose ? 60 : 12)).join(' ') }) });
      root.__tiBot = null;
    });
    return results;
  };
  root.runBots = function (opts = {}) {
    const ti = root.__ti, results = [], ws = ti.worldSize;
    for (let i = 0; i < ti.count; i++) {
      const w = Math.floor(i / ws) + 1, sub = i % ws, wn = (root.WORLDS[w - 1] || {}).num || w; // file number when known
      if (opts.world && wn !== opts.world) continue;
      if (opts.only !== undefined && i !== opts.only) continue;
      const bot = (root.BOTS[wn] || [])[sub];
      const nv = Math.max(1, ti.variants(i));
      for (let v = 0; v < nv; v++) {
        if (!bot) { results.push({ level: `W${wn}-${sub + 1}`, variant: v, ok: false, last: 'no bot' }); continue; }
        const d0 = ti.deaths, trace = [];
        root.__tiBot = (view, input, s) => { bot(view, input, s); trace.push(`${Math.round(view.cx)},${Math.round(view.cy)}${view.onGround ? 'g' : ''}${view.riding ? 'r' : ''}${view.wall ? 'w' : ''}${input.jPressed ? 'J' : ''}`); };
        ti.start(i, v);
        let steps = 0; const max = opts.maxSteps || 120 * 25;
        while (steps < max && ti.state === 'play' && ti.li === i) { ti.step(1); steps++; }
        const ok = ti.deaths === d0 && (ti.state === 'win' || ti.state === 'worldclear' || ti.state === 'end');
        results.push({ level: `W${wn}-${sub + 1}`, variant: v, ok, simSeconds: +(steps / 120).toFixed(2), ...(ok ? {} : { last: trace.filter((_, k) => k % 6 === 0).slice(-(opts.only !== undefined ? 60 : 12)).join(' ') }) });
        root.__tiBot = null;
      }
    }
    return results;
  };
})(typeof window !== 'undefined' ? window : globalThis);
