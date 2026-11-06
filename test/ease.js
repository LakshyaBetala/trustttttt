// How much easier does each skin make the WHOLE game? node test/ease.js [--lag 8] [--sweep]
// An imprecise player: every sublevel (variant 0) is played by its solver bot with a fixed reaction delay of 0..LAG
// steps. s[i][L] = did it clear sublevel i without dying at delay L. A world run is then simulated from those per-level
// clear chances: death on sublevel 1 retries it, death later restarts the world (no checkpoints).
//   LOCK IN : measured directly (the bot route is unchanged, only the hit box is kinder).
//   CHARM   : the chaser delay is measured directly; the slower cannon is modelled as a shorter reaction delay on
//             levels with bullets (bots time cannon shots, so slowing cannons would only confuse the bot).
//   FEAR    : modelled the same way: things 10% slower near you = your reaction delay is 10% shorter relative to
//             them, on levels with moving hazards or chasers.
//   HALO: one save every world run (not on level 1). MANIFEST: charges after PERK.rewindCharge unabsorbed deaths (level 3+).
//   MENACE: FEAR (everything PERK.fearSlow) plus TERROR, the same one save per run as the halo.
// ease = 1 − attempts(with perk) / attempts(no perk) over all five worlds.
'use strict';
const args = process.argv.slice(2), LAG = args.includes('--lag') ? +args[args.indexOf('--lag') + 1] : 8, sweep = args.includes('--sweep'), RUNS = +(args.includes('--runs') ? args[args.indexOf('--runs') + 1] : 3000);
globalThis.__tiPerks = true;

function play(skinId, perkOverride = {}) {
  const { ti } = require('./load.js')({ storage: new Map([['ti_skin', JSON.stringify(skinId)], ['ti_owned', JSON.stringify(['classic', skinId])], ['ti_unlocked', '5']]) });
  Object.assign(ti.perk, perkOverride);
  const B = globalThis.BOTS, ok = [], flags = [];
  for (let i = 0; i < ti.count; i++) {
    const bot = B[ti.worldOf(i) + 1][ti.subOf(i)], row = [], f = { moving: false, chase: false, bullets: false };
    for (let lag = 0; lag <= LAG; lag++) {
      const cur = { l: false, r: false, j: false, jPressed: false }, buf = [];
      globalThis.__tiBot = (v, inp, st) => {
        if (v.hazards.length) f.moving = true; if (v.bullets.length) f.bullets = true; if (ti.chasing) f.chase = true;
        cur.jPressed = false; bot(v, cur, st); buf.push({ ...cur });
        const d = buf.length > lag ? buf.shift() : { l: false, r: false, j: false, jPressed: false };
        inp.l = d.l; inp.r = d.r; inp.j = d.j; inp.jPressed = d.jPressed;
      };
      const d0 = ti.deaths; ti.start(i, 0); let n = 0;
      while (n++ < 120 * 30 && ti.state === 'play' && ti.li === i) ti.step(1);
      row.push(ti.deaths === d0 && ['win', 'worldclear', 'end'].includes(ti.state) ? 1 : 0);
    }
    ok.push(row); flags.push(f);
  }
  globalThis.__tiBot = null;
  return { ok, flags, sizes: [0, 1, 2, 3, 4].map(w => ti.sizeOf(w)), starts: [0, 1, 2, 3, 4].map(w => ti.startOf(w)), perk: { ...ti.perk } };
}
const qOf = row => Math.max(0.02, row.reduce((a, b) => a + b, 0) / row.length);
// a shorter effective reaction delay: success at delay L becomes success at round(L * k) of the no-perk run
const scaled = (row, k) => row.map((_, L) => row[Math.min(row.length - 1, Math.round(L * k))]);

// lifeCharge / rewindCharge: the extra life / rewind arms after that many deaths (the in-game charge meter)
function worldCost(qs, { qsAfter = null, after = 0, lives = 0, livesEvery = 1, rewind = 0, rewindEvery = 1, lifeCharge = 0, rewindCharge = 0 } = {}, runs = RUNS) {
  let z = 12345; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647;
  let total = 0;
  for (let r = 0; r < runs; r++) {
    let pos = 0, n = 0, run = 0, life = lifeCharge ? 1 : lives, rw = rewindCharge ? 1 : rewind, cl = 0, cr = 0; const dAt = new Array(qs.length).fill(0); // charged perks start every world full
    while (pos < qs.length && n < 2e6) {
      n++;
      if (rnd() < (qsAfter && dAt[pos] >= after ? qsAfter[pos] : qs[pos])) { pos++; continue; }
      dAt[pos]++;
      if (pos > 0 && life > 0) { life--; continue; } // halo: never spent on level 1 (free retry there)
      if (pos > 1 && rw > 0) { rw--; pos--; continue; } // manifest: level 3+ only
      if (lifeCharge && ++cl >= lifeCharge) { cl = 0; life = 1; }
      if (rewindCharge && ++cr >= rewindCharge) { cr = 0; rw = 1; }
      if (pos > 0) { pos = 0; run++; if (!lifeCharge) life = run % livesEvery === 0 ? lives : 0; if (!rewindCharge) rw = run % rewindEvery === 0 ? rewind : 0; }
    }
    total += n;
  }
  return total / runs;
}
const total = (m, qs, opt) => m.sizes.reduce((sum, n, w) => sum + worldCost(qs.slice(m.starts[w], m.starts[w] + n), Object.assign({}, opt, opt.qsAfter ? { qsAfter: opt.qsAfter.slice(m.starts[w], m.starts[w] + n) } : {})), 0);

