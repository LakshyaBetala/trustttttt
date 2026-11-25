// Close-ups of the hero's poses, and the beam frame by frame. node scripts/move-shots2.mjs outdir
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2})).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(U); await p.waitForTimeout(3000); await p.mouse.click(640, 582); await p.waitForTimeout(1500);
for (let g = 0; g < 60 && await p.evaluate(() => window.__ti.sceneLine) < 11; g++) { await p.mouse.click(400, 600); await p.waitForTimeout(g > 18 ? 160 : 330); }
for (let i = 0; i < 6; i++) await p.screenshot({path: `${out}/n-beam${i}.png`, clip: {x: 60, y: 40, width: 900, height: 400}});
await p.mouse.click(1194, 32); await p.waitForTimeout(2500);
await p.evaluate(() => window.__ti.start(window.__ti.startOf(0) + 1, 0)); await p.waitForTimeout(3500);
const at = async (n, dx = 0) => { const c = await p.evaluate(() => { const h = window.__ti.hero, c = window.__ti.cam; return {x: (h.x - c.x) * c.z + 0, y: (h.y - c.y) * c.z, z: c.z}; }); const cx = 1280 / 2 + 0; await p.screenshot({path: `${out}/n-${n}.png`}); return c; };
console.log(JSON.stringify(await p.evaluate(() => [window.__ti.hero, window.__ti.cam])));
await p.waitForTimeout(2600); await at('idle1'); await p.waitForTimeout(3300); await at('idle2');
await p.evaluate(() => { const t = window.__ti; t.place(230, t.hero.y - 13); }); await p.waitForTimeout(500); await at('ledge1'); await p.waitForTimeout(160); await at('ledge2');
console.log('on the lip:', JSON.stringify(await p.evaluate(() => [window.__ti.hero, window.__ti.state])));
await p.evaluate(() => { const t = window.__ti; t.place(60, t.hero.y - 13); }); await p.waitForTimeout(200);
await p.keyboard.down('ArrowRight'); await p.waitForTimeout(180); await at('run1'); await p.keyboard.down('Space'); await p.waitForTimeout(120); await at('jump1'); await p.keyboard.up('Space'); await p.waitForTimeout(160); await at('fall1'); await p.keyboard.up('ArrowRight');
console.log(errs.length ? errs.join('\n') : 'no errors'); await b.close();
