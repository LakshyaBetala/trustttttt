// Online layer: sign in (Google or an email code), then a username; leaderboards, Hall of Shame, cloud save, account deletion. window.ONLINE.
// The game never waits on it: every call returns at once, network work happens later from a queue kept in localStorage,
// and nothing in here throws into the game loop. Server side: web/api (player.js, score.js, board.js); see web/ONLINE.md.
(function (root) {
  'use strict';
  const VERSION = '2.70'; // the game version sent with scores; test/online.test.js fails when it drifts from android versionName
  const KEY = 'trustissues_online'; // not 'ti_': the SAVE_VER wipe in index.html clears ti_* keys and must not sign anyone out
  const MAX_QUEUE = 40, DEATH_BATCH = 120, DEATH_WAIT = 30e3, RETRY = 60e3;
  const loc = root.location || {}, cap = root.Capacitor;
  const app = !!cap || !/^https?:$/.test(loc.protocol || '') || /^(localhost|127\.0\.0\.1)$/.test(loc.hostname || '');
  const BASE = app ? 'https://playtrustissues.vercel.app/api' : '/api'; // the Android app's WebView is https://localhost: talk to the real site
  const PLATFORM = cap && cap.getPlatform ? (cap.getPlatform() === 'ios' ? 'ios' : 'android') : 'web';
  const SITE = 'https://playtrustissues.com'; // the app signs in with Google on the site (Google refuses sign-in inside an app's WebView)

  // ---------- state + offline queue ----------
  const fresh = () => ({ token: null, name: null, total: 0, worlds: [], dailies: [], deaths: 0, google: false, mail: false, asked: false, guest: false });
  const authed = () => !!(st.google || st.mail); // signed in with Google or an email code
  let st = fresh();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') st = Object.assign(fresh(), s); } catch (e) { /* storage blocked or junk: start fresh */ }
  if (!Array.isArray(st.worlds)) st.worlds = []; if (!Array.isArray(st.dailies)) st.dailies = []; if (!(st.deaths >= 0)) st.deaths = 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage full or blocked: the queue lives in memory */ } };
  const safe = fn => function () { try { return fn.apply(this, arguments); } catch (e) { return undefined; } };

  async function call(path, body) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), 10e3);
    try {
      const r = await fetch(BASE + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl && ctl.signal } : { signal: ctl && ctl.signal });
      const j = await r.json().catch(() => ({}));
      return Object.assign({ ok: false }, j, { status: r.status });
    } catch (e) { return { ok: false, status: 0, error: "you're offline" }; } finally { if (t) clearTimeout(t); }
  }
  let helloP = null;
  const ensure = () => (st.token ? Promise.resolve(true) : helloP || (helloP = call('/player', { action: 'hello', platform: PLATFORM }).then(r => {
    helloP = null; if (r.ok && r.token) { st.token = r.token; st.name = null; save(); return true; } return false;
  })));

  let busy = false, timer = null, due = 0;
  function soon(ms) { // one pending flush; a sooner request moves it earlier
    const at = Date.now() + ms; if (timer && due <= at) return;
    if (timer) clearTimeout(timer); due = at; timer = setTimeout(() => { timer = null; flush(); }, ms);
  }
  const pending = () => st.worlds.length || st.dailies.length || st.deaths > 0;
  async function flush() {
    if (busy || !pending()) return;
    busy = true; let wait = RETRY;
    try {
      if (!(await ensure())) return;
      const worlds = st.worlds.slice(0, 10), dailies = st.dailies.slice(0, 10), deaths = Math.min(st.deaths, DEATH_BATCH);
      const r = await call('/score', { token: st.token, v: VERSION, worlds, dailies, deaths });
      if (r.status === 0 || r.status === 429 || r.status >= 500) return; // offline or busy: keep everything, retry later
      if (r.status === 401) { st.token = null; st.name = null; save(); wait = 2e3; return; } // signed in on another device: the queue goes to a fresh player
      st.worlds.splice(0, worlds.length); st.dailies.splice(0, dailies.length); // sent (or refused as implausible): either way done
      const took = r.ok ? r.deaths : deaths; st.deaths = Math.max(0, st.deaths - took);
      if (r.ok) st.total = r.total;
      save(); wait = r.ok && took < deaths ? RETRY : 1e3; // the server caps deaths per minute: the rest goes next minute
    } finally { busy = false; if (pending()) soon(wait); }
  }
  const push = (list, item) => { list.push(item); if (list.length > MAX_QUEUE) list.shift(); save(); soon(1500); };
  const int = n => Math.round(Number(n));
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }; // the Daily's own local day

  // ---------- the cloud save: every ti_ key of this device's save, for a signed-in player ----------
  const SKIP = k => k === 'ti_saveVer';
  function dump() { const keys = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('ti_') === 0 && !SKIP(k)) keys[k] = localStorage.getItem(k); } } catch (e) { /* storage blocked */ } return JSON.stringify({ v: 1, at: Date.now(), keys }); }
  const parse = d => { try { const o = JSON.parse(d); return o && o.keys && typeof o.keys === 'object' ? o : null; } catch (e) { return null; } };
  const num = (keys, k) => { try { return Number(JSON.parse(keys[k])) || 0; } catch (e) { return 0; } };
  const sumOf = keys => ({ world: Math.max(1, num(keys, 'ti_unlocked')), aura: num(keys, 'ti_aura') });
  const localKeys = () => (parse(dump()) || { keys: {} }).keys;
  const progressed = keys => num(keys, 'ti_unlocked') > 1 || num(keys, 'ti_aura') > 60 || Object.keys(keys).some(k => k === 'ti_ach' && keys[k].length > 4);
  function applySave(o) { // the cloud save replaces this device's, then the game restarts on it
    try { Object.keys(localStorage).filter(k => k.indexOf('ti_') === 0 && !SKIP(k)).forEach(k => localStorage.removeItem(k)); for (const k in o.keys) if (k.indexOf('ti_') === 0 && !SKIP(k)) localStorage.setItem(k, String(o.keys[k])); } catch (e) { return; }
    try { root.location.reload(); } catch (e) { /* tests */ }
  }
  const AUTO = /^Unc\d{5}$/; // the automatic guest name (server: player.js guest)
  const clouded = () => authed() || !!(st.name && !AUTO.test(st.name)); // a guest's save stays on the phone, as the first-run card says
  let saveT = null;
  async function upload() { saveT = null; if (!st.token || !clouded()) return; const r = await call('/player', { action: 'save', token: st.token, data: dump() }); if (r.status === 401) { st.token = null; st.name = null; st.google = st.mail = false; save(); } }
  const saveSoon = () => { if (!st.token || !clouded() || saveT) return; saveT = setTimeout(upload, 20e3); };
  // after a sign-in: which save wins. Nothing here yet: take the cloud one. Progress on both: the player picks.
  function settle(cloud) {
    const c = cloud && parse(cloud), here = localKeys();
    if (!c) { upload(); return render(); }
    if (!progressed(here)) return applySave(c);
    const a = sumOf(c.keys), b = sumOf(here), who = st.name || 'this account';
    render(bodyOf(el('h3', { textContent: 'This account already has progress' }), // the Clash of Clans question: load the saved one, or keep what this phone has
      el('p', {}, el('strong', { textContent: who }), ` is on World ${a.world} with ${a.aura} aura. This phone is on World ${b.world} with ${b.aura} aura.`),
      el('div', { className: 'tio-choices' },
        el('button', { className: 'go', textContent: `LOAD ${who.toUpperCase()} · WORLD ${a.world}`, on: { click: () => applySave(c) } }),
        el('button', { textContent: `KEEP THIS PHONE'S PROGRESS · WORLD ${b.world}`, on: { click: () => { upload(); view.tab = 'account'; view.mode = 'account'; render(); } } })),
      el('p', { className: 'dim small', textContent: "The one you don't pick is replaced. This cannot be undone." })));
  }

  // ---------- sign-in: Google, or a code by email ----------
  let cfgP = null, gsiP = null;
  const cfg = () => cfgP || (cfgP = call('/config').then(r => { if (!r || r.status !== 200) cfgP = null; return r || {}; }, () => { cfgP = null; return {}; })); // a failed fetch is not kept: the next open asks again
  const googleId = () => cfg().then(r => r.google || ''), mailOn = () => cfg().then(r => !!r.email);
  const gsi = () => gsiP || (gsiP = new Promise((ok, no) => { if (root.google && root.google.accounts) return ok(); const t = document.createElement('script'); t.src = 'https://accounts.google.com/gsi/client'; t.async = true; t.onload = ok; t.onerror = () => { gsiP = null; no(new Error('google')); }; document.head.appendChild(t); }));
  async function signedIn(r) { // the server's answer to { action: 'google' } or { action: 'verify' }
    st.token = r.token; st.name = r.name; st.total = r.deaths || 0; st.google = !!r.google; st.mail = !!r.mail; st.asked = true; save(); flush();
    try { if (root.MONEY && root.MONEY.restoreAccount) root.MONEY.restoreAccount(); } catch (e) { /* store not on this build */ }
    view.mode = 'account'; view.tab = 'account'; settle(r.save);
  }
  function googleButton(err) { // web: Google's own button; the app: a button that finishes sign-in on the site, then comes back
    const box = el('div', { className: 'tio-g' });
    googleId().then(async id => {
      if (!id) { box.textContent = ''; err.textContent = "can't reach the server. check your internet, then open this again."; return; } // offline: say so, never show an empty screen
      if (cap) {
        box.append(el('button', { className: 'go', textContent: 'CONTINUE WITH GOOGLE', on: { click: async () => { if (!(await ensure())) { err.textContent = "you're offline. try again with internet."; return; } st.linking = true; save(); root.open(SITE + '/link/#' + encodeURIComponent(st.token), '_blank'); err.textContent = 'finish in the browser, then come back here.'; } } }));
        return;
      }
      await gsi(); const G = root.google.accounts.id;
      G.initialize({ client_id: id, ux_mode: 'popup', callback: async resp => {
        err.textContent = 'signing in…';
        const r = await call('/player', { action: 'google', credential: resp.credential, token: st.token || undefined, platform: PLATFORM });
        if (!r.ok) { err.textContent = why(r); return; } signedIn(r);
      } });
      G.renderButton(box, { theme: 'filled_black', size: 'large', text: 'continue_with', shape: 'pill', width: Math.min(400, Math.max(200, box.clientWidth || 300)) });
    }).catch(() => { err.textContent = 'google sign-in did not load. check your connection.'; });
    return box;
  }
  async function backFromBrowser() { // the app: signed in with Google on the site; this token now belongs to that account
    if (!st.token || !st.linking) return;
    const r = await call('/player', { action: 'hello', token: st.token, platform: PLATFORM }); if (!r.ok || !r.google) return;
    st.linking = false; st.google = true; st.mail = !!r.mail; st.name = r.name; st.total = r.deaths; st.asked = true; save();
    const l = await call('/player', { action: 'load', token: st.token });
    if (!ov) open('account'); else { view.mode = 'account'; view.tab = 'account'; }
    settle(l.ok ? l.save : null);
  }

  function emailFlow(box, back) { // a 6-digit code by email: works in the app too, no browser trip
    const step1 = () => { box.replaceChildren(el('p', { className: 'dim', textContent: "We'll email you a 6-digit code. No password." }),
      ...form([['your email', 254, { type: 'email', inputMode: 'email', autocomplete: 'email' }]], 'SEND CODE', 'go', async ([email]) => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'that email does not look right';
        const r = await call('/player', { action: 'email', email }); if (!r.ok) return why(r); step2(email);
      }), el('button', { textContent: 'BACK', on: { click: back } })); const i = box.querySelector('input'); if (i) i.focus(); };
    const step2 = email => { box.replaceChildren(el('p', {}, 'Code sent to ', el('strong', { textContent: email }), '. Not there? Check spam.'),
      ...form([['6-digit code', 6, { inputMode: 'numeric', autocomplete: 'one-time-code' }]], 'VERIFY', 'go', async ([code]) => {
        const r = await call('/player', { action: 'verify', email, code, token: st.token || undefined, platform: PLATFORM }); if (!r.ok) return why(r); signedIn(r);
      }), el('button', { textContent: 'USE ANOTHER EMAIL', on: { click: step1 } })); const i = box.querySelector('input'); if (i) i.focus(); };
    step1();
  }
  async function nameGuest() { // a guest's automatic name (Unc + 5 digits); offline it is tried again at the next launch
    if (!st.guest || st.name || authed() || !(await ensure())) return;
    const token = st.token, r = await call('/player', { action: 'guest', token, platform: PLATFORM });
    if (r.ok && st.token === token && !st.name && !authed()) { st.name = r.name; st.total = r.deaths || st.total; save(); } // signed in meanwhile: that account's name stands
  }
  function signInChoices(guest) { // exactly three ways in, stacked full width: Google, a code by email, or (first run) play as a guest
    const box = el('div', { className: 'tio-choices' }), err = el('p', { className: 'err', role: 'alert' });
    const mail = el('button', { textContent: '✉  EMAIL ME A CODE', style: 'display:none', on: { click: () => emailFlow(box, show) } });
    const asGuest = () => { st.asked = true; st.guest = true; save(); close(); nameGuest(); }; // straight into the game: the name arrives in the background
    const gb = el('button', { className: 'ghost', textContent: 'PLAY AS GUEST', on: { click: asGuest } });
    const choices = [guest ? gb : null, googleButton(err), mail, err]; // the user's order: guest, Google, email
    const show = () => box.replaceChildren(...choices.filter(Boolean));
    mailOn().then(on => { if (on) mail.style.display = ''; }); // shown once the server can send mail
    show();
    return box;
  }
  function namePicker(change) { // after sign-in: a username, checked as you type (change: swapping the automatic guest name)
    const note = el('p', { className: 'dim', textContent: '3-16 letters, numbers or _. Your name on the leaderboards and the Hall of Shame.' });
    const [inp, btn, err] = form([['username', 16]], 'CLAIM NAME', 'go', async ([name]) => {
      if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return '3-16 letters, numbers or _';
      const r = await call('/player', { action: 'claim', token: st.token, name }); if (!r.ok) return why(r);
      st.name = r.name; save(); flush(); saveSoon(); view.gate = false; render();
    });
    let t = null, n = 0; const seen = new Map(); // name (lower case) -> the server's answer: typing back to a name you tried answers at once
    const say = (cls, txt, ok) => { note.className = cls; note.textContent = txt; btn.disabled = !ok; };
    const show = (v, r) => say(r.free ? 'ok' : 'err', r.free ? '✓ ' + v + ' is yours if you want it' : '✗ ' + r.why, r.free);
    inp.addEventListener('input', () => {
      clearTimeout(t); const v = inp.value.trim(), key = v.toLowerCase(), my = ++n;
      if (!v) return say('dim', '3-16 letters, numbers or _.', false);
      if (/[^A-Za-z0-9_]/.test(v)) return say('err', 'only letters, numbers and _', false);
      if (v.length < 3) return say('dim', (3 - v.length) + ' more…', false);
      if (seen.has(key)) return show(v, seen.get(key));
      say('dim', 'checking ' + v + '…', true); // still claimable while it checks: the server has the final word
      t = setTimeout(async () => { const r = await call('/player', { action: 'check', name: v }); if (r.ok) seen.set(key, r); if (my !== n) return; if (!r.ok) return say('dim', '', true); show(v, r); }, 220);
    });    return [el('h3', { textContent: change ? 'Change your name (once)' : 'Pick your username' }), note, inp, btn, err];
  }

  // ---------- overlay ----------
  const CSS = `
  .tio{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(7,2,26,.78);font:600 16px/1.35 "Barlow SC",sans-serif;color:#f4f1ea;-webkit-user-select:text;user-select:text;touch-action:auto}
  .tio-box{width:min(560px,100vw - 24px);max-height:min(680px,100vh - 24px);display:flex;flex-direction:column;background:#1c1530;border:3px solid #15161c;border-radius:14px;box-shadow:0 10px 0 #15161c,0 20px 60px rgba(0,0,0,.6);overflow:hidden}
  .tio-head,.tio-row{flex:0 0 auto}.tio-head{display:flex;align-items:center;gap:10px;padding:14px 16px 8px}
  .tio-head h2{margin:0;font:400 34px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.03em;flex:1}
  .tio button{font:400 20px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.04em;border:2px solid #15161c;border-radius:9px;padding:9px 14px;min-height:42px;cursor:pointer;background:#2e2547;color:#f4f1ea}
  .tio button.on,.tio button.go{background:#f2c400;color:#15121f}.tio button.bad{background:#e0312f;color:#fff}.tio button:disabled{opacity:.5;cursor:default}
  .tio button:focus-visible,.tio input:focus-visible{outline:3px solid #f2c400;outline-offset:2px}
  .tio-row{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 8px}.tio-row button{padding:7px 11px;min-height:38px;font-size:18px}
  .tio-body{overflow:auto;padding:4px 16px 16px;touch-action:pan-y;-webkit-overflow-scrolling:touch}
  .tio table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.tio td{padding:6px 4px;border-bottom:1px solid #2e2547}
  .tio td.n{text-align:right;width:56px;color:rgba(244,241,234,.68)}.tio td.r{width:40px;color:#f2c400}.tio tr.me td{background:rgba(242,196,0,.14)}
  .tio th{font:400 15px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.06em;color:rgba(244,241,234,.5);text-align:left;padding:4px 4px 6px;position:sticky;top:0;background:#1c1530}.tio th.n{text-align:right}
  .tio td.nm{max-width:0;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tio tr.top td.nm{color:#ffe14d}.tio td.au{color:#f2c400;width:auto;white-space:nowrap}.tio td.n{white-space:nowrap}
  .tio p{margin:8px 0}.tio .dim{color:rgba(244,241,234,.68)}.tio .err{color:#ff6b5e;min-height:1.3em}.tio .ok{color:#7bc043}
  .tio input{width:100%;box-sizing:border-box;font:600 18px "Barlow SC",sans-serif;padding:10px 12px;border-radius:9px;border:2px solid #15161c;background:#120d22;color:#f4f1ea;margin:4px 0 8px}
  .tio .code{font:400 40px/1.1 "Bebas Neue",Impact,sans-serif;letter-spacing:.12em;text-align:center;background:#120d22;border:2px dashed #f2c400;border-radius:10px;padding:12px;margin:8px 0;user-select:all;-webkit-user-select:all}
  .tio h3{font:400 24px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.03em;margin:18px 0 4px}
  .tio-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}.tio-tabs::-webkit-scrollbar{display:none}.tio-tabs button{flex:0 0 auto}
  .tio-box.narrow{width:min(460px,100vw - 24px)}
  .tio-choices{display:flex;flex-direction:column;gap:8px;margin:10px 0 4px}.tio-choices>button,.tio-choices .tio-g>button{width:100%}.tio-choices .err{margin:0;min-height:0}
  .tio-g{display:flex;justify-content:center;min-height:42px}.tio button.ghost{background:transparent;border-color:#4a3f6b}.tio .small{font-size:13px}
  @media (max-height:520px),(max-width:720px){ /* phones: every size follows the screen (vmin = the short side), so small and big phones both fit without scrolling */
  .tio{padding:6px;font-size:clamp(13px,3.6vmin,16px)}.tio-box{width:min(700px,100vw - 12px);max-height:calc(100vh - 12px)}.tio-box.narrow{width:min(420px,100vw - 12px)}
  .tio-head{padding:6px 12px 2px}.tio-head h2{font-size:clamp(20px,6.2vmin,28px)}.tio h3{font-size:clamp(17px,5vmin,22px);margin:10px 0 2px}
  .tio button{min-height:clamp(34px,10vmin,44px);font-size:clamp(15px,4.6vmin,20px);padding:4px 12px}.tio-row{padding:0 12px 4px}.tio-row button{min-height:clamp(32px,9vmin,40px);font-size:clamp(14px,4.2vmin,18px);padding:4px 10px}
  .tio-choices{gap:clamp(5px,1.6vmin,8px);margin:6px 0 2px}.tio input{font-size:16px;padding:7px 10px;margin:2px 0 6px}.tio-body{padding:2px 12px 10px}.tio-body p{margin:3px 0}
  .tio td{padding:5px 4px;font-size:clamp(13px,3.8vmin,16px)}.tio td.n{width:auto;padding-left:10px}.tio th{font-size:clamp(12px,3.4vmin,15px)}.tio-tabs button{min-height:clamp(30px,8vmin,36px);font-size:clamp(13px,3.8vmin,17px);padding:4px 9px}}`; // input stays 16px: smaller makes phones zoom the page on focus
  let ov = null, view = null;
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs || {}) { if (k === 'on') for (const ev in attrs.on) e.addEventListener(ev, attrs.on[ev]); else if (k in e && k !== 'list') e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); } for (const c of kids) if (c != null) e.append(c); return e; };
  const fmt = ms => (ms == null ? '' : Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '.' + Math.floor(ms / 100) % 10);

  function open(tab) {
    if (!ov) {
      if (!document.getElementById('tio-css')) document.head.appendChild(el('style', { id: 'tio-css', textContent: CSS }));
      const must = () => view && view.tab === 'welcome'; // first run: pick guest, Google or email; no way around it
      const stop = e => { e.stopPropagation(); if (e.type === 'keydown' && e.key === 'Escape' && !must()) close(); }; // keys typed here never reach the game
      ov = el('div', { className: 'tio', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Online', on: { keydown: stop, keyup: stop, keypress: stop, click: e => { if (e.target === ov && !must()) close(); } } });
      document.body.appendChild(ov);
    }
    view = { mode: tab === 'account' || tab === 'welcome' ? 'account' : 'boards', tab: /^(total|aura|w[1-5]|daily|shame|account|welcome)$/.test(tab) ? tab : 'total', by: 'deaths' }; // the leaderboard and the account are two separate doors
    if (tab === 'welcome' && authed()) view.tab = 'account'; // signed in but nameless: straight to the username
    if (view.mode === 'boards' && !st.name) { view = { mode: 'account', tab: 'account', by: 'deaths', gate: true }; } // the leaderboard is for connected players: connect first
    if (tab === 'welcome') { st.asked = true; save(); }
    render();
  }
  function close() { if (ov) { ov.remove(); ov = null; } if (root.ONLINE.onClose) safe(root.ONLINE.onClose)(); }
  function render(body) {
    if (!ov) return;
    const t = view.tab, tab = (id, label) => el('button', { className: t === id ? 'on' : '', textContent: label, on: { click: () => { view.tab = id; render(); } } });
    const top = view.mode === 'account' ? null : el('div', { className: 'tio-row tio-tabs' }, tab('total', 'OVERALL'), tab('aura', 'AURA'), ...['w1', 'w2', 'w3', 'w4', 'w5'].map((w, i) => tab(w, 'W' + (i + 1))), tab('daily', 'DAILY'), tab('shame', 'HALL OF SHAME'));
    const sub = /^w[1-5]$/.test(t) ? el('div', { className: 'tio-row' }, ...[['deaths', 'FEWEST DEATHS'], ['time', 'FASTEST']].map(([k, l]) => el('button', { className: view.by === k ? 'on' : '', textContent: l, on: { click: () => { view.by = k; render(); } } }))) : null;
    const box = el('div', { className: 'tio-box' + (view.mode === 'account' ? ' narrow' : '') },
      el('div', { className: 'tio-head' }, el('h2', { textContent: t === 'total' ? 'LEADERBOARD' : t === 'aura' ? 'RICHEST AURA' : t === 'shame' ? 'HALL OF SHAME' : t === 'account' ? 'ACCOUNT' : t === 'welcome' ? 'HOW DO YOU WANT TO PLAY?' : t === 'daily' ? 'DAILY TRAP' : 'WORLD ' + t[1] }), t === 'welcome' ? null : el('button', { textContent: 'CLOSE', 'aria-label': 'Close', on: { click: close } })),
      top, sub, body || el('div', { className: 'tio-body' }, el('p', { className: 'dim', textContent: 'loading…' })));
    ov.replaceChildren(box);
    if (!body) Promise.resolve(view.tab).then(t === 'account' ? account : t === 'welcome' ? welcome : board).catch(() => {}); // a UI bug stays in the overlay
  }
  const bodyOf = (...kids) => el('div', { className: 'tio-body' }, ...kids);
  const same = tab => ov && view.tab === tab;

  async function board(tab) {
    const by = view.by, q = tab === 'total' ? 'b=total' : tab === 'aura' ? 'b=aura' : /^w/.test(tab) ? 'b=' + tab + '&by=' + by : tab === 'daily' ? 'b=daily&date=' + today() : 'b=shame';
    const r = await call('/board?' + q + (st.name ? '&me=' + encodeURIComponent(st.name) : ''));
    if (!same(tab) || view.by !== by) return; // the player switched tabs meanwhile
    if (!r.ok) return render(bodyOf(el('p', { className: 'err', textContent: r.status === 0 ? "you're offline. the boards will still be here." : 'the boards are down. try again soon.' })));
    const shame = tab === 'shame', total = tab === 'total', aura = tab === 'aura', medal = r => ['🥇', '🥈', '🥉'][r - 1] || '#' + r;
    const row = (x, me) => el('tr', { className: (me ? 'me ' : '') + (x.rank <= 3 ? 'top' : '') }, el('td', { className: 'r', textContent: medal(x.rank) }), el('td', { className: 'nm', textContent: x.name }),
      aura ? el('td', { className: 'n au', textContent: '✦ ' + Number(x.aura || 0).toLocaleString('en-IN') }) : null, total ? el('td', { className: 'n', textContent: x.worlds + '/5' }) : null,
      aura ? null : el('td', { className: 'n', textContent: x.deaths + (shame ? ' 💀' : '') }), shame || aura ? null : el('td', { className: 'n', textContent: fmt(x.ms) }));
    const heads = ['', 'PLAYER'].concat(aura ? ['AURA'] : total ? ['WORLDS', 'DEATHS', 'TIME'] : shame ? ['DEATHS'] : ['DEATHS', 'TIME']);
    const head = el('thead', {}, el('tr', {}, ...heads.map((h, i) => el('th', { className: i > 1 ? 'n' : '', textContent: h }))));
    const mine = r.me && st.name && r.me.name.toLowerCase() === st.name.toLowerCase();
    const rows = r.top.map(x => row(x, mine && x.name === r.me.name));
    if (mine && !r.top.some(x => x.name === r.me.name)) rows.push(el('tr', {}, el('td', { colSpan: heads.length, className: 'dim', textContent: '…' })), row(r.me, true));
    const note = total ? 'most worlds cleared, then the fewest deaths doing it.' : aura ? 'aura in the bank + every skin you own. flex responsibly.' : shame ? 'most deaths, all time. an honour, technically.' : tab === 'daily' ? "today's Daily: fewest deaths, then fastest." : by === 'time' ? 'fastest full clear of the world.' : 'fewest deaths for a full clear of the world.';
    render(bodyOf(el('p', { className: 'dim', textContent: note }), r.top.length ? el('table', {}, head, el('tbody', {}, ...rows)) : el('p', { textContent: 'nobody yet. be the first. or the worst.' }),
      st.name ? null : el('p', { className: 'dim' }, 'only signed-in players show up. ', el('button', { textContent: 'SIGN IN', on: { click: () => { view.mode = 'account'; view.tab = 'account'; render(); } } }))));
  }

  function form(fields, label, cls, run) { // inputs + one button; run(values) -> error text or nothing
    const err = el('p', { className: 'err', role: 'alert' }), inputs = fields.map(([ph, max, more]) => el('input', Object.assign({ placeholder: ph, maxLength: max, autocomplete: 'off', autocapitalize: 'off', spellcheck: false }, more)));
    const btn = el('button', { className: cls, textContent: label, on: { click: async () => { btn.disabled = true; err.textContent = ''; const e = await run(inputs.map(i => i.value.trim())); if (e && btn.isConnected) { err.textContent = e; btn.disabled = false; } } } });
    inputs.forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); }));
    return [...inputs, btn, err];
  }
  const why = r => (r.status === 0 ? "you're offline. try again with internet." : r.error || 'something broke. try again.');
  function welcome() { // first run, before anything else (the story waits under it): one tap to keep progress safe, or play as a guest
    if (!same('welcome')) return;
    render(bodyOf(el('p', { textContent: 'Keep your worlds, aura and skins on every phone, and get your name on the leaderboards.' }),
      signInChoices(true),
      el('p', { className: 'dim small', textContent: 'Guest progress stays on this phone. Sign in any time from ACCOUNT.' })));
  }
  function account() {
    if (!same('account')) return;
    if (view.confirm) return confirmDelete();
    const kids = [], gerr = el('p', { className: 'err', role: 'alert' });
    if (view.gate) kids.push(el('p', { textContent: 'Sign in to see the leaderboards and get on them.' }));
    if (authed()) {
      kids.push(el('p', {}, '✓ Signed in with ' + (st.google ? 'Google' : 'email') + '. Your progress is saved to your account.'));
      if (st.name) kids.push(el('p', {}, 'Playing as ', el('strong', { textContent: st.name }), '. Your clears and deaths go on the boards.'), el('div', { className: 'tio-row', style: 'padding:0' }, el('button', { className: 'go', textContent: 'OPEN LEADERBOARD', on: { click: () => open('total') } })));
      if (!st.name || AUTO.test(st.name)) kids.push(...namePicker(!!st.name)); // no name yet, or still the automatic guest one: pick a real one
    } else {
      if (st.name) kids.push(el('p', {}, 'Playing as ', el('strong', { textContent: st.name }), ' (guest). Link Google or email to keep this name and your progress on any phone.'));
      kids.push(el('h3', { textContent: st.name ? 'Link your account' : 'Sign in' }), el('p', { className: 'dim', textContent: 'If that Google or email already has progress, you choose which one to keep.' }), signInChoices(false));
    }
    if (st.token) kids.push(el('h3', { textContent: 'Delete account' }), el('p', { className: 'dim', textContent: 'Removes your name, every score and your death count from our server, for good.' }),
      el('button', { className: 'bad', textContent: 'DELETE MY ACCOUNT', on: { click: () => { view.confirm = true; render(); } } }));
    kids.push(el('p', { className: 'dim', style: 'margin-top:18px' }, 'No phone with you? Delete at playtrustissues.com/account/delete (sign in there with Google or email).'));
    render(bodyOf(...kids));
  }
  function confirmDelete() {
    render(bodyOf(el('h3', { textContent: 'Delete for good?' }), el('p', { textContent: (st.name ? 'This deletes ' + st.name + ', ' : 'This deletes ') + 'every score and your Hall of Shame count. It cannot be undone. Your progress on this device stays. Type DELETE to confirm.' }),
      ...form([['DELETE', 6]], 'DELETE FOREVER', 'bad', async ([w]) => {
        if (w.toUpperCase() !== 'DELETE') return 'type DELETE to confirm';
        const r = await call('/player', { action: 'delete', token: st.token }); if (!r.ok && r.status !== 401) return why(r);
        st = fresh(); save(); view.confirm = false; render(bodyOf(el('p', { textContent: 'Deleted. Nothing of yours is left on our server.' })));
      }),
      el('button', { textContent: 'KEEP IT', on: { click: () => { view.confirm = false; render(); } } })));
  }

  root.ONLINE = {
    version: VERSION, base: BASE, onClose: null,
    get name() { return st.name; },
    get deaths() { return st.total + st.deaths; }, // lifetime deaths as far as this device knows
    isOpen: () => !!ov,
    ready: safe(() => { // call once at boot: refreshes the name (and notices a sign-out elsewhere), then sends anything queued offline
      if (!st.token) return Promise.resolve({ name: null }).then(r => (flush(), nameGuest(), r));
      return call('/player', { action: 'hello', token: st.token, platform: PLATFORM }).then(r => {
        if (r.ok) { if (r.token) st.token = r.token; st.name = r.name; st.total = r.deaths; st.google = !!r.google; st.mail = !!r.mail; save(); }
        flush(); nameGuest(); return { name: st.name };
      });
    }),
    open: safe(open), close: safe(close),
    worldClear: safe(({ world, deaths, ms } = {}) => { push(st.worlds, { world: int(world), deaths: int(deaths), ms: int(ms) }); }),
    dailyClear: safe(({ date, deaths, ms } = {}) => { push(st.dailies, { date: typeof date === 'string' ? date : today(), deaths: int(deaths), ms: int(ms) }); }),
    death: safe(() => { st.deaths++; save(); soon(DEATH_WAIT); }),
    flush: safe(flush),
    token: () => st.token, // for webmoney.js: links a web purchase to this account
    get google() { return authed(); }, // signed in (Google or email)
    shouldWelcome: () => (!st.asked && !authed() && !st.name) || (authed() && !st.name), // the first-run sign-in card once; a signed-in player without a name until they pick one
    saveSoon: safe(saveSoon), // the game calls this when its save changes: uploaded 20 s later for a signed-in player
  };
  safe(() => root.addEventListener('online', () => flush()))();
  safe(() => root.addEventListener('visibilitychange', () => { const d = root.document; if (!d) return; if (d.visibilityState === 'hidden' && saveT) { clearTimeout(saveT); upload(); } else if (d.visibilityState === 'visible') backFromBrowser(); }))();
})(typeof window !== 'undefined' ? window : globalThis);
