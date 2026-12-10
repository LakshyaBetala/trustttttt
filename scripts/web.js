// Web build for portals (Poki / CrazyGames / itch): npm run web   (CrazyGames SDK)  |  npm run web -- --poki   (Poki SDK)
//   npm run web -- --plain   no portal SDK and no ads (itch.io, a mirror)
//   npm run web -- --site    playtrustissues.com/play: webmoney.js (AdSense H5 ads + the Razorpay store behind web/api); npm run site uses it
// Copies www/ to dist/<portal> with the store flag on (no test codes), then zips it to ../releases/trust-issues-web-v<version>.zip.
// Ads come from the portal's SDK through www/portal.js; no store on the web (portal rules).
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const root = path.join(__dirname, '..'), poki = process.argv.includes('--poki'), site = process.argv.includes('--site'), plain = process.argv.includes('--plain') || site, kind = site ? 'site' : plain ? 'plain' : poki ? 'poki' : 'crazygames', out = path.join(root, 'dist', plain ? 'web' : kind); // one folder per portal; only it is cleared (Windows can hold `dist` itself open)
const ver = (fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8').match(/versionName "([^"]+)"/) || [])[1] || 'dev';
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'www'), out, { recursive: true });
const html = path.join(out, 'index.html'), src = fs.readFileSync(html, 'utf8');
if (!src.includes('window.__TI_RELEASE = false;')) throw new Error('release flag not found in www/index.html');
// the portal's ad SDK + portal.js replace the Android-only monetize.js (AdMob / Play Billing)
const sdk = poki ? 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js' : 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
if (!src.includes('<script src="monetize.js"></script>')) throw new Error('monetize.js tag not found in www/index.html');
fs.writeFileSync(html, src.replace('window.__TI_RELEASE = false;', 'window.__TI_RELEASE = true;').replace('<script src="monetize.js"></script>', site ? '<script src="webmoney.js"></script>' : plain ? '' : `<script src="${sdk}"></script>
  <script src="portal.js"></script>`));
fs.rmSync(path.join(out, 'monetize.js')); if (!site) fs.rmSync(path.join(out, 'webmoney.js'), { force: true });
if (!plain) { // portals: no links to our own site (Poki and CrazyGames reject games that send players elsewhere); a shared level travels as its code
  const gj = path.join(out, 'game.js'), g = fs.readFileSync(gj, 'utf8'), host = "const LINK_HOST = 'playtrustissues.com';";
  if (!g.includes(host)) throw new Error('LINK_HOST not found in game.js');
  fs.writeFileSync(gj, g.replace(host, "const LINK_HOST = ''; // portal build: share codes, not links"));
}
if (plain) { // a level link on an Android phone: open the app if it is installed, otherwise go to its store page (the link works again after the install)
  const page = fs.readFileSync(html, 'utf8'), hook = `<script>(function () { var c = new URLSearchParams(location.search).get('c'); if (!c || !/Android/i.test(navigator.userAgent) || /[?&]web=1/.test(location.search)) return; location.replace('intent://play?c=' + encodeURIComponent(c) + '#Intent;scheme=trustissues;package=com.playtrustissues.game;S.browser_fallback_url=' + encodeURIComponent('https://play.google.com/store/apps/details?id=com.playtrustissues.game') + ';end'); })();</script>`;
  if (!page.includes('<canvas id="c"')) throw new Error('canvas tag not found in www/index.html');
  fs.writeFileSync(html, page.replace('<canvas id="c"', hook + '\n  <canvas id="c"'));
}
const zip = path.join(root, '..', 'releases', `trust-issues-web-${kind}-v${ver}.zip`);
fs.rmSync(zip, { force: true });
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar'; // Windows' bsdtar (Git Bash's GNU tar cannot write zip)
execSync(`"${tar}" -a -cf "${zip}" -C "${out}" .`, { stdio: 'inherit' }); // bsdtar (Windows 10+, macOS) writes .zip with -a
console.log('web build:', zip);
