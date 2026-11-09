// Purchases pay out only through MONEY.onGrant, exactly once per purchase; restores never pay twice. Run: node test/money.test.js
'use strict';
const assert = require('assert');
const SKUS = { aura_starter: { aura: 400 }, aura_550: { aura: 550 }, aura_1100: { aura: 1100 }, aura_2300: { aura: 2300 }, full_value: { aura: 5000 }, no_ads: { aura: 200 }, supporter: { aura: 550 }, skin_menace: { aura: 0, skins: ['menace'] }, skins_bundle: { aura: 0, skins: ['rizz', 'goat', 'menace'] } };
let inits = 0;
globalThis.MONEY = { SKUS, init: () => { inits++; return Promise.resolve(); }, rewardedReady: () => true, interstitialReady: () => true, showRewarded: () => Promise.resolve(true), showInterstitial: () => Promise.resolve(), price: () => null, buy: () => Promise.resolve(true), privacyRequired: () => false, showPrivacyOptions: () => Promise.resolve(), onGrant: null };
const { storage } = require('./load.js')({ storage: new Map([['ti_aura', '0']]) });
const M = globalThis.MONEY, aura = () => +storage.get('ti_aura');
assert.strictEqual(inits, 1, 'the game starts MONEY once at boot');
assert.strictEqual(typeof M.onGrant, 'function', 'the game hands MONEY its grant callback');

M.onGrant('aura_550', { restored: false }); assert.strictEqual(aura(), 550, 'a consumable pays its aura');
M.onGrant('aura_550', { restored: true }); assert.strictEqual(aura(), 550, 'a "restored" consumable never pays');
M.onGrant('aura_starter', {}); assert.strictEqual(aura(), 950, 'starter pays 400'); assert.strictEqual(storage.get('ti_starterBought'), 'true', 'the starter offer closes once bought');

M.onGrant('no_ads', { restored: false }); assert.strictEqual(aura(), 1150, 'NO ADS pays its 200 bonus once');
M.onGrant('no_ads', { restored: true }); assert.strictEqual(aura(), 1150, 'restoring NO ADS on every launch pays nothing more');
assert.strictEqual(storage.get('ti_adsFree'), 'true', 'NO ADS turns ads off');

M.onGrant('full_value', { restored: true }); assert.strictEqual(aura(), 6150, 'FULL VALUE: 5000 aura the first time it is seen');
assert.strictEqual(+storage.get('ti_unlocked'), globalThis.WORLDS.length, 'FULL VALUE unlocks every world');
M.onGrant('full_value', { restored: true }); assert.strictEqual(aura(), 6150, 'and never again');
M.onGrant('supporter', { restored: false }); assert.strictEqual(aura(), 6700, 'SUPPORTER pays its 550 once');
M.onGrant('supporter', { restored: true }); assert.strictEqual(aura(), 6700, 'and restores pay nothing more');
assert.strictEqual(storage.get('ti_supporter'), 'true', 'SUPPORTER is remembered (shout-out)');
M.onGrant('skin_menace', { restored: false }); assert.ok(JSON.parse(storage.get('ti_owned')).includes('menace'), 'a direct skin unlocks it');
M.onGrant('skins_bundle', { restored: true }); { const o = JSON.parse(storage.get('ti_owned')); assert.ok(['rizz', 'goat', 'menace'].every(k => o.includes(k)) && o.filter(k => k === 'menace').length === 1, 'the bundle restores all three, no duplicates'); }
assert.strictEqual(aura(), 6700, 'skins pay no aura');
M.onGrant('nonsense', {}); assert.strictEqual(aura(), 6700, 'unknown products pay nothing');
console.log('ok: purchases pay once, restores never double-pay');
