// Every skin big (shop pages) and the hero close up in each world. node scripts/skins-shot.mjs outdir
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2})).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(U); await p.waitForTimeout(3000); await p.mouse.click(640, 582); await p.waitForTimeout(1500); await p.mouse.click(1194, 32); await p.waitForTimeout(2500); await p.mouse.click(640, 467); await p.waitForTimeout(1200);
await p.mouse.click(389, 668); await p.waitForTimeout(1500); await p.screenshot({path: `${out}/k-shop1.png`});
await p.mouse.click(706, 528); await p.waitForTimeout(1500); await p.screenshot({path: `${out}/k-shop2.png`});
await p.mouse.click(706, 528); await p.waitForTimeout(1500); await p.screenshot({path: `${out}/k-shop3.png`});
for (let k = 0; k < 5; k++) { await p.evaluate(k => window.__ti.start(window.__ti.startOf(k) + 2, 0), k); await p.waitForTimeout(5500); await p.screenshot({path: `${out}/k-w${k + 1}.png`}); }
console.log(errs.length ? errs.join('\n') : 'no errors'); await b.close();
