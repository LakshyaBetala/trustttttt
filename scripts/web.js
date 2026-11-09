// Web build for portals (Poki / CrazyGames / itch): npm run web
// Copies www/ to dist/web with the store flag on (no test codes), then zips it to ../releases/trust-issues-web-v<version>.zip.
// No native ads or store on the web (monetize.js finds no Capacitor and stays off); a portal's own ad SDK is a later step.
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist', 'web');
const ver = (fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8').match(/versionName "([^"]+)"/) || [])[1] || 'dev';
fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
fs.cpSync(path.join(root, 'www'), out, { recursive: true });
const html = path.join(out, 'index.html'), src = fs.readFileSync(html, 'utf8');
if (!src.includes('window.__TI_RELEASE = false;')) throw new Error('release flag not found in www/index.html');
fs.writeFileSync(html, src.replace('window.__TI_RELEASE = false;', 'window.__TI_RELEASE = true;'));
const zip = path.join(root, '..', 'releases', `trust-issues-web-v${ver}.zip`);
fs.rmSync(zip, { force: true });
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar'; // Windows' bsdtar (Git Bash's GNU tar cannot write zip)
execSync(`"${tar}" -a -cf "${zip}" -C "${out}" .`, { stdio: 'inherit' }); // bsdtar (Windows 10+, macOS) writes .zip with -a
console.log('web build:', zip);
