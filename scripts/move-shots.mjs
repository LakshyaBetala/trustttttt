// The moments a still screenshot misses: the beam mid-flight, the walk, the ending, the ledge wobble, the idle. node scripts/move-shots.mjs outdir
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}})).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const shot = n => p.screenshot({path: `${out}/m-${n}.png`});
await p.goto(U); await p.waitForTimeout(3000); await p.mouse.click(640, 582); await p.waitForTimeout(900); await shot('walk1'); await p.waitForTimeout(500); await shot('walk2');
for (let g = 0; g < 60 && await p.evaluate(() => window.__ti.sceneLine) < 11; g++) { await p.mouse.click(400, 600); await p.waitForTimeout(380); }
await p.waitForTimeout(350); await shot('beam1'); await p.waitForTimeout(250); await shot('beam2');
await p.evaluate(() => window.__ti.scene('end')); await p.waitForTimeout(1200);
const seen = {};
for (let g = 0; g < 90; g++) {
  const l = await p.evaluate(() => window.__ti.sceneLine); if (l < 0) break;
  if (l === 4 && !seen.dawn) { seen.dawn = 1; await p.waitForTimeout(2200); await shot('dawn'); }
  if (l === 9 && !seen.swap) { seen.swap = 1; await p.waitForTimeout(260); await shot('swap'); await p.waitForTimeout(2600); await shot('after'); }
  if (l > 10) break;
  await p.mouse.click(400, 600); await p.waitForTimeout(420);
}
await p.evaluate(() => { window.__ti.start(window.__ti.startOf(0) + 1, 0); }); await p.waitForTimeout(3200);
const h = await p.evaluate(() => window.__ti.hero); await p.waitForTimeout(3400); await shot('idle');
// walk him to the first ledge: step right until the tile under his middle is open, then stop on the lip
await p.evaluate(() => { const t = window.__ti; t.key('ArrowRight', true); let n = 0; const g0 = t.hero.y; while (n++ < 400 && t.hero.x < 6 * 40 - 13) t.step(1); t.key('ArrowRight', false); t.place(6 * 40 - 12, t.hero.y - 13 + 0); t.step(3); });
await p.waitForTimeout(700); await shot('ledge'); console.log(JSON.stringify(h), JSON.stringify(await p.evaluate(() => [window.__ti.hero, window.__ti.state])));
console.log(errs.length ? errs.join('\n') : 'no errors'); await b.close();
