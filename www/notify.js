// Local reminders on the phone (the app schedules them itself: no server, no Firebase). When you leave the app he plans up to four
// sarcastic pokes from your progress (+1 day evening, +3, +7, +14 days); coming back cancels them all. Nothing is sent anywhere.
// game.js calls NOTIFY.ask() at the first world clear (and once more when you quit a bad run) and NOTIFY.plan(stats) when hidden.
(function () {
  'use strict';
  const cap = window.Capacitor, LN = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.LocalNotifications;
  const IDS = [7101, 7102, 7103, 7104], ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  // {w} the world you are on, {wd} deaths on it since its last clear, {d} deaths ever, {left} worlds still to clear
  const L = {
    in: {
      any: ['traps ko teri yaad aa rahi hai. sach mein. 🥲', 'so gaya tha? chal uth. trap ready hai.', 'narrator akela baitha hai. roast kisko kare?', 'bhai, Candy Crash khel raha hai kya? World {w} abhi baaki hai.', 'chat pooch rahi hai: wo rone wala kahan gaya?', 'tera death counter bore ho raha hai. thoda badha de.', 'ek level. bas ek. phir so jaana. (jhooth)', 'spikes ne tere liye naya polish lagaya hai. ✨', 'mummy ne bola padhai kar. maine bola ek aur level.', 'comeback stories achhi lagti hain. teri nahi hogi, par try kar.', 'worlds ko teri yaad aa rahi. floor ko zyada.', 'Pogo khatam hua? ab wapas aa ja. 📺'],
      deaths: ['World {w} pe {wd} deaths. aur tu bhaag gaya? 💀', '{d} deaths total. aaja, round figure kar dete hain.', '{wd} baar mara World {w} pe. traps ne party di thi.'],
      joker: ['rank abhi bhi Joker hai. 🃏 honk honk.', 'Joker 🃏, tera stage ready hai. audience bhi.'],
      prog: ['World {w} wait kar raha hai. dulhan ki tarah saj ke. 🚪', 'bas {left} worlds bache hain. haan, tere liye bahut hain.'],
      fresh: ['World 1 abhi tak nahi hua? tutorial bhi sharma gaya.', 'World 1 se darr gaya? wo toh warm-up tha.'],
      done: ['sab worlds khatam? daily level aaya hai. ego check kar le.', 'game khatam kar diya? daily level tujhe pehchanta nahi.'],
    },
    en: {
      any: ['the traps miss you. weirdly. 🥲', 'were you asleep? get up. the traps are ready.', "the narrator is alone. who am I supposed to roast?", 'playing Candy Crash again? World {w} is still waiting.', 'chat keeps asking where the crying guy went.', 'your death counter is bored. feed it.', 'one level. just one. then sleep. (lie)', 'the spikes got polished. for you. ✨', "comeback stories are nice. yours won't be one, but try.", 'the worlds miss you. the floor misses you more.', 'done with cartoons? come back. 📺', 'I left the exit door open. probably.'],
      deaths: ['{wd} deaths on World {w}. and you just left? 💀', "{d} deaths total. let's round it up.", 'World {w} got you {wd} times. the traps threw a party.'],
      joker: ['your rank is still Joker. 🃏 honk.', 'Joker 🃏, your stage is ready. so is the audience.'],
      prog: ['World {w} is waiting. dressed up and everything. 🚪', "only {left} worlds left. yes, that's a lot for you."],
      fresh: ['still no World 1? the tutorial is embarrassed.', 'scared of World 1? that was the warm-up.'],
      done: ['finished everything? the daily level says otherwise.', "you beat the game. the daily level hasn't heard."],
    },
  };
  L.uk = JSON.parse(JSON.stringify(L.en).replace(/World \{w\} is waiting\./g, 'World {w} is waiting, mate.').replace(/done with cartoons\?/g, 'done with the telly?').replace(/were you asleep\?/g, 'were you asleep, mate?'));
  const fill = (t, s) => t.replace(/\{(\w+)\}/g, (_, k) => s[k]);
  function pick(lang, s, n) { // n: which reminder (0 = tomorrow ... 3 = two weeks); the order changes every time you leave
    const P = L[lang] || L.en, seq = +(ls('ti_nseq') || 0), first = s.allDone ? P.done : s.joker ? P.joker : !s.cleared ? P.fresh : s.wd >= 5 ? P.deaths : P.prog;
    const pool = n === 0 ? first : n === 2 ? P.prog.concat(P.deaths.slice(0, s.wd >= 5 ? 3 : 0), s.allDone ? P.done : []) : P.any;
    return fill(pool[(seq + n * 5) % pool.length], s);
  }
  function at(days, hour) { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, (days * 17) % 50, 0, 0); return d; }
  window.NOTIFY = {
    on: !!LN,
    async ask() { // the system dialog (Android 13+); asked at most twice ever
      if (!LN) return false;
      try { const p = await LN.checkPermissions(); if (p.display === 'granted') return true; const n = +(ls('ti_nask') || 0); if (n >= 2 || p.display === 'denied') return false; ls('ti_nask', n + 1); return (await LN.requestPermissions()).display === 'granted'; } catch (e) { return false; }
    },
    async plan(s) { // s: {lang, w, wd, d, left, cleared, joker, allDone}
      if (!LN) return;
      try {
        if ((await LN.checkPermissions()).display !== 'granted') return;
        await LN.cancel({ notifications: IDS.map(id => ({ id })) });
        const when = [at(1, 19), at(3, 13), at(7, 19), at(14, 18)], title = 'narr8r 🎙️';
        await LN.schedule({ notifications: when.map((t, n) => ({ id: IDS[n], title, body: pick(s.lang, s, n), schedule: { at: t, allowWhileIdle: false }, smallIcon: 'ic_stat_ti', iconColor: '#ff3b5c' })) });
        ls('ti_nseq', +(ls('ti_nseq') || 0) + 1);
      } catch (e) { /* reminders are optional */ }
    },
    async clear() { if (LN) try { await LN.cancel({ notifications: IDS.map(id => ({ id })) }); } catch (e) { /* optional */ } },
    _pick: pick, _L: L, // for test/notify.test.js
  };
})();
