// Website build: npm run site  ->  dist/site (deployed to Vercel: npx vercel deploy --prod from dist/site; see site/DEPLOY.md)
// The landing page, privacy policy and press kit come from site/; the playable game is the plain web build (no ads, no portal SDK)
// at /play/, where ?c=<code> opens a shared level and Android phones are sent to the app or its store page.
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist', 'site'), web = path.join(root, 'dist', 'web');
execSync('node scripts/web.js --site', { cwd: root, stdio: 'inherit' });
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), out, { recursive: true, filter: f => !f.endsWith('.md') });
fs.cpSync(web, path.join(out, 'play'), { recursive: true });
{ const ver = (fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8').match(/versionName "([^"]+)"/) || [])[1], rel = path.join(root, '..', 'releases'), want = path.join(rel, `trust-issues-v${ver}.apk`), newest = fs.readdirSync(rel).filter(n => /^trust-issues-v[\d.]+\.apk$/.test(n)).sort((a, b) => fs.statSync(path.join(rel, b)).mtimeMs - fs.statSync(path.join(rel, a)).mtimeMs)[0], apk = fs.existsSync(want) ? want : newest ? path.join(rel, newest) : want; // no APK built for this version: keep serving the newest one // the Android beta: /download/trust-issues.apk
  if (fs.existsSync(apk)) { fs.mkdirSync(path.join(out, 'download'), { recursive: true }); fs.copyFileSync(apk, path.join(out, 'download', 'trust-issues.apk')); console.log('apk:', path.basename(apk)); } else console.warn('no APK for v' + ver + ' in releases/: the download button will 404'); }
fs.cpSync(path.join(root, 'web', 'api'), path.join(out, 'api'), { recursive: true });
const pub = (fs.readFileSync(path.join(root, 'www', 'webmoney.js'), 'utf8').match(/const ADSENSE = '(ca-pub-\d+)'/) || [])[1]; // AdSense wants ads.txt at the root once ads are on
if (pub) for (const p of ['index.html', 'press/index.html', 'privacy/index.html', 'terms/index.html', 'refund/index.html', 'contact/index.html']) { const f = path.join(out, p); if (fs.existsSync(f)) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</head>', `  <meta name="google-adsense-account" content="${pub}">\n  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pub}" crossorigin="anonymous"></script>\n</head>`)); }
if (pub) fs.writeFileSync(path.join(out, 'app-ads.txt'), `google.com, ${pub.replace('ca-', '')}, DIRECT, f08c47fec0942fa0
`); // AdMob checks app-ads.txt on the developer site the Play listing names
if (pub) fs.writeFileSync(path.join(out, 'ads.txt'), `google.com, ${pub.replace('ca-', '')}, DIRECT, f08c47fec0942fa0
`); // the store's server side (Vercel functions)
const vlink = path.join(root, 'web', '.vercel'); if (fs.existsSync(vlink)) fs.cpSync(vlink, path.join(out, '.vercel'), { recursive: true }); // keeps deploys going to the same Vercel project
// the game page gets its own title, description and share card for links pasted in chats
const play = path.join(out, 'play', 'index.html'), html = fs.readFileSync(play, 'utf8');
if (!html.includes('<title>Trust Issues</title>')) throw new Error('title tag not found in the web build');
fs.writeFileSync(play, html.replace('<title>Trust Issues</title>', `<title>Play Trust Issues · free in your browser</title>
  <meta name="description" content="Play Trust Issues free in your browser. The narrator lies. The floor lies. Jump anyway.">
  <link rel="canonical" href="https://playtrustissues.com/play/">
  <meta property="og:type" content="website"><meta property="og:site_name" content="Trust Issues"><meta property="og:url" content="https://playtrustissues.com/play/">
  <meta property="og:title" content="Play Trust Issues free · the rage game where the narrator lies"><meta property="og:description" content="A free rage platformer in your browser. The narrator lies, the floor lies, the exit lies. Jump anyway.">
  <meta property="og:image" content="https://playtrustissues.com/img/og.png"><meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"VideoGame","name":"Trust Issues","url":"https://playtrustissues.com/play/","image":"https://playtrustissues.com/img/og.png","description":"A free rage platformer in your browser where the narrator lies.","genre":["Platformer","Rage game"],"gamePlatform":["Web browser","Android"],"playMode":"SinglePlayer","applicationCategory":"Game","operatingSystem":"Any","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}</script>`).replace('<body>', `<body>
  <div style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"><h1>Trust Issues: a free rage platformer where the narrator lies</h1><p>Play Trust Issues free in your browser. Five worlds of trolling traps, a streamer narrator who lies about every floor, door and button, skins, a daily level and a level editor to send traps to your friends. No download needed. Also on Android.</p></div>`));
{ const day = new Date().toISOString().slice(0, 10); fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [['', '1.0', 'weekly'], ['play/', '0.9', 'weekly'], ['press/', '0.5', 'monthly'], ['privacy/', '0.3', 'yearly'], ['terms/', '0.3', 'yearly'], ['refund/', '0.3', 'yearly'], ['contact/', '0.4', 'yearly']].map(([u, pr, f]) => `  <url><loc>https://playtrustissues.com/${u}</loc><lastmod>${day}</lastmod><changefreq>${f}</changefreq><priority>${pr}</priority></url>`).join('\n') + '\n</urlset>\n'); }
let n = 0, bytes = 0; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else { n++; const s = fs.statSync(f).size; bytes += s; if (s > 100 * 1024 * 1024) throw new Error('over the 100 MB file limit for a Vercel deployment: ' + f); } } })(out);
console.log(`site: dist/site (${n} files, ${(bytes / 1048576).toFixed(1)} MB)`);
