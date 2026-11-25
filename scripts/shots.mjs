// Screenshots of the current look: setup -> intro -> title, then a level from each world via the test hook. node scripts/shots.mjs outdir [tag]
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], tag = process.argv[3] || '', U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}})).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(U); await p.waitForTimeout(3000); await p.mouse.click(640, 582); await p.waitForTimeout(4500);
await p.screenshot({path: `${out}/${tag}intro.png`}); await p.mouse.click(1194, 32); await p.waitForTimeout(3000);
await p.keyboard.press('Enter'); await p.waitForTimeout(1500); await p.screenshot({path: `${out}/${tag}title.png`});
const starts = await p.evaluate(() => window.WORLDS.map((w, k) => window.__ti.startOf(k)));
for (const [k, s] of starts.entries()) {
  await p.evaluate(i => window.__ti.start(i, 0), s + 1); await p.waitForTimeout(3500);
  await p.screenshot({path: `${out}/${tag}w${k + 1}.png`});
}
console.log(errs.length ? errs.join('\n') : 'no errors'); await b.close();