const t0 = Date.now();
const base = play('classic'), qBase = base.ok.map(qOf), c0 = total(base, qBase, {});
if (args.includes('--worlds')) { // difficulty curve: expected sublevel attempts per world for the imprecise player, no perk
  base.sizes.forEach((n, w) => { const qs = qBase.slice(base.starts[w], base.starts[w] + n), c = worldCost(qs, {}); console.log(`W${w + 1}  ${String(n).padStart(2)} levels  avg clear chance ${(qs.reduce((a, b) => a + b, 0) / n).toFixed(2)}  hardest ${Math.min(...qs).toFixed(2)}  ~${Math.round(c)} attempts`); });
  process.exit(0);
}
const ease = c => +(100 * (1 - c / c0)).toFixed(1);
const out = [];
const fine = args.includes('--fine');
const scopes = args.includes('--scope') ? ['bullets', 'swing'] : null;
const lockCfg = scopes ? [null] : fine ? [3.1, 3.2, 3.3, 3.4] : sweep ? [3.5, 4, 4.5, 5] : [null];
const lockList = args.includes('--lockafter') ? [2, 3, 5, 8, 12, 20] : !(fine || scopes) ? [base.perk.lockAfter] : null; // default: the shipped setting
if (lockList) { const r = play('sigma', { lockAfter: 0 }), qg = r.ok.map(qOf); for (const a of lockList) out.push(['sigma', `LOCK IN after ${a} deaths on a sublevel`, ease(total(base, qBase, { qsAfter: qg, after: a }))]); }
else if (scopes) for (const sc of scopes) { const r = play('sigma', { lockScope: sc }); out.push(['sigma', `LOCK IN grace vs ${sc} only`, ease(total(base, r.ok.map(qOf), {}))]); }
else for (const m of lockCfg) { const r = play('sigma', m ? { lockMargin: m } : {}); out.push(['sigma', `LOCK IN margin ${r.perk.lockMargin}`, ease(total(base, r.ok.map(qOf), {}))]); }
const charmCfg = fine ? [1.15, 1.2, 1.25, 1.3] : [null];
const rizzRun = play('rizz', { charmCannon: 1 });
for (const d of charmCfg) {
  const cannon = fine ? d : base.perk.charmCannon, r = rizzRun;
  const k = 1 / cannon, qs = r.ok.map((row, i) => qOf(base.flags[i].bullets ? scaled(row, k).map((v, L) => Math.max(v, row[L])) : row));
  out.push(['rizz', `CHARM delay ${r.perk.charmDelay}s, cannons ×${cannon}`, ease(total(base, qs, {}))]);
}
for (const f of fine ? [0.94, 0.93, 0.92, 0.91] : sweep ? [0.9, 0.85, 0.8, 0.75, 0.7] : [base.perk.fearSlow]) {
  const qs = base.ok.map((row, i) => qOf(base.flags[i].moving || base.flags[i].chase ? scaled(row, f) : row));
  out.push(['menace', `FEAR ${Math.round((1 - f) * 100)}% slower + TERROR (1 save per run)`, ease(total(base, qs, { lives: 1 }))]);
}
const charges = fine || sweep ? [8, 10, 12, 15, 20] : null;
out.push(['goat', 'HALO: 1 save every world run', ease(total(base, qBase, { lives: 1 }))]);
for (const c of charges || [base.perk.rewindCharge]) out.push(['delulu', `MANIFEST charges after ${c} deaths`, ease(total(base, qBase, { rewindCharge: c }))]);
console.log(`imprecise player: reaction delay 0..${LAG} steps (≤ ${Math.round(LAG / 120 * 1000)} ms). No perk: ${Math.round(c0)} sublevel attempts for all 5 worlds.`);
for (const [id, cfg, e] of out) console.log(`${id.padEnd(7)} ${cfg.padEnd(40)} ${String(e).padStart(6)}% easier`);
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
