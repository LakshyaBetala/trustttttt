// Landing page media from the real game: four v2.35 screenshots and a gameplay recording (Playwright video).
// node scripts/site-media.mjs <tmpdir>   (preview server on :8125 serving game/; then ffmpeg cuts the loop, see the end)
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const ctx = await b.newContext({viewport: {width: 1280, height: 720}, recordVideo: {dir: out, size: {width: 1280, height: 720}}});
const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
const wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
await p.goto(U); await wait(3000); await p.mouse.click(640, 582); await wait(1500); await p.mouse.click(1194, 32); await wait(2500); await p.mouse.click(640, 467); await wait(600);
const shot = async (n, lvl) => { await ev(i => window.__ti.start(i, 0), lvl); await wait(3200); await p.screenshot({path: `${out}/shot-${n}.png`}); };
await shot('w1', await ev(() => window.__ti.startOf(0) + 2));
await shot('w2', await ev(() => window.__ti.startOf(1) + 3));
await shot('w4', await ev(() => window.__ti.startOf(3) + 4));
await shot('boss', await ev(() => window.__ti.startOf(4) + 19));
// the clip: World 1, running and jumping into the lies; the marker tells the cutter where it starts
await ev(i => window.__ti.start(i, 0), await ev(() => window.__ti.startOf(0) + 1)); await wait(2500);
const t0 = Date.now(); console.log('CLIP_START_MS', t0);
const press = async (k, ms) => { await p.keyboard.down(k); await wait(ms); await p.keyboard.up(k); };
for (let r = 0; r < 4; r++) { await p.keyboard.down('ArrowRight'); await wait(500); await press('Space', 260); await wait(700); await press('Space', 330); await wait(900); await p.keyboard.up('ArrowRight'); await wait(1300); }
console.log('CLIP_LEN_MS', Date.now() - t0);
const v = p.video(); await ctx.close(); console.log('VIDEO', await v.path());
console.log(errs.length ? errs : 'no errors'); await b.close();
