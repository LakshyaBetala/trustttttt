// The splash from the game's own logo (the __icon hook): node scripts/splash-shot.mjs   then python scripts/splash.py
import {chromium} from 'file:///C:/Users/laksh/doitforme1/node_modules/@playwright/test/index.mjs';
const b = await chromium.launch(); const p = await (await b.newContext({viewport: {width: 1280, height: 1280}, deviceScaleFactor: 1.2})).newPage();
await p.goto('http://127.0.0.1:8125/www/index.html'); await p.waitForTimeout(3000); await p.evaluate(() => window.__icon('splash')); await p.waitForTimeout(600); await p.screenshot({path: 'assets/splash.png'}); await b.close();
