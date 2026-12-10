// Online layer rules (accounts, scores, anti-cheat) shared by player.js, score.js and board.js. Not a route.
// Pure functions first (unit-tested in test/online.test.js without a network), then the request helpers.
// Env: DATABASE_URL (Neon), ONLINE_VERSIONS optional comma list ("2.36,2.37"): when set, scores from other game versions are refused.
'use strict';
const crypto = require('crypto');

// ---------- names ----------
const RESERVED = new Set(['admin', 'administrator', 'mod', 'moderator', 'narrator', 'narr8r', 'support', 'unc', 'trustissues', 'trust_issues', 'official',
  'staff', 'dev', 'developer', 'system', 'root', 'null', 'undefined', 'anonymous', 'anon', 'player', 'guest', 'help', 'owner', 'razorpay', 'google', 'poki']);
// matched inside the name after leet folding and dropping underscores; kept to stems that rarely hide inside innocent words (grape, torpedo, peacock go to the exact list)
const BLOCK_IN = ['fuck', 'fuk', 'shit', 'cunt', 'nigg', 'nigga', 'faggot', 'rapist', 'nazi', 'hitler', 'bitch', 'whore', 'slut', 'retard', 'porn',
  'pussy', 'penis', 'vagina', 'chutiya', 'chutia', 'madarchod', 'bhenchod', 'behenchod', 'bhosdi', 'gandu', 'randi', 'lawda', 'lauda', 'kutta', 'harami'];
const BLOCK_IS = ['ass', 'fag', 'kike', 'spic', 'chink', 'tranny', 'mc', 'bc', 'bsdk', 'kys', 'wtf', 'sex', 'cum', 'rape', 'dick', 'cock', 'pedo', 'lund']; // only when the whole name (folded) is one of these
const fold = s => s.toLowerCase().replace(/_/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b');
// -> null when the name is fine, else the reason shown to the player
function nameProblem(name) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(name)) return '3-16 letters, numbers or _';
  const low = name.toLowerCase(), f = fold(name);
  if (RESERVED.has(low) || RESERVED.has(f) || /^unc\d{5}$/.test(low)) return 'that name is reserved'; // Unc + 5 digits = automatic guest names
  if (BLOCK_IN.some(w => f.includes(w)) || BLOCK_IS.includes(f)) return 'pick a different name';
  return null;
}

// ---------- secrets ----------
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('base64url'); // the device token: 256 bits, only its hash is stored
const newOtp = () => String(crypto.randomInt(0, 1e6)).padStart(6, '0'); // the email sign-in code: 6 digits, 10 minutes, 5 tries
const cleanEmail = s => { const e = typeof s === 'string' ? s.trim().toLowerCase() : ''; return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null; };
const emailHash = e => hash('mail:' + e); // the account keeps this one-way hash, never the address
const sameHash = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// ---------- anti-cheat ----------
// Fastest plausible clear of a whole world, in ms. Levels per world [15,16,17,18,20] (counting the continuation parts generously)
// times 2 s each: a deliberately low floor, well under what the solver bots need, so no human run is ever refused.
// shortcut: flat per-level floor; upgrade by deriving each world's floor from the bots' fastest frame counts (test/run.js).
const LEVELS = [15, 16, 17, 18, 20], FLOOR_MS = LEVELS.map(n => n * 2000), DAILY_FLOOR_MS = 4000, MAX_MS = 6 * 3600e3, MAX_DEATHS = 100000;
const DEATHS_PER_MIN = 120; // one death every half second, nonstop: anything above is not a human
const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const dayStr = d => d.toISOString().slice(0, 10);
// each returns null when plausible, else the reason
function worldProblem(s) {
  if (!s || !isInt(s.world, 1, 5)) return 'world';
  if (!isInt(s.deaths, 0, MAX_DEATHS)) return 'deaths';
  if (!isInt(s.ms, FLOOR_MS[s.world - 1], MAX_MS)) return 'time';
  return null;
}
function dailyProblem(s, now = new Date()) {
  if (!s || typeof s.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return 'date';
  const d = Date.parse(s.date + 'T00:00:00Z'), today = Date.parse(dayStr(now) + 'T00:00:00Z');
  if (!(Math.abs(d - today) <= 864e5)) return 'date'; // the Daily is the player's local day: UTC-1 .. UTC+1 covers every time zone
  if (!isInt(s.deaths, 0, MAX_DEATHS)) return 'deaths';
  if (!isInt(s.ms, DAILY_FLOOR_MS, MAX_MS)) return 'time';
  return null;
}
function versionOk(v, allow = process.env.ONLINE_VERSIONS) {
  if (typeof v !== 'string' || !/^[0-9A-Za-z.\-]{1,16}$/.test(v)) return false;
  return !allow || allow.split(',').map(x => x.trim()).includes(v);
}
// deaths already counted in this minute -> how many of `delta` to accept
const deathsAccepted = (delta, totalInWindow) => Math.max(0, Math.min(delta, DEATHS_PER_MIN - (totalInWindow - delta)));

// ---------- Google sign-in ----------
// A Google ID token (from Google's sign-in button) -> the account's stable id. Checked by Google's tokeninfo endpoint: signature,
// expiry, and that it was made for our client id. Env: GOOGLE_CLIENT_ID (Google Cloud > APIs & Services > Credentials).
// The client id is public (every sign-in page carries it); the env var only overrides it. The client secret is never needed.
const GOOGLE_ID = (process.env.GOOGLE_CLIENT_ID || '282385777596-4b9o08s4gefdu2037vhdvnubu8s5vfnv.apps.googleusercontent.com').replace(/\s+/g, ''); // pasted values can carry line breaks
async function googleUser(credential, aud = GOOGLE_ID) {
  if (!aud) throw fail(503, 'google sign-in is not set up yet');
  if (typeof credential !== 'string' || credential.length < 20 || credential.length > 4096) throw fail(400, 'google');
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential)), j = await r.json().catch(() => ({}));
  if (!r.ok || j.aud !== aud || !['accounts.google.com', 'https://accounts.google.com'].includes(j.iss) || !(Number(j.exp) * 1000 > Date.now()) || !j.sub) throw fail(401, 'google sign-in failed. try again.');
  return { sub: String(j.sub) };
}

