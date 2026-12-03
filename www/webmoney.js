// playtrustissues.com only (npm run site swaps this in for monetize.js): the same window.MONEY surface game.js uses on Android.
//   Ads: Google AdSense H5 Games Ads (the Ad Placement API: adBreak / adConfig): rewarded spots and the break between worlds.
//   Store: Razorpay Checkout, priced and verified by the site's own functions (web/api). Off until the keys are set on Vercel.
// Nothing configured = a game with no ads and no store, exactly like the plain build.
(function () {
  'use strict';

  // ===== OWNER: your AdSense publisher ID (AdSense > Account > Account information), e.g. 'ca-pub-1234567890123456'. ==========
  // Empty = no ads. AD_TEST shows Google's test ads (no money) until H5 Games Ads is approved for playtrustissues.com: then false.
  const ADSENSE = 'ca-pub-4832113848405210';
  const AD_TEST = /[?&]adtest=1/.test(location.search); // real ads; ?adtest=1 in the address shows Google's test ads, to check a reward end to end
  // =========================================================================================================================

  // What each product gives (the same ids and contents as monetize.js and Play). Prices come from /api/config, never from here.
  const GIVES = {
    aura_120: { aura: 120, type: 'consumable' }, aura_550: { aura: 550, type: 'consumable' }, aura_1500: { aura: 1500, type: 'consumable' }, aura_5000: { aura: 5000, type: 'consumable' },
    starter_pack: { aura: 500, type: 'non-consumable', skins: ['grass'] },
    deal_rizz: { aura: 500, type: 'non-consumable', skins: ['rizz'], deal: true }, deal_ghost: { aura: 750, type: 'non-consumable', skins: ['ghost'], deal: true },
    deal_goat: { aura: 1000, type: 'non-consumable', skins: ['goat'], deal: true }, deal_menace: { aura: 2000, type: 'non-consumable', skins: ['menace'], deal: true },
    deal_aura: { aura: 600, type: 'consumable', deal: true },
    no_ads: { aura: 200, type: 'non-consumable', adsFree: true, lives: 3 },
  };
  const PAID = 'ti_money_paid', PENDING = 'ti_web_pending'; // the paid list survives the save wipe in index.html
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: the grant still happens */ } };
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
  const indian = /^Asia\/(Kolkata|Calcutta)$/.test(tz) || /-IN$/i.test(navigator.language || '');
  let adBlocked = false, cfg = null, cur = 'INR', adsReady = false, adBusy = false, notReadyUntil = 0, buying = false;

  // ---------- ads: AdSense H5 Games Ads ----------
  function startAds() {
    if (!ADSENSE) return;
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    const s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(ADSENSE);
    s.setAttribute('data-ad-frequency-hint', '120s'); // the game paces its own breaks too (never in World 1, never twice in 5 min)
    if (AD_TEST) s.setAttribute('data-adbreak-test', 'on');
    s.onerror = () => { adsReady = false; adBlocked = true; }; // blocked by an ad blocker: no ads, so saves wait (game.js)
    setTimeout(() => { try { const b = document.createElement('div'); b.className = 'adsbox ad-banner ad-unit textads'; b.style.cssText = 'position:absolute;left:-999px;top:-999px;width:10px;height:10px'; document.body.appendChild(b); setTimeout(() => { if (!b.offsetHeight || getComputedStyle(b).display === 'none') adBlocked = true; b.remove(); }, 300); } catch (e) { /* no DOM */ } }, 1500); // blockers that stub the script still hide ad-shaped boxes
    document.head.appendChild(s);
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { adsReady = true; } });
  }
  function adBreak(type) { // resolves true only for a rewarded ad watched to the end
    if (!adsReady || adBusy || Date.now() < notReadyUntil) return Promise.resolve(false);
    adBusy = true;
    return new Promise(res => {
      let viewed = false, fin = false;
      const done = info => { if (fin) return; fin = true; adBusy = false; if (info && info.breakStatus && info.breakStatus !== 'viewed' && info.breakStatus !== 'dismissed') notReadyUntil = Date.now() + 60e3; res(viewed); };
      const o = { type, name: type === 'reward' ? 'sponsor-reward' : 'world-break', adBreakDone: done };
      if (type === 'reward') Object.assign(o, { beforeReward: show => show(), adViewed: () => { viewed = true; }, adDismissed: () => { viewed = false; } });
      try { window.adBreak(o); } catch (e) { done(null); }
      setTimeout(() => done(null), 90e3); // an SDK that never calls back must not lock the game
    });
  }

  // ---------- store: Razorpay ----------
  const post = (url, b) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json().catch(() => ({})));
  const tok = () => { try { return (window.ONLINE && window.ONLINE.token()) || undefined; } catch (e) { return undefined; } };
  let rzp = null;
  const checkout = () => rzp || (rzp = new Promise((ok, no) => { if (window.Razorpay) return ok(); const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => { rzp = null; no(new Error('checkout blocked')); }; document.head.appendChild(s); }));
  function grant(sku, paymentId, restored) { // once per payment id, ever, on this browser
    const paid = get(PAID, []);
    if (!GIVES[sku] || paid.includes(paymentId)) return false;
    paid.push(paymentId); put(PAID, paid.slice(-200));
    if (M.onGrant) M.onGrant(sku, { restored: !!restored });
    return true;
  }
  async function verify(r) { // { order_id, payment_id, signature }; kept as pending until the server says yes or no
    const pend = get(PENDING, []); if (!pend.some(p => p.payment_id === r.payment_id)) { pend.push(r); put(PENDING, pend); }
    const v = await post('/api/verify', Object.assign({ token: tok() }, r)).catch(() => null); // the token links the purchase to the online account
    if (!v) return false; // offline: stays pending, retried on the next start
    put(PENDING, get(PENDING, []).filter(p => p.payment_id !== r.payment_id));
    return !!(v.ok && grant(v.sku, v.payment_id));
  }
  async function buy(sku) {
    if (!cfg || !cfg.store || !cfg.products[sku] || buying) return false;
    buying = true;
    try {
      const o = await post('/api/order', { sku, currency: cur });
      if (!o || !o.id) return false;
      await checkout();
      return await new Promise(res => {
        const r = new window.Razorpay({
          key: o.key, order_id: o.id, amount: o.amount, currency: o.currency, name: 'Trust Issues', description: label(sku), theme: { color: '#e0312f' },
          handler: resp => verify({ order_id: resp.razorpay_order_id, payment_id: resp.razorpay_payment_id, signature: resp.razorpay_signature }).then(res, () => res(false)),
          modal: { ondismiss: () => res(false) },
        });
        r.open();
      });
    } catch (e) { return false; } finally { buying = false; }
  }
  const label = sku => ({ no_ads: 'NO ADS', starter_pack: 'Starter pack', deal_aura: '600 aura' }[sku] || (GIVES[sku].skins ? GIVES[sku].skins[0].toUpperCase() + ' skin + aura' : GIVES[sku].aura + ' aura'));
  const amount = sku => { const p = cfg && cfg.store && cfg.products[sku]; return p ? { n: cur === 'USD' ? p.usd : p.inr, cur } : null; };
  const fmt = a => { try { return new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: a.cur, minimumFractionDigits: a.n % 1 ? 2 : 0 }).format(a.n); } catch (e) { return (a.cur === 'INR' ? '₹' : '$') + a.n; } };

  const M = window.MONEY = {
    web: true, // until /api/config says the store is on: the game hides the shop's paid rows and offers while this is true
    site: true, SKUS: {},
    init() {
      startAds();
      return fetch('/api/config', { cache: 'no-store' }).then(r => r.json()).then(c => {
        cfg = c; if (!c.store) return;
        cur = indian || !c.intl ? 'INR' : 'USD';
        for (const k in c.products) if (GIVES[k]) M.SKUS[k] = Object.assign({ fallback: '' }, GIVES[k]);
        M.web = false;
        get(PENDING, []).forEach(p => verify(p)); // a payment whose check never came back last time
        const q = new URLSearchParams(location.search).get('restore'); // support link: /play/?restore=pay_XXXX
        if (q) post('/api/restore', { payment_id: q }).then(v => { if (v && v.ok) grant(v.sku, v.payment_id, true); });
        M.restoreAccount();
      }).catch(() => { /* offline or no functions: no store */ }).then(() => { if (!ADSENSE && !(cfg && cfg.store)) delete window.MONEY; }); // nothing to sell or show: play like the plain build
    },
    adBlocked: () => adBlocked,
    rewardedReady: () => adsReady && !adBusy && Date.now() >= notReadyUntil,
    showRewarded: () => adBreak('reward'),
    interstitialReady: () => adsReady && !adBusy && Date.now() >= notReadyUntil,
    showInterstitial: () => adBreak('next').then(() => {}),
    price: sku => { const a = amount(sku); return a ? fmt(a) : null; },
    amount, buy, onGrant: null,
    restoreAccount() { // one-time buys made on another device under this online account (online.js calls it after a log-in too)
      if (cfg && cfg.store && tok()) post('/api/restore', { token: tok() }).then(v => { if (v && v.ok) v.items.forEach(i => grant(i.sku, i.payment_id, true)); }).catch(() => {});
    },
    privacyRequired: () => false, showPrivacyOptions: () => Promise.resolve(), // AdSense shows its own consent message (set up in AdSense > Privacy & messaging)
    gameplay() {}, happy() {},
  };
})();
