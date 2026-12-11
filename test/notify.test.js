// notify.js: every reminder fills its blanks, stays short, lands in the day (11:00-21:00) and in the future, and needs the permission.
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'www', 'notify.js'), 'utf8');
const run = granted => { const made = []; const store = {};
  const window = { localStorage: null, Capacitor: { isNativePlatform: () => true, Plugins: { LocalNotifications: { checkPermissions: async () => ({ display: granted ? 'granted' : 'prompt' }), requestPermissions: async () => ({ display: 'granted' }), cancel: async () => {}, schedule: async o => made.push(...o.notifications) } } } };
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  new Function('window', 'localStorage', src)(window, localStorage); return { N: window.NOTIFY, made }; };
(async () => {
  const { N, made } = run(true);
  const states = [{ cleared: false, wd: 3 }, { cleared: true, wd: 12 }, { cleared: true, wd: 2 }, { cleared: true, wd: 45, joker: true }, { cleared: true, allDone: true, wd: 0 }];
  for (const lang of ['en', 'uk', 'in']) for (const st of states) for (let n = 0; n < 4; n++) for (let seq = 0; seq < 6; seq++) {
    const t = N._pick(lang, { lang, w: 2, d: 87, left: 3, ...st }, n);
    assert.ok(t && !/[{}]|undefined/.test(t) && t.length <= 70, `${lang} ${JSON.stringify(st)} #${n}: "${t}"`);
  }
  await N.plan({ lang: 'in', w: 2, wd: 12, d: 87, left: 3, cleared: true });
  assert.strictEqual(made.length, 4, 'four reminders');
  const now = Date.now(); for (const m of made) { const h = m.schedule.at.getHours(); assert.ok(m.schedule.at > now && h >= 11 && h <= 21 && m.smallIcon === 'ic_stat_ti', 'in the future, in the day: ' + m.schedule.at); }
  const off = run(false); await off.N.plan({ lang: 'en', w: 1, wd: 0, d: 0, left: 5 }); assert.strictEqual(off.made.length, 0, 'no permission, no reminders');
  console.log('ok: notifications:', made.map(m => m.body).join(' | '));
})().catch(e => { console.error(e); process.exit(1); });
