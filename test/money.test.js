// Purchases pay out only through MONEY.onGrant, exactly once per purchase; restores never pay twice; a skin you already own is
// never paid for twice (it pays its aura price instead). Uses the real catalogue from monetize.js. Run: node test/money.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const box = { window: {}, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {} }, console };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'www', 'monetize.js'), 'utf8'), box);
const SKUS = box.window.MONEY.SKUS, num = k => +SKUS[k].fallback.replace(/[^0-9.]/g, '');

// the catalogue itself is honest (India fallback prices; PRICING.md runs the same checks for every country)
const per = k => SKUS[k].aura / num(k);
assert.ok(per('aura_670') < per('aura_1800') && per('aura_1800') < per('aura_4690'), 'a bigger aura pack always gives more aura per rupee');
assert.ok(num('skin_rizz') < num('aura_670') && num('skin_goat') < Math.min(2 * num('aura_670'), num('aura_1800')) && num('skin_menace') < Math.min(num('aura_1800') + num('aura_670'), num('aura_4690')), 'a skin bought outright is cheaper than the aura for it');
assert.ok(num('skins_bundle') < num('skin_rizz') + num('skin_goat') + num('skin_menace'), 'the bundle is cheaper than its parts');
for (const [d, sk, pk] of [['deal_rizz', 'skin_rizz', 'aura_670'], ['deal_goat', 'skin_goat', 'aura_1800'], ['deal_menace', 'skin_menace', 'aura_4690']]) {
  assert.ok(num(d) <= 0.75 * (num(sk) + num(pk)), `${d} is at least 25% under its skin + pack`);
  assert.strictEqual(SKUS[d].aura, SKUS[pk].aura, `${d} gives exactly the pack it is compared to`);
}
assert.ok(per('deal_aura') > per('aura_4690'), 'the daily aura deal beats every pack');

let inits = 0;
globalThis.MONEY = { SKUS, init: () => { inits++; return Promise.resolve(); }, rewardedReady: () => true, interstitialReady: () => true, showRewarded: () => Promise.resolve(true), showInterstitial: () => Promise.resolve(), price: k => (SKUS[k] ? SKUS[k].fallback : null), amount: k => (SKUS[k] ? { n: num(k), cur: 'INR' } : null), buy: () => Promise.resolve(true), privacyRequired: () => false, showPrivacyOptions: () => Promise.resolve(), onGrant: null };
const { storage, ti } = require('./load.js')({ storage: new Map([['ti_aura', '0']]) });
const M = globalThis.MONEY, aura = () => +storage.get('ti_aura'), mine = () => JSON.parse(storage.get('ti_owned') || '[]');
assert.strictEqual(inits, 1, 'the game starts MONEY once at boot');
assert.strictEqual(typeof M.onGrant, 'function', 'the game hands MONEY its grant callback');

let a = 0; const pays = (sku, o, n, why) => { M.onGrant(sku, o); a += n; assert.strictEqual(aura(), a, why); };
pays('aura_670', { restored: false }, 670, 'a consumable pays its aura');
pays('aura_670', { restored: true }, 0, 'a "restored" consumable never pays');
pays('aura_starter', {}, 690, 'starter pays 690'); assert.strictEqual(storage.get('ti_starterBought'), 'true', 'the starter offer closes once bought');
pays('no_ads', { restored: false }, 200, 'NO ADS pays its 200 bonus once');
pays('no_ads', { restored: true }, 0, 'restoring NO ADS on every launch pays nothing more');
assert.strictEqual(storage.get('ti_adsFree'), 'true', 'NO ADS turns ads off');
pays('supporter', { restored: false }, 670, 'SUPPORTER pays its 670 once');
pays('supporter', { restored: true }, 0, 'and restores pay nothing more');
assert.strictEqual(storage.get('ti_supporter'), 'true', 'SUPPORTER is remembered (shout-out)');

// skins: owned once; one you already have pays its aura price instead; restores never pay for duplicates
pays('skin_menace', { restored: false }, 0, 'a direct skin pays no aura'); assert.ok(mine().includes('menace'), 'a direct skin unlocks it');
pays('skins_bundle', { restored: false }, 2000, 'the bundle when you own Menace: Menace pays its 2000 aura instead');
assert.ok(['rizz', 'goat', 'menace'].every(k => mine().includes(k)) && mine().filter(k => k === 'menace').length === 1, 'the bundle unlocks the other two, no duplicates');
pays('skins_bundle', { restored: true }, 0, 'a restore of the bundle never pays for duplicates');

// the daily deal never offers a skin you own, keeps its pick all day, and the aura deal is once a day
const d = ti.deal(); assert.strictEqual(d, 'deal_aura', 'with Rizz, GOAT and Menace owned, the only deal left is the aura deal');
pays('deal_aura', { restored: false }, 1067, 'the aura deal pays 1,067');
assert.strictEqual(ti.deal(), 'deal_aura', 'today keeps its deal (shown as claimed)');
pays('deal_goat', { restored: false }, 1800 + 1000, 'a deal for a skin you got meanwhile: its aura + that skin as aura');
pays('deal_goat', { restored: true }, 0, 'and its restore pays nothing');

// EVERYTHING: every world, every skin, no ads, 10,670 aura; the skins you already had pay out as aura
pays('everything', { restored: false }, 10670 + 500 + 1000 + 2000, 'EVERYTHING pays 10,670 + the aura price of the skins you already had (Rizz + GOAT + Menace)');
assert.ok(mine().length >= 8 && mine().length === new Set(mine()).size, 'every skin, no duplicates');
assert.strictEqual(+storage.get('ti_unlocked'), globalThis.WORLDS.length, 'EVERYTHING unlocks every world');
pays('everything', { restored: true }, 0, 'and never again');
pays('nonsense', {}, 0, 'unknown products pay nothing');
console.log('ok: honest catalogue, purchases pay once, restores never double-pay, owned skins become aura');
