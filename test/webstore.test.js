// The web store's server side (web/api): prices come from the server, a forged or uncaptured payment never grants.
'use strict';
const assert = require('assert'), crypto = require('crypto'), path = require('path');
process.env.RAZORPAY_KEY_ID = 'rzp_test_x'; process.env.RAZORPAY_KEY_SECRET = 'shh';
const api = f => require(path.join(__dirname, '..', 'web', 'api', f));
const S = api('_store');
const call = (h, method, body) => new Promise(ok => { const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { ok({ code: this.statusCode, body: JSON.parse(b) }); } }; Promise.resolve(h({ method, body }, res)); });
let calls = [], fake = {};
global.fetch = async (url, o) => { const u = url.replace('https://api.razorpay.com/v1/', ''); calls.push([u, o.body && JSON.parse(o.body)]); const r = fake[u]; return { ok: !!r, status: r ? 200 : 400, json: async () => r || { error: { description: 'nope' } } }; };
(async () => {
  // prices: the server's table, in paise/cents; USD only when international is switched on
  assert.strictEqual(S.minor('aura_5000', 'INR'), 107900); assert.strictEqual(S.minor('aura_120', 'USD'), 119);
  assert.strictEqual(S.currency('USD'), 'INR'); process.env.RAZORPAY_INTERNATIONAL = 'on'; assert.strictEqual(S.currency('USD'), 'USD'); delete process.env.RAZORPAY_INTERNATIONAL;
  // order: unknown product refused; a known one is priced by the server whatever the client says
  assert.strictEqual((await call(api('order'), 'POST', { sku: 'free_stuff' })).code, 400);
  fake.orders = { id: 'order_1', amount: 15500, currency: 'INR' };
  const o = await call(api('order'), 'POST', { sku: 'no_ads', amount: 1 });
  assert.strictEqual(o.code, 200); assert.strictEqual(calls.pop()[1].amount, 15500);
  // verify: a forged signature never reaches Razorpay
  calls = []; assert.strictEqual((await call(api('verify'), 'POST', { order_id: 'order_1', payment_id: 'pay_Ab12Cd34Ef56Gh', signature: 'f'.repeat(64) })).code, 400); assert.strictEqual(calls.length, 0);
  const sig = crypto.createHmac('sha256', 'shh').update('order_1|pay_Ab12Cd34Ef56Gh').digest('hex');
  // a genuine signature on a failed payment: refused
  fake['payments/pay_Ab12Cd34Ef56Gh'] = { id: 'pay_Ab12Cd34Ef56Gh', order_id: 'order_1', status: 'failed', amount: 15500 }; fake['orders/order_1'] = { id: 'order_1', amount: 15500, currency: 'INR', notes: { sku: 'no_ads', game: 'trust-issues' } };
  assert.strictEqual((await call(api('verify'), 'POST', { order_id: 'order_1', payment_id: 'pay_Ab12Cd34Ef56Gh', signature: sig })).code, 402);
  // captured: granted, and the product is the order's, not the client's
  fake['payments/pay_Ab12Cd34Ef56Gh'].status = 'captured';
  const v = await call(api('verify'), 'POST', { order_id: 'order_1', payment_id: 'pay_Ab12Cd34Ef56Gh', signature: sig, sku: 'aura_5000' });
  assert.deepStrictEqual([v.code, v.body.sku], [200, 'no_ads']);
  // a payment for a different order cannot be replayed against this one
  fake['payments/pay_Ab12Cd34Ef56Gh'].order_id = 'order_9'; assert.strictEqual((await call(api('verify'), 'POST', { order_id: 'order_1', payment_id: 'pay_Ab12Cd34Ef56Gh', signature: sig })).code, 402); fake['payments/pay_Ab12Cd34Ef56Gh'].order_id = 'order_1';
  // restore: one-time products only
  assert.strictEqual((await call(api('restore'), 'POST', { payment_id: 'pay_Ab12Cd34Ef56Gh' })).body.sku, 'no_ads');
  fake['orders/order_1'].notes.sku = 'aura_120'; assert.strictEqual((await call(api('restore'), 'POST', { payment_id: 'pay_Ab12Cd34Ef56Gh' })).code, 404);
  // keys missing: the store says it is off
  delete process.env.RAZORPAY_KEY_SECRET; assert.strictEqual((await call(api('config'), 'GET')).body.store, false);
  console.log('ok: web store prices on the server, refuses forged and uncaptured payments, restores one-time products only');
})().catch(e => { console.error(e); process.exit(1); });
