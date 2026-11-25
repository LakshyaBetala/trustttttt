// The shop as it looks now. node scripts/shop-shot.mjs outdir [tag]
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], tag = process.argv[3] || '', U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}})).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(U); await p.waitForTimeout(3000); await p.mouse.click(640, 582); await p.waitForTimeout(1500); await p.mouse.click(1194, 32); await p.waitForTimeout(2500);
await p.mouse.click(640, 467); await p.waitForTimeout(1500); await p.screenshot({path: `${out}/${tag}title.png`});
await p.mouse.click(389, 668); await p.waitForTimeout(2000); await p.screenshot({path: `${out}/${tag}shop.png`});
console.log(await p.evaluate(() => window.__ti.state), errs.length ? errs.join('\n') : 'no errors'); await b.close();