// ---------- email sign-in ----------
// The code goes out through Resend (resend.com). Env: RESEND_API_KEY; MAIL_FROM optional (a sender on a domain verified in Resend).
const mailOn = () => !!(process.env.RESEND_API_KEY || '').trim();
// the email: tables + inline styles (what Gmail, Outlook and Apple Mail all render), the game's night palette, the code big enough to read at a glance
const mailHtml = code => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>Your Trust Issues code</title></head>
<body style="margin:0;padding:0;background:#0e0a1c">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${code} is your code. It works for 10 minutes. Unlike him, it is real.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0e0a1c"><tr><td align="center" style="padding:32px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#1c1530;border:3px solid #15161c;border-radius:18px">
<tr><td align="center" style="padding:30px 28px 6px"><img src="https://playtrustissues.com/img/mark.png" width="84" height="84" alt="" style="display:block;border:0;border-radius:50%"></td></tr>
<tr><td align="center" style="padding:10px 28px 0;font:700 13px/1.2 Arial,Helvetica,sans-serif;letter-spacing:3px;color:#f2c400;text-transform:uppercase">Trust Issues</td></tr>
<tr><td align="center" style="padding:8px 28px 0;font:800 28px/1.15 Impact,'Arial Narrow Bold',Arial,sans-serif;letter-spacing:1px;color:#f4f1ea;text-transform:uppercase">Your sign-in code</td></tr>
<tr><td align="center" style="padding:22px 28px 6px"><div style="display:inline-block;padding:16px 22px;background:#120d22;border:2px dashed #f2c400;border-radius:12px;font:800 40px/1 'Courier New',Courier,monospace;letter-spacing:12px;color:#f2c400">${code}</div></td></tr>
<tr><td align="center" style="padding:14px 32px 0;font:16px/1.5 Arial,Helvetica,sans-serif;color:#bdb5cf">Type it in the game. It works for <b style="color:#f4f1ea">10 minutes</b>, once.</td></tr>
<tr><td align="center" style="padding:20px 32px 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding:12px 16px;background:#2e2547;border-radius:12px;font:italic 15px/1.45 Arial,Helvetica,sans-serif;color:#f4f1ea">&ldquo;This is the one thing in the game you can actually trust. Enjoy it. It won't last.&rdquo;<br><span style="font:700 12px Arial,Helvetica,sans-serif;font-style:normal;color:#f2c400;letter-spacing:1px">&mdash; THE NARRATOR</span></td></tr></table></td></tr>
<tr><td align="center" style="padding:22px 32px 30px;font:13px/1.5 Arial,Helvetica,sans-serif;color:#8d85a3">Didn't ask for this? Ignore it. Nobody gets in without the code.</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px"><tr><td align="center" style="padding:16px 14px;font:12px/1.5 Arial,Helvetica,sans-serif;color:#6f6889"><a href="https://playtrustissues.com" style="color:#bdb5cf;text-decoration:underline">playtrustissues.com</a> &middot; a free troll platformer &middot; <a href="https://playtrustissues.com/privacy/" style="color:#6f6889">privacy</a></td></tr></table>
</td></tr></table></body></html>`;
async function sendMail(to, code) {
  if (!mailOn()) throw fail(503, 'email sign-in is not set up yet');
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY.trim(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM || 'Trust Issues <login@playtrustissues.com>', to: [to], subject: code + ' is your Trust Issues code', html: mailHtml(code),
      text: 'Your Trust Issues sign-in code: ' + code + '\n\nType it in the game. It works for 10 minutes, once.\n"This is the one thing in the game you can actually trust. Enjoy it. It won\'t last." (the narrator)\n\nDidn\'t ask for this? Ignore it. Nobody gets in without the code.\n\nhttps://playtrustissues.com' }) });
  if (!r.ok) { console.error('mail ' + r.status); throw fail(502, 'could not send the email. try again.'); }
}

// ---------- requests ----------
const ORIGINS = ['https://playtrustissues.com', 'https://www.playtrustissues.com', 'https://localhost', 'capacitor://localhost', 'http://localhost'];
function send(res, code, body, cache) {
  res.statusCode = code; res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', cache || 'no-store'); res.end(JSON.stringify(body));
}
const fail = (status, error) => Object.assign(new Error(error), { status });
const ip = req => String((req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip'])) || '').split(',')[0].trim() || 'unknown';
// wraps a handler: CORS for the app's WebView origins, preflight, and errors as JSON
const route = fn => async (req, res) => {
  const o = req.headers && req.headers.origin;
  if (o && ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Max-Age', '86400'); }
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  try { await fn(req, res); } catch (e) { send(res, e.status || 500, { ok: false, error: e.status ? e.message : 'server error' }); if (!e.status) console.error(e.message); }
};

module.exports = { GOOGLE_ID, mailHtml, nameProblem, fold, hash, newToken, newOtp, cleanEmail, emailHash, mailOn, sendMail, sameHash, worldProblem, dailyProblem, versionOk, deathsAccepted, dayStr,
  FLOOR_MS, DAILY_FLOOR_MS, DEATHS_PER_MIN, ORIGINS, send, fail, ip, route, googleUser };
