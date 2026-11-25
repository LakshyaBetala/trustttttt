// Final look: five worlds (a level with gaps each), 3rd person, a phone and a tall tablet. node scripts/final-shots.mjs outdir
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']}); const errs = [], bad = [];
const open = async (w, h, o = {}) => { const p = await (await b.newContext({viewport: {width: w, height: h}, ...o})).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('response', r => r.status() >= 400 && bad.push(r.url())); await p.goto(U); await p.waitForTimeout(3000); return p; };
const p = await open(1280, 720, {deviceScaleFactor: 2});
for (let k = 0; k < 5; k++) { await p.evaluate(k => window.__ti.start(window.__ti.startOf(k) + [4, 5, 3, 2, 5][k], 0), k); await p.waitForTimeout(4200); await p.screenshot({path: `${out}/f-w${k + 1}.png`}); }
await p.screenshot({path: `${out}/f-zoom.png`, clip: {x: 0, y: 420, width: 640, height: 300}});
const fps = await p.evaluate(() => new Promise(r => { let n = 0, t0 = performance.now(); const f = t => { n++; t - t0 < 2000 ? requestAnimationFrame(f) : r(Math.round(n / (t - t0) * 1000)); }; requestAnimationFrame(f); }));
for (const [n, w, h] of [['phone', 844, 390], ['tablet', 1024, 768]]) { const q = await open(w, h, {isMobile: true, hasTouch: true, deviceScaleFactor: 2}); await q.evaluate(() => window.__ti.start(window.__ti.startOf(1) + 5, 0)); await q.waitForTimeout(4200); await q.screenshot({path: `${out}/f-${n}.png`}); await q.context().close(); }
console.log('fps (software GL):', fps, '| missing files:', [...new Set(bad)].join(' ') || 'none', '|', errs.join(' ; ') || 'no errors'); await b.close();
