// Web build for portals (Poki / CrazyGames / itch): npm run web   (CrazyGames SDK)  |  npm run web -- --poki   (Poki SDK)
//   npm run web -- --plain   no portal SDK and no ads: the build to host yourself (the play link; ?c=<code> opens a shared level)
// Copies www/ to dist/<portal> with the store flag on (no test codes), then zips it to ../releases/trust-issues-web-v<version>.zip.
// Ads come from the portal's SDK through www/portal.js; no store on the web (portal rules).
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const root = path.join(__dirname, '..'), poki = process.argv.includes('--poki'), plain = process.argv.includes('--plain'), kind = plain ? 'plain' : poki ? 'poki' : 'crazygames', out = path.join(root, 'dist', plain ? 'web' : kind); // one folder per portal; only it is cleared (Windows can hold `dist` itself open)
const ver = (fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8').match(/versionName "([^"]+)"/) || [])[1] || 'dev';
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'www'), out, { recursive: true });
const html = path.join(out, 'index.html'), src = fs.readFileSync(html, 'utf8');
if (!src.includes('window.__TI_RELEASE = false;')) throw new Error('release flag not found in www/index.html');
// the portal's ad SDK + portal.js replace the Android-only monetize.js (AdMob / Play Billing)
const sdk = poki ? 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js' : 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
if (!src.includes('<script src="monetize.js"></script>')) throw new Error('monetize.js tag not found in www/index.html');
fs.writeFileSync(html, src.replace('window.__TI_RELEASE = false;', 'window.__TI_RELEASE = true;').replace('<script src="monetize.js"></script>', plain ? '' : `<script src="${sdk}"></script>
  <script src="portal.js"></script>`));
fs.rmSync(path.join(out, 'monetize.js'));
const zip = path.join(root, '..', 'releases', `trust-issues-web-${kind}-v${ver}.zip`);
fs.rmSync(zip, { force: true });
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar'; // Windows' bsdtar (Git Bash's GNU tar cannot write zip)
execSync(`"${tar}" -a -cf "${zip}" -C "${out}" .`, { stdio: 'inherit' }); // bsdtar (Windows 10+, macOS) writes .zip with -a
console.log('web build:', zip);
