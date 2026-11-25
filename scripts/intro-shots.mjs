// Play the story intro and capture key moments. node scripts/intro-shots.mjs outdir
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const out = process.argv[2], U = 'http://127.0.0.1:8125/www/index.html';
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}})).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(U); await p.waitForTimeout(3000); await p.mouse.click(640, 582); await p.waitForTimeout(1800);
await p.screenshot({path: `${out}/i-walk.png`});
const line = () => p.evaluate(() => window.__ti.sceneLine);
const want = { 2: 'i-tap', 6: 'i-live', 8: 'i-laugh', 11: 'i-capture', 13: 'i-stick' };
for (let guard = 0; guard < 80; guard++) {
  const l = await line(); if (l < 0 || l > 13) break;
  if (want[l]) { await p.waitForTimeout(l === 11 ? 1500 : 1300); await p.screenshot({path: `${out}/${want[l]}.png`}); delete want[l]; }
  await p.mouse.click(400, 600); await p.waitForTimeout(450);
}
console.log(errs.length ? errs.join('\n') : 'no errors'); await b.close();
