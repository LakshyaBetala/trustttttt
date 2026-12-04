// Ads + in-app purchases behind one small API: window.MONEY (game.js codes against it; a missing MONEY = no ads, no billing).
// Native: @capacitor-community/admob (Google UMP consent + AdMob) and cordova-plugin-purchase (CdvPurchase, Play Billing 9).
// Browser/dev: ads and purchases are simulated, unless init({ release: true }), where nothing is available.
(function () {
  'use strict';

  // ===== OWNER: paste the real AdMob ad unit IDs here before release (AdMob > Apps > Ad units). ===========================
  // Empty = Google's sample units (test ads). Used only by init({ release: true }). The AdMob APP ID is separate:
  // android/app/src/main/res/values/strings.xml -> admob_app_id.
  const REAL_IDS = { rewarded: '', interstitial: '' };
  // =======================================================================================================================

  const SAMPLE_IDS = { rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' };
  // Product IDs must match Play Console exactly. Prices per country: PRICING.md (the fallback is the India price, shown in sim only).
  // What a product gives is data: aura, skins ('all' = every skin), adsFree, worlds. Paying for a skin you already own pays its
  // aura price instead (game.js grantSku), so nothing is ever bought twice for nothing.
  const SKUS = {
    // everyday aura packs: bigger = more aura per rupee, in every country (PRICING.md checks). The offers are measured against the Vault.
    aura_120: { aura: 120, type: 'consumable', fallback: '₹35' },
    aura_550: { aura: 550, type: 'consumable', fallback: '₹145' },
    aura_1500: { aura: 1500, type: 'consumable', fallback: '₹359' },
    aura_5000: { aura: 5000, type: 'consumable', fallback: '₹1079' },
    // offers (game.js drawPacks): a perk skin + aura far under the Vault's rate. Starter: 48 h after World 1. Skin offers: the daily
    // deal, a world cleared, or 3 restarts in a world; one time each. The aura deal: once a day.
    starter_pack: { aura: 500, type: 'non-consumable', fallback: '₹35', skins: ['grass'] },
    deal_rizz: { aura: 500, type: 'non-consumable', fallback: '₹59', skins: ['rizz'], deal: true },
    deal_ghost: { aura: 750, type: 'non-consumable', fallback: '₹95', skins: ['ghost'], deal: true },
    deal_goat: { aura: 1000, type: 'non-consumable', fallback: '₹119', skins: ['goat'], deal: true },
    deal_menace: { aura: 2000, type: 'non-consumable', fallback: '₹199', skins: ['menace'], deal: true },
    deal_aura: { aura: 600, type: 'consumable', fallback: '₹59', deal: true },
    no_ads: { aura: 200, type: 'non-consumable', fallback: '₹155', adsFree: true, lives: 3 }, // no break ads, the 3 saves a run need no ad, and 3 extra lives in the bank
    // retired in v2.34: no longer shown in the shop, kept so a purchase made before still restores and pays
    aura_starter: { aura: 690, type: 'consumable', fallback: '₹29', legacy: true },
    aura_670: { aura: 670, type: 'consumable', fallback: '₹67', legacy: true },
    aura_1800: { aura: 1800, type: 'consumable', fallback: '₹169', legacy: true },
    aura_4690: { aura: 4690, type: 'consumable', fallback: '₹420', legacy: true },
    skin_rizz: { aura: 0, type: 'non-consumable', fallback: '₹49', skins: ['rizz'], legacy: true },
    skin_goat: { aura: 0, type: 'non-consumable', fallback: '₹99', skins: ['goat'], legacy: true },
    skin_menace: { aura: 0, type: 'non-consumable', fallback: '₹169', skins: ['menace'], legacy: true },
    skins_bundle: { aura: 0, type: 'non-consumable', fallback: '₹269', skins: ['rizz', 'goat', 'menace'], legacy: true },
    supporter: { aura: 670, type: 'non-consumable', fallback: '₹129', adsFree: true, supporter: true, legacy: true },
    everything: { aura: 10670, type: 'non-consumable', fallback: '₹1,067', skins: 'all', worlds: true, adsFree: true, supporter: true, legacy: true },
  };


  const C = window.Capacitor;
  const AdMob = C && C.isNativePlatform && C.isNativePlatform() && C.isPluginAvailable('AdMob') ? C.Plugins.AdMob : null;
  const ads = {
    rewarded: { prep: 'prepareRewardVideoAd', show: 'showRewardVideoAd', ev: 'onRewardedVideoAd' },
    interstitial: { prep: 'prepareInterstitial', show: 'showInterstitial', ev: 'interstitialAd' },
  };
  let sim = false, started = null, store = null, GP = 'android-playstore';
  let adsOn = false, adsStarted = false, npa = true, privacy = 'NOT_REQUIRED';
  let handler = null;
  const queue = [], waiters = {};
  const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms, null))]);

  // Play transaction ids already paid out: a crash between onGrant and consume/acknowledge must not pay twice on relaunch.
  const PAID = 'ti_money_paid';
  let paid = [];
  try { paid = JSON.parse(localStorage.getItem(PAID)) || []; } catch (e) { /* fresh install or storage blocked */ }

  function settle(sku, ok) { const w = waiters[sku]; delete waiters[sku]; if (w) w(ok); }

  // The single grant path. tx (Play only) is finished, i.e. consumed or acknowledged, after the game has the goods.
  function grant(sku, restored, tx) {
    if (!handler) return void queue.push([sku, restored, tx]); // delivered when game.js sets MONEY.onGrant
    const id = tx && tx.transactionId;
    if (!id || paid.indexOf(id) < 0) {
      try { handler(sku, { restored }); } catch (e) { console.error('[money] onGrant failed', e); settle(sku, false); return; } // left unfinished: Play redelivers it
      if (id) { paid.push(id); paid = paid.slice(-50); try { localStorage.setItem(PAID, JSON.stringify(paid)); } catch (e) { /* best effort */ } }
    }
    if (tx) tx.finish();
    if (!restored) settle(sku, true);
  }

  // ---------- ads ----------
  function load(k) {
    const s = ads[k];
    if (!adsOn || s.loaded || s.loading || Date.now() < (s.retryAt || 0)) return;
    s.loading = true;
    AdMob[s.prep]({ adId: s.id, npa })
      .then(() => { s.loaded = true; }, () => { s.retryAt = Date.now() + 30e3; }) // no fill / offline: don't hammer AdMob
      .then(() => { s.loading = false; });
  }
  function ready(k) {
    if (!AdMob) return sim;
    load(k);
    return adsOn && !!ads[k].loaded;
  }
  function show(k) {
    if (!AdMob) return sim ? overlay(k === 'rewarded' ? 3 : 2) : Promise.resolve(false);
    const s = ads[k];
    if (!adsOn || !s.loaded) return Promise.resolve(false);
    s.loaded = false; s.earned = false;
    // the plugin's show() promise never settles on dismiss, so the Dismissed / FailedToShow events end it (startAds)
    return new Promise(res => { s.done = res; AdMob[s.show]().catch(() => end(k)); });
  }
  function end(k) { const s = ads[k], done = s.done; s.done = null; if (done) done(!!s.earned); load(k); }

  // Google UMP. With consent obtained, the Ads SDK reads the TCF string itself; npa=1 is our extra guard while it isn't.
  async function consent(form) {
    let c = await within(AdMob.requestConsentInfo(), 10e3);
    if (!c) return; // offline: no consent info, no ads this session
    if (form && c.isConsentFormAvailable && c.status === 'REQUIRED') c = (await AdMob.showConsentForm().catch(() => null)) || c;
    privacy = c.privacyOptionsRequirementStatus;
    adsOn = !!c.canRequestAds;
    npa = c.status !== 'OBTAINED' && c.status !== 'NOT_REQUIRED';
  }
  async function startAds() {
    if (!adsOn || adsStarted) return;
    adsStarted = true;
    // 13+ audience, not child-directed; cap ad content at Teen
    await within(AdMob.initialize({ tagForChildDirectedTreatment: false, maxAdContentRating: 'Teen' }), 10e3);
    for (const k in ads) {
      AdMob.addListener(ads[k].ev + 'Dismissed', () => end(k));
      AdMob.addListener(ads[k].ev + 'FailedToShow', () => end(k));
    }
    AdMob.addListener('onRewardedVideoAdReward', () => { ads.rewarded.earned = true; });
    load('rewarded'); load('interstitial');
  }

  // ---------- billing (cordova-plugin-purchase) ----------
  async function startBilling() {
    await within(new Promise(r => document.addEventListener('deviceready', r)), 5e3);
    const P = window.CdvPurchase;
    if (!P) return;
    const s = P.store;
    GP = P.Platform.GOOGLE_PLAY;
    s.register(Object.keys(SKUS).map(id => ({ id, platform: GP, type: SKUS[id].type === 'consumable' ? P.ProductType.CONSUMABLE : P.ProductType.NON_CONSUMABLE })));
    s.when()
      // Fires only for PURCHASED (Play's PENDING maps to "initiated"), now or on a later start. Play also re-reports
      // acknowledged non-consumables as approved on every start: those are restores, handled below, not new grants.
      .approved(tx => {
        const sku = tx.products[0] && tx.products[0].id;
        if (!SKUS[sku] || tx.isPending) return;
        if (SKUS[sku].type === 'consumable' ? !tx.isConsumed : !tx.isAcknowledged) grant(sku, false, tx);
      })
      .receiptUpdated(r => r.transactions.forEach(tx => { if (tx.isPending && tx.products[0]) settle(tx.products[0].id, false); })); // UPI pending: buy() says no for now
    const receipts = new Promise(r => s.when().receiptsReady(r));
    await within(s.initialize([GP]), 15e3);
    await within(receipts, 10e3);
    store = s;
    for (const id in SKUS) if (SKUS[id].type !== 'consumable' && s.owned(id)) grant(id, true);
    // a pending purchase may complete while we're in the background
    document.addEventListener('visibilitychange', () => { if (!document.hidden) s.restorePurchases(); });
  }

  function buy(sku) {
    const p = store && SKUS[sku] && store.get(sku, GP), offer = p && p.getOffer();
    if (!offer && !(sim && SKUS[sku])) return Promise.resolve(false);
    settle(sku, false);
    return new Promise(res => {
      waiters[sku] = res;
      if (offer) offer.order().then(err => { if (err) settle(sku, false); }, () => settle(sku, false)); // cancel / error
      else setTimeout(() => grant(sku, false), 600);
    });
  }

  // ---------- browser test ads ----------
  function overlay(secs) {
    return new Promise(res => {
      const el = document.createElement('div'), label = document.createElement('span'), x = document.createElement('button');
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Test ad');
      el.style.cssText = 'position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.92);color:#fff;font:700 32px/1 sans-serif;letter-spacing:.1em';
      x.textContent = '✕'; x.setAttribute('aria-label', 'Close ad');
      x.style.cssText = 'position:absolute;top:16px;right:16px;width:48px;height:48px;border:0;border-radius:24px;background:rgba(255,255,255,.2);color:#fff;font:24px sans-serif;cursor:pointer';
      el.append(label, x); document.body.append(el);
      let left = secs, over = false;
      const tick = () => { label.textContent = 'TEST AD · ' + left; };
      const done = ok => { if (over) return; over = true; clearInterval(t); el.remove(); res(ok); };
      const t = setInterval(() => { if (--left > 0) tick(); else done(true); }, 1000);
      x.onclick = () => done(false);
      tick();
    });
  }

  const MONEY = {
    native: !!AdMob,
    SKUS,
    init(opts) {
      return started || (started = (async () => {
        const release = !!(opts && opts.release);
        sim = !AdMob && !release;
        if (!AdMob) return;
        for (const k in ads) ads[k].id = (release && REAL_IDS[k]) || SAMPLE_IDS[k];
        try { await consent(true); await startAds(); } catch (e) { console.warn('[money] ads unavailable', e); }
        try { await startBilling(); } catch (e) { console.warn('[money] billing unavailable', e); }
      })());
    },
    rewardedReady: () => ready('rewarded'),
    showRewarded: () => show('rewarded'),
    interstitialReady: () => ready('interstitial'),
    showInterstitial: () => show('interstitial').then(() => {}),
    price(sku) {
      const p = store && store.get(sku, GP);
      return (p && p.pricing && p.pricing.price) || (sim && SKUS[sku] ? SKUS[sku].fallback : null);
    },
    amount(sku) { // { n, cur }: the number behind price(), for sums and savings in the player's currency
      const p = store && store.get(sku, GP), pr = p && p.pricing;
      if (pr && pr.priceMicros && pr.currency) return { n: pr.priceMicros / 1e6, cur: pr.currency };
      return sim && SKUS[sku] ? { n: +SKUS[sku].fallback.replace(/[^0-9.]/g, ''), cur: 'INR' } : null;
    },
    buy,
    onGrant: null, // replaced by the accessor below
    privacyRequired: () => privacy === 'REQUIRED',
    showPrivacyOptions() {
      if (!AdMob) return Promise.resolve();
      return AdMob.showPrivacyOptionsForm().catch(() => {}).then(() => consent(false)).then(startAds).catch(() => {});
    },
  };
  // (sku, { restored }) => void. Grants that arrive before game.js sets it are queued, not lost.
  Object.defineProperty(MONEY, 'onGrant', {
    enumerable: true,
    get: () => handler,
    set(fn) { handler = fn; while (handler && queue.length) grant.apply(null, queue.shift()); },
  });
  window.MONEY = MONEY;
})();
