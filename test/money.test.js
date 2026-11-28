// Purchases pay out only through MONEY.onGrant, exactly once per purchase; restores never pay twice; a skin you already own is
// never paid for twice (it pays its aura price instead). Uses the real catalogue from monetize.js. Run: node test/money.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const box = { window: {}, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {} }, console };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'www', 'monetize.js'), 'utf8'), box);
const SKUS = box.window.MONEY.SKUS, num = k => +SKUS[k].fallback.replace(/[^0-9.]/g, '');

// the catalogue itself is honest (India fallback prices; PRICING.md runs the same checks for every country)
const per = k => SKUS[k].aura / num(k);
assert.ok(per('aura_120') < per('aura_550') && per('aura_550') < per('aura_1500') && per('aura_1500') < per('aura_5000'), 'a bigger aura pack always gives more aura per rupee');
// an offer's struck-out price is its aura + its skins' aura prices at the Vault's rate (game.js saving): every offer is honestly under it
const SKIN_AURA = { grass: 300, rizz: 500, ghost: 750, goat: 1000, menace: 2000 }, worthOf = k => (SKUS[k].aura + (SKUS[k].skins || []).reduce((t, id) => t + SKIN_AURA[id], 0)) / per('aura_5000');
for (const k of ['starter_pack', 'deal_rizz', 'deal_ghost', 'deal_goat', 'deal_menace', 'deal_aura']) assert.ok(num(k) <= 0.5 * worthOf(k), `${k} is at least half off its worth`);
assert.ok(per('deal_aura') > per('aura_5000'), 'the daily aura deal beats every pack');
assert.ok(Object.keys(SKUS).filter(k => !SKUS[k].legacy).length === 11, 'the shop sells 11 products: 4 packs, starter, 5 offers, NO ADS');

let inits = 0;
globalThis.MONEY = { SKUS, init: () => { inits++; return Promise.resolve(); }, rewardedReady: () => true, interstitialReady: () => true, showRewarded: () => Promise.resolve(true), showInterstitial: () => Promise.resolve(), price: k => (SKUS[k] ? SKUS[k].fallback : null), amount: k => (SKUS[k] ? { n: num(k), cur: 'INR' } : null), buy: () => Promise.resolve(true), privacyRequired: () => false, showPrivacyOptions: () => Promise.resolve(), onGrant: null };
const { storage, ti } = require('./load.js')({ storage: new Map([['ti_aura', '0']]) });
const M = globalThis.MONEY, aura = () => +storage.get('ti_aura'), mine = () => JSON.parse(storage.get('ti_owned') || '[]');
assert.strictEqual(inits, 1, 'the game starts MONEY once at boot');
assert.strictEqual(typeof M.onGrant, 'function', 'the game hands MONEY its grant callback');

let a = 0; const pays = (sku, o, n, why) => { M.onGrant(sku, o); a += n; assert.strictEqual(aura(), a, why); };
pays('aura_550', { restored: false }, 550, 'a consumable pays its aura');
pays('aura_550', { restored: true }, 0, 'a "restored" consumable never pays');
pays('starter_pack', {}, 500, 'the starter pays 500 + Touch Grass'); assert.ok(mine().includes('grass'), 'the starter unlocks Touch Grass'); assert.strictEqual(storage.get('ti_starterBought'), 'true', 'the starter offer closes once bought');
pays('no_ads', { restored: false }, 200, 'NO ADS pays its 200 bonus once');
pays('no_ads', { restored: true }, 0, 'restoring NO ADS on every launch pays nothing more');
assert.strictEqual(storage.get('ti_bankLives'), '3', 'NO ADS banks 3 extra lives, once (a restore adds none)');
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
assert.notStrictEqual(ti.deal(), 'deal_rizz', 'a skin you own is never the deal'); storage.set('ti_deal', JSON.stringify({ day: 'x', sku: 'x' })); pays('deal_ghost', {}, 750, 'the Ghost offer pays 750 + Ghost');
const d = ti.deal(); assert.strictEqual(d, 'deal_aura', 'with every perk skin owned, the only deal left is the aura deal');
pays('deal_aura', { restored: false }, 600, 'the aura deal pays 600');
assert.strictEqual(ti.deal(), 'deal_aura', 'today keeps its deal (shown as claimed)');
pays('deal_goat', { restored: false }, 1000 + 1000, 'a deal for a skin you got meanwhile: its aura + that skin as aura');
pays('deal_goat', { restored: true }, 0, 'and its restore pays nothing');

// EVERYTHING: every world, every skin, no ads, 10,670 aura; the skins you already had pay out as aura
pays('everything', { restored: false }, 10670 + 300 + 500 + 750 + 1000 + 2000, 'a retired EVERYTHING still restores: 10,670 + the skins you already had as aura');
assert.ok(mine().length >= 8 && mine().length === new Set(mine()).size, 'every skin, no duplicates');
assert.strictEqual(+storage.get('ti_unlocked'), globalThis.WORLDS.length, 'EVERYTHING unlocks every world');
pays('everything', { restored: true }, 0, 'and never again');
pays('nonsense', {}, 0, 'unknown products pay nothing');
// sponsor saves: 3 per world run from level 2, each an ad (instant with NO ADS); out of saves, a death restarts the world and refills them
(async () => {
  storage.set('ti_adsFree', 'false'); storage.set('ti_bankLives', '0'); ti.start(ti.startOf(0)); ti.start(ti.startOf(0) + 2); // an empty bank: the banked lives would take these deaths
  assert.strictEqual(ti.saves, 3, 'a world run starts with 3 saves');
  const dieThere = () => { ti.kill('spike'); for (let n = 0; n < 600 && ti.state !== 'continue' && ti.state !== 'play'; n++) ti.step(1); for (let n = 0; n < 120 && ti.state === 'continue' && ti.stateT < 0.9; n++) ti.step(1); };
  for (let k = 3; k > 0; k--) { dieThere(); assert.strictEqual(ti.state, 'continue', 'with saves left the death screen waits for a choice'); ti.useSave(); await new Promise(r => setTimeout(r, 0)); assert.strictEqual(ti.saves, k - 1, 'a save is spent'); assert.strictEqual(ti.subOf(ti.li), 2, 'and you retry the same level'); assert.strictEqual(ti.state, 'play'); }
  dieThere(); for (let n = 0; n < 240 && ti.state !== 'play'; n++) ti.step(1);
  assert.strictEqual(ti.subOf(ti.li), 0, 'out of saves: back to the start of the world'); assert.strictEqual(ti.saves, 3, 'and the saves refill');
  ti.start(ti.startOf(0)); dieThere(); assert.notStrictEqual(ti.state, 'continue', 'no save offered on level 1');
  storage.set('ti_bankLives', '1'); ti.start(ti.startOf(0)); ti.start(ti.startOf(0) + 2); ti.kill('spike'); for (let n = 0; n < 30; n++) ti.step(1);
  assert.strictEqual(ti.state, 'play', 'a banked life takes the death'); assert.strictEqual(storage.get('ti_bankLives'), '0', 'and is spent');
  console.log('ok: honest catalogue, 3 saves a run, NO ADS banks 3 lives');
})().catch(e => { console.error(e); process.exit(1); });
