// Web portals (web build only; npm run web swaps this in for monetize.js). The same window.MONEY surface game.js uses on
// Android, backed by the portal's SDK: rewarded ads and midgame ads drive the same spots (sponsor save, 2x aura, +15 in the
// shop, the break after a world clear). No store on the web: Poki and CrazyGames do not allow in-game purchases or
// remove-ads buttons, so `web: true` hides them. Works with CrazyGames SDK v3 or the Poki SDK, whichever page loaded; with
// neither (blocked, offline, itch.io) it is a game with no ads.
(function () {
  'use strict';
  const CG = () => window.CrazyGames && window.CrazyGames.SDK, PK = () => window.PokiSDK;
  let ok = false, busy = false;
  function ad(kind) { // kind: 'rewarded' | 'midgame'. Resolves true only when a rewarded ad was watched to the end.
    if (!ok || busy) return Promise.resolve(false);
    busy = true; const end = v => { busy = false; return v; };
    try {
      if (PK()) return (kind === 'rewarded' ? PK().rewardedBreak() : PK().commercialBreak().then(() => true)).then(v => end(!!v), () => end(false));
      if (CG()) return new Promise(res => { let done = false; const fin = v => { if (!done) { done = true; res(end(v)); } }; CG().ad.requestAd(kind, { adStarted() {}, adFinished: () => fin(true), adError: () => fin(false) }); });
    } catch (e) { /* the SDK threw: no ad */ }
    return Promise.resolve(end(false));
  }
  window.MONEY = {
    web: true, SKUS: {},
    init() {
      try {
        if (PK()) return PK().init().then(() => { ok = true; try { PK().gameLoadingFinished(); } catch (e) { /* old SDK */ } }, () => {});
        if (CG()) return CG().init().then(() => { ok = CG().environment !== 'disabled'; }, () => {});
      } catch (e) { /* no SDK */ }
      return Promise.resolve();
    },
    rewardedReady: () => ok && !busy, showRewarded: () => ad('rewarded'),
    interstitialReady: () => ok && !busy, showInterstitial: () => ad('midgame').then(() => {}),
    price: () => null, buy: () => Promise.resolve(false), onGrant: null,
    privacyRequired: () => false, showPrivacyOptions: () => Promise.resolve(),
    gameplay(on) { if (!ok) return; try { const s = PK() || (CG() && CG().game); if (s) on ? s.gameplayStart() : s.gameplayStop(); } catch (e) { /* portal not ready */ } },
    happy() { if (!ok) return; try { if (PK() && PK().happyTime) PK().happyTime(1); else if (CG()) CG().game.happytime(); } catch (e) { /* optional */ } },
  };
})();
