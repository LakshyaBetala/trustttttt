// The narrator everywhere he appears, the devil turn, the ending, the cliffhanger and the victory screen. node scripts/story-shots.mjs outdir [w h]
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const [, , out, w = 1280, h = 720] = process.argv, U = 'http://127.0.0.1:8125/www/index.html', tag = w === 1280 || w === '1280' ? '' : w + '-';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: +w, height: +h}})).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
const shot = n => p.screenshot({path: `${out}/s-${tag}${n}.png`}), ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
await p.goto(U); await wait(3000); await shot('setup'); await p.keyboard.press('Enter'); await p.mouse.click(+w / 2, +h * 0.808); await wait(2500);
// to the first line of a scene, then line by line
const run = async (id, at) => { await ev(i => window.__ti.scene(i), id); await wait(1400); let last = -1; for (let g = 0; g < 200; g++) { const l = await ev(() => window.__ti.sceneLine); if (l < 0) break; if (l !== last) { last = l; for (const [ms, n] of at[l] || []) { await wait(ms); await shot(id + n); } } await p.keyboard.press('Space'); await wait(230); } };
await run('intro', {4: [[900, '-talk']], 8: [[900, '-laugh']], 18: [[900, '-omg']]});
await run('enter', {2: [[1200, '-back']], 5: [[900, '-talk']], 7: [[700, '-turn1'], [700, '-turn2'], [420, '-break'], [900, '-devil']], 8: [[1500, '-sys']]});
await run('end', {0: [[0, '-a'], [1200, '-b']], 1: [[700, '-c']], 7: [[900, '-viral']], 9: [[350, '-swap'], [2400, '-after']], 10: [[900, '-stick']], 15: [[900, '-please']]});
await ev(() => window.__ti.start(window.__ti.startOf(0) + 2, 0)); await wait(3000); await shot('w1');
await ev(() => window.__ti.start(window.__ti.startOf(3) + 4, 0)); await wait(3000); await shot('w4');
await ev(() => window.__ti.start(window.__ti.startOf(4) + 11, 0)); await wait(3500); await shot('w5-fear');
await ev(() => window.__ti.start(window.__ti.startOf(4) + 19, 0)); await wait(3500); await shot('w5-boss');
await ev(() => window.__ti.endNow(true)); for (const [ms, n] of [[1800, 1], [5400, 2], [3300, 3], [3300, 4], [1500, 5]]) { await wait(ms); await shot('sting' + n); }
await wait(2600); await shot('win1'); await wait(9500); await shot('win2');
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await b.close();
