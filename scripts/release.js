// Store build: npm run release
// Flips window.__TI_RELEASE to true (no test codes, no unwired BUY AURA / NO ADS buttons), syncs Capacitor, builds the
// release bundle (android/app/build/outputs/bundle/release/app-release.aab), then flips the flag back so the repo stays a
// debug/testing build. The bundle still has to be signed with your upload key (see STORE_COMPLIANCE.md).
// Warns loudly (never fails) while Google's sample AdMob IDs are still in place.
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const html = path.join(__dirname, '..', 'www', 'index.html');
const src = fs.readFileSync(html, 'utf8');
if (!src.includes('window.__TI_RELEASE = false;')) throw new Error('release flag not found in www/index.html');
// Loud, non-fatal: Google's sample AdMob IDs serve test ads only, and shipping them earns nothing.
const root = path.join(__dirname, '..');
const sampleAds = [];
if (/<string name="admob_app_id"[^>]*>ca-app-pub-3940256099942544~/.test(fs.readFileSync(path.join(root, 'android/app/src/main/res/values/strings.xml'), 'utf8')))
  sampleAds.push('AdMob APP ID      -> android/app/src/main/res/values/strings.xml (admob_app_id)');
if (/REAL_IDS = \{[^}]*: ''/.test(fs.readFileSync(path.join(root, 'www/monetize.js'), 'utf8'))) // any unit left empty
  sampleAds.push('AdMob ad unit IDs -> www/monetize.js (REAL_IDS at the top)');
if (sampleAds.length) console.warn(['', '!'.repeat(72), '!!  WARNING: SAMPLE ADMOB IDS STILL IN PLACE: this build shows TEST ADS only.', ...sampleAds.map(s => '!!    ' + s), '!'.repeat(72), ''].join('\n'));
const run = (cmd, cwd) => execSync(cmd, { cwd: cwd || path.join(__dirname, '..'), stdio: 'inherit', env: process.env });
try {
  fs.writeFileSync(html, src.replace('window.__TI_RELEASE = false;', 'window.__TI_RELEASE = true;'));
  run('npx cap sync android');
  const android = path.join(__dirname, '..', 'android');
  run(`"${path.join(android, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}" bundleRelease assembleRelease`, android); // the AAB for Play, and the same release as an APK for the website (no test codes)
  console.log('release bundle: android/app/build/outputs/bundle/release/app-release.aab (unsigned: sign it with your upload key)');
} finally {
  fs.writeFileSync(html, src);
  run('npx cap sync android'); // the debug build goes back to the testing flag
}
