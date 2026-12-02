// Online layer: optional name, leaderboards, Hall of Shame, log back in with a recovery code, account deletion. window.ONLINE.
// The game never waits on it: every call returns at once, network work happens later from a queue kept in localStorage,
// and nothing in here throws into the game loop. Server side: web/api (player.js, score.js, board.js); see web/ONLINE.md.
(function (root) {
  'use strict';
  const VERSION = '2.53'; // the game version sent with scores; test/online.test.js fails when it drifts from android versionName
  const KEY = 'trustissues_online'; // not 'ti_': the SAVE_VER wipe in index.html clears ti_* keys and must not sign anyone out
  const MAX_QUEUE = 40, DEATH_BATCH = 120, DEATH_WAIT = 30e3, RETRY = 60e3;
  const loc = root.location || {}, cap = root.Capacitor;
  const app = !!cap || !/^https?:$/.test(loc.protocol || '') || /^(localhost|127\.0\.0\.1)$/.test(loc.hostname || '');
  const BASE = app ? 'https://playtrustissues.vercel.app/api' : '/api'; // the Android app's WebView is https://localhost: talk to the real site
  const PLATFORM = cap && cap.getPlatform ? (cap.getPlatform() === 'ios' ? 'ios' : 'android') : 'web';

  // ---------- state + offline queue ----------
  const fresh = () => ({ token: null, name: null, total: 0, worlds: [], dailies: [], deaths: 0 });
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

  // ---------- overlay ----------
  const CSS = `
  .tio{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(7,2,26,.78);font:600 16px/1.35 "Barlow SC",sans-serif;color:#f4f1ea;-webkit-user-select:text;user-select:text;touch-action:auto}
  .tio-box{width:min(560px,100vw - 24px);max-height:min(680px,100vh - 24px);display:flex;flex-direction:column;background:#1c1530;border:3px solid #15161c;border-radius:14px;box-shadow:0 10px 0 #15161c,0 20px 60px rgba(0,0,0,.6);overflow:hidden}
  .tio-head{display:flex;align-items:center;gap:10px;padding:14px 16px 8px}
  .tio-head h2{margin:0;font:400 34px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.03em;flex:1}
  .tio button{font:400 20px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.04em;border:2px solid #15161c;border-radius:9px;padding:9px 14px;min-height:42px;cursor:pointer;background:#2e2547;color:#f4f1ea}
  .tio button.on,.tio button.go{background:#f2c400;color:#15121f}.tio button.bad{background:#e0312f;color:#fff}.tio button:disabled{opacity:.5;cursor:default}
  .tio button:focus-visible,.tio input:focus-visible{outline:3px solid #f2c400;outline-offset:2px}
  .tio-row{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 8px}.tio-row button{padding:7px 11px;min-height:38px;font-size:18px}
  .tio-body{overflow:auto;padding:4px 16px 16px;touch-action:pan-y;-webkit-overflow-scrolling:touch}
  .tio table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.tio td{padding:6px 4px;border-bottom:1px solid #2e2547}
  .tio td.n{text-align:right;width:56px;color:rgba(244,241,234,.68)}.tio td.r{width:40px;color:#f2c400}.tio tr.me td{background:rgba(242,196,0,.14)}
  .tio p{margin:8px 0}.tio .dim{color:rgba(244,241,234,.68)}.tio .err{color:#ff6b5e;min-height:1.3em}
  .tio input{width:100%;box-sizing:border-box;font:600 18px "Barlow SC",sans-serif;padding:10px 12px;border-radius:9px;border:2px solid #15161c;background:#120d22;color:#f4f1ea;margin:4px 0 8px}
  .tio .code{font:400 40px/1.1 "Bebas Neue",Impact,sans-serif;letter-spacing:.12em;text-align:center;background:#120d22;border:2px dashed #f2c400;border-radius:10px;padding:12px;margin:8px 0;user-select:all;-webkit-user-select:all}
  .tio h3{font:400 24px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.03em;margin:18px 0 4px}
  .tio-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}.tio-tabs::-webkit-scrollbar{display:none}.tio-tabs button{flex:0 0 auto}
  @media (max-height:520px),(max-width:720px){.tio{align-items:stretch;padding:8px}.tio-box{width:min(760px,100vw - 16px);max-height:calc(100vh - 16px);margin:auto}.tio-head{padding:8px 12px 4px}.tio-head h2{font-size:28px}.tio button{min-height:46px;font-size:21px}.tio-row{padding:0 12px 6px}.tio-row button{min-height:44px;font-size:20px;padding:8px 14px}.tio-body{padding:2px 12px 12px}.tio td{padding:9px 4px;font-size:18px}}`; // phones held sideways: wide, short, thumb-sized
  let ov = null, view = null;
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs || {}) { if (k === 'on') for (const ev in attrs.on) e.addEventListener(ev, attrs.on[ev]); else if (k in e && k !== 'list') e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); } for (const c of kids) if (c != null) e.append(c); return e; };
  const fmt = ms => (ms == null ? '' : Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '.' + Math.floor(ms / 100) % 10);

  function open(tab) {
    if (!ov) {
      if (!document.getElementById('tio-css')) document.head.appendChild(el('style', { id: 'tio-css', textContent: CSS }));
      const stop = e => { e.stopPropagation(); if (e.type === 'keydown' && e.key === 'Escape') close(); }; // keys typed here never reach the game
      ov = el('div', { className: 'tio', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Online', on: { keydown: stop, keyup: stop, keypress: stop, click: e => { if (e.target === ov) close(); } } });
      document.body.appendChild(ov);
    }
    view = { mode: tab === 'account' ? 'account' : 'boards', tab: /^(total|w[1-5]|daily|shame|account)$/.test(tab) ? tab : 'total', by: 'deaths' }; // the leaderboard and the account are two separate doors
    render();
  }
  function close() { if (ov) { ov.remove(); ov = null; } if (root.ONLINE.onClose) safe(root.ONLINE.onClose)(); }
  function render(body) {
    if (!ov) return;
    const t = view.tab, tab = (id, label) => el('button', { className: t === id ? 'on' : '', textContent: label, on: { click: () => { view.tab = id; render(); } } });
    const top = view.mode === 'account' ? null : el('div', { className: 'tio-row tio-tabs' }, tab('total', 'OVERALL'), ...['w1', 'w2', 'w3', 'w4', 'w5'].map((w, i) => tab(w, 'W' + (i + 1))), tab('daily', 'DAILY'), tab('shame', 'HALL OF SHAME'));
    const sub = /^w/.test(t) ? el('div', { className: 'tio-row' }, ...[['deaths', 'FEWEST DEATHS'], ['time', 'FASTEST']].map(([k, l]) => el('button', { className: view.by === k ? 'on' : '', textContent: l, on: { click: () => { view.by = k; render(); } } }))) : null;
    const box = el('div', { className: 'tio-box' },
      el('div', { className: 'tio-head' }, el('h2', { textContent: t === 'total' ? 'LEADERBOARD' : t === 'shame' ? 'HALL OF SHAME' : t === 'account' ? 'ACCOUNT' : t === 'daily' ? 'DAILY TRAP' : 'WORLD ' + t[1] }), el('button', { textContent: 'CLOSE', 'aria-label': 'Close', on: { click: close } })),
      top, sub, body || el('div', { className: 'tio-body' }, el('p', { className: 'dim', textContent: 'loading…' })));
    ov.replaceChildren(box);
    if (!body) Promise.resolve(view.tab).then(t === 'account' ? account : board).catch(() => {}); // a UI bug stays in the overlay
  }
  const bodyOf = (...kids) => el('div', { className: 'tio-body' }, ...kids);
  const same = tab => ov && view.tab === tab;

  async function board(tab) {
    const by = view.by, q = tab === 'total' ? 'b=total' : /^w/.test(tab) ? 'b=' + tab + '&by=' + by : tab === 'daily' ? 'b=daily&date=' + today() : 'b=shame';
    const r = await call('/board?' + q + (st.name ? '&me=' + encodeURIComponent(st.name) : ''));
    if (!same(tab) || view.by !== by) return; // the player switched tabs meanwhile
    if (!r.ok) return render(bodyOf(el('p', { className: 'err', textContent: r.status === 0 ? "you're offline. the boards will still be here." : 'the boards are down. try again soon.' })));
    const shame = tab === 'shame', total = tab === 'total', row = (x, me) => el('tr', { className: me ? 'me' : '' }, el('td', { className: 'r', textContent: '#' + x.rank }), el('td', { textContent: x.name }), total ? el('td', { className: 'n', textContent: '✓ ' + x.worlds + '/5' }) : null,
      el('td', { className: 'n', textContent: x.deaths + (shame ? '' : ' 💀') }), shame ? null : el('td', { className: 'n', textContent: fmt(x.ms) }));
    const mine = r.me && st.name && r.me.name.toLowerCase() === st.name.toLowerCase();
    const rows = r.top.map(x => row(x, mine && x.name === r.me.name));
    if (mine && !r.top.some(x => x.name === r.me.name)) rows.push(el('tr', {}, el('td', { colSpan: 4, className: 'dim', textContent: '…' })), row(r.me, true));
    const note = total ? 'most worlds cleared, then the fewest deaths doing it.' : shame ? 'most deaths, all time. an honour, technically.' : tab === 'daily' ? "today's Daily: fewest deaths, then fastest." : by === 'time' ? 'fastest full clear of the world.' : 'fewest deaths for a full clear of the world.';
    render(bodyOf(el('p', { className: 'dim', textContent: note }), r.top.length ? el('table', {}, el('tbody', {}, ...rows)) : el('p', { textContent: 'nobody yet. be the first. or the worst.' }),
      st.name ? null : el('p', { className: 'dim' }, 'only named players show up. ', el('button', { textContent: 'PICK A NAME', on: { click: () => { view.mode = 'account'; view.tab = 'account'; render(); } } }))));
  }

  function form(fields, label, cls, run) { // inputs + one button; run(values) -> error text or nothing
    const err = el('p', { className: 'err', role: 'alert' }), inputs = fields.map(([ph, max]) => el('input', { placeholder: ph, maxLength: max, autocomplete: 'off', autocapitalize: 'off', spellcheck: false }));
    const btn = el('button', { className: cls, textContent: label, on: { click: async () => { btn.disabled = true; err.textContent = ''; const e = await run(inputs.map(i => i.value.trim())); if (e && btn.isConnected) { err.textContent = e; btn.disabled = false; } } } });
    inputs.forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); }));
    return [...inputs, btn, err];
  }
  const why = r => (r.status === 0 ? "you're offline. try again with internet." : r.error || 'something broke. try again.');
  function showCode(code, head) {
    const txt = code.replace(/(.{4})(?=.)/g, '$1-'), copied = el('span', { className: 'dim' });
    render(bodyOf(el('h3', { textContent: head }), el('p', { textContent: 'This is your recovery code. With your name, it is the only way back into your account on a new phone or after a reinstall. We will not show it again (signed in here, you can make a new one). Screenshot it or write it down.' }),
      el('div', { className: 'code', textContent: txt }),
      el('div', { className: 'tio-row', style: 'padding:0' }, el('button', { textContent: 'COPY', on: { click: () => { const ok = () => { copied.textContent = ' copied.'; }; try { navigator.clipboard.writeText(txt).then(ok, () => { copied.textContent = ' select it and copy by hand.'; }); } catch (e) { copied.textContent = ' select it and copy by hand.'; } } } }), copied),
      el('p', {}, el('button', { className: 'go', textContent: 'I SAVED IT', on: { click: () => { view.tab = 'account'; render(); } } }))));
  }
  function account() {
    if (!same('account')) return;
    if (view.confirm) return confirmDelete();
    const kids = [];
    if (st.name) {
      kids.push(el('p', {}, 'Signed in as ', el('strong', { textContent: st.name }), '. Your clears and deaths go on the boards.'),
        el('h3', { textContent: 'Lost your code?' }), el('p', { className: 'dim', textContent: 'Make a new recovery code. The old one stops working.' }),
        ...form([], 'NEW RECOVERY CODE', '', async () => { const r = await call('/player', { action: 'recode', token: st.token }); if (!r.ok) return why(r); showCode(r.code, 'NEW CODE'); }));
    } else {
      kids.push(el('p', { textContent: 'Pick a name to show up on the leaderboards and the Hall of Shame. No email, no password. Totally optional: the game plays the same without it.' }),
        ...form([['name (3-16: a-z 0-9 _)', 16]], 'CLAIM NAME', 'go', async ([name]) => {
          if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return '3-16 letters, numbers or _';
          if (!(await ensure())) return "you're offline. try again with internet.";
          let r = await call('/player', { action: 'claim', token: st.token, name });
          if (r.status === 401) { st.token = null; save(); if (await ensure()) r = await call('/player', { action: 'claim', token: st.token, name }); }
          if (!r.ok) return why(r);
          st.name = r.name; save(); flush(); showCode(r.code, "YOU'RE " + r.name.toUpperCase());
        }),
        el('h3', { textContent: 'Played before?' }), el('p', { className: 'dim', textContent: 'Log back in with your name and recovery code. This device takes over the account (the old one is signed out).' }),
        ...form([['name', 16], ['recovery code', 20]], 'LOG IN', '', async ([name, code]) => {
          const r = await call('/player', { action: 'login', name, code, platform: PLATFORM }); if (!r.ok) return why(r);
          st.token = r.token; st.name = r.name; st.total = r.deaths; save(); flush(); render();
          try { if (root.MONEY && root.MONEY.restoreAccount) root.MONEY.restoreAccount(); } catch (e) { /* store not on this build */ }
        }));
    }
    if (st.token) kids.push(el('h3', { textContent: 'Delete account' }), el('p', { className: 'dim', textContent: 'Removes your name, every score and your death count from our server, for good.' }),
      el('button', { className: 'bad', textContent: 'DELETE MY ACCOUNT', on: { click: () => { view.confirm = true; render(); } } }));
    kids.push(el('p', { className: 'dim', style: 'margin-top:18px' }, 'No phone with you? Delete with name + code at playtrustissues.com/account/delete'));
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
      if (!st.token) return Promise.resolve({ name: null }).then(r => (flush(), r));
      return call('/player', { action: 'hello', token: st.token, platform: PLATFORM }).then(r => {
        if (r.ok) { if (r.token) st.token = r.token; st.name = r.name; st.total = r.deaths; save(); }
        flush(); return { name: st.name };
      });
    }),
    open: safe(open), close: safe(close),
    worldClear: safe(({ world, deaths, ms } = {}) => { push(st.worlds, { world: int(world), deaths: int(deaths), ms: int(ms) }); }),
    dailyClear: safe(({ date, deaths, ms } = {}) => { push(st.dailies, { date: typeof date === 'string' ? date : today(), deaths: int(deaths), ms: int(ms) }); }),
    death: safe(() => { st.deaths++; save(); soon(DEATH_WAIT); }),
    flush: safe(flush),
    token: () => st.token, // for webmoney.js: links a web purchase to this account
  };
  safe(() => root.addEventListener('online', () => flush()))();
})(typeof window !== 'undefined' ? window : globalThis);
