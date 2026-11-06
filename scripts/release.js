// Store build: npm run release
// Flips window.__TI_RELEASE to true (no test codes, no unwired BUY AURA / NO ADS buttons), syncs Capacitor, builds the
// release bundle (android/app/build/outputs/bundle/release/app-release.aab), then flips the flag back so the repo stays a
// debug/testing build. The bundle still has to be signed with your upload key (see STORE_COMPLIANCE.md).
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const html = path.join(__dirname, '..', 'www', 'index.html');
const src = fs.readFileSync(html, 'utf8');
if (!src.includes('window.__TI_RELEASE = false;')) throw new Error('release flag not found in www/index.html');
const run = (cmd, cwd) => execSync(cmd, { cwd: cwd || path.join(__dirname, '..'), stdio: 'inherit', env: process.env });
try {
  fs.writeFileSync(html, src.replace('window.__TI_RELEASE = false;', 'window.__TI_RELEASE = true;'));
  run('npx cap sync android');
  const android = path.join(__dirname, '..', 'android');
  run(`"${path.join(android, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}" bundleRelease`, android);
  console.log('release bundle: android/app/build/outputs/bundle/release/app-release.aab (unsigned: sign it with your upload key)');
} finally {
  fs.writeFileSync(html, src);
  run('npx cap sync android'); // the debug build goes back to the testing flag
}
