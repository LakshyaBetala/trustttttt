// The web store's single source of truth (Vercel functions; files starting with _ are not routes).
// Prices match PRICING.md (US $ and IN ₹ columns). The browser never sends an amount: it names a product, the server prices it.
// Env (Vercel > Project > Settings > Environment Variables):
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET   required; without both the store reports itself off and the game hides it
//   RAZORPAY_INTERNATIONAL=on              only after Razorpay enables international cards; then non-Indian players pay in USD
'use strict';
const crypto = require('crypto');

const P = {
  aura_120: { inr: 35, usd: 1.19, type: 'consumable' },
  aura_550: { inr: 145, usd: 4.79, type: 'consumable' },
  aura_1500: { inr: 359, usd: 11.99, type: 'consumable' },
  aura_5000: { inr: 1079, usd: 29.99, type: 'consumable' },
  starter_pack: { inr: 35, usd: 1.19, type: 'non-consumable' },
  deal_rizz: { inr: 59, usd: 1.79, type: 'non-consumable' },
  deal_ghost: { inr: 95, usd: 2.39, type: 'non-consumable' },
  deal_goat: { inr: 119, usd: 3.59, type: 'non-consumable' },
  deal_menace: { inr: 199, usd: 5.99, type: 'non-consumable' },
  deal_aura: { inr: 59, usd: 1.79, type: 'consumable' },
  no_ads: { inr: 155, usd: 3.59, type: 'non-consumable' },
};

const env = () => ({ key: (process.env.RAZORPAY_KEY_ID || '').trim(), secret: (process.env.RAZORPAY_KEY_SECRET || '').trim(), intl: process.env.RAZORPAY_INTERNATIONAL === 'on' });
const on = () => { const e = env(); return !!(e.key && e.secret); };
const currency = asked => (asked === 'USD' && env().intl ? 'USD' : 'INR');
const minor = (sku, cur) => Math.round(P[sku][cur === 'USD' ? 'usd' : 'inr'] * 100); // paise or cents

async function rz(path, body) { // Razorpay REST, basic auth with the secret: only ever called server-side
  const e = env(), r = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + Buffer.from(e.key + ':' + e.secret).toString('base64'), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((j.error && j.error.description) || 'razorpay ' + r.status), { status: r.status });
  return j;
}

// Razorpay's checkout signature: HMAC-SHA256(order_id + "|" + payment_id) with the key secret, hex.
function signatureOk(orderId, paymentId, sig, secret = env().secret) {
  if (typeof orderId !== 'string' || typeof paymentId !== 'string' || typeof sig !== 'string' || !secret) return false;
  const want = crypto.createHmac('sha256', secret).update(orderId + '|' + paymentId).digest('hex');
  return want.length === sig.length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(sig));
}

// A payment counts only once Razorpay says it was captured, for this order, for the full amount. A valid signature alone is not
// enough: it also validates a payment that was authorized and later failed or was refunded.
async function settled(paymentId, orderId) {
  let p = await rz('payments/' + encodeURIComponent(paymentId));
  if (orderId && p.order_id !== orderId) return null;
  const o = await rz('orders/' + encodeURIComponent(p.order_id));
  const sku = o.notes && o.notes.sku;
  if (!P[sku] || o.notes.game !== 'trust-issues') return null;
  if (p.status === 'authorized') p = await rz('payments/' + encodeURIComponent(paymentId) + '/capture', { amount: o.amount, currency: o.currency }); // auto-capture off in the dashboard
  if (p.status !== 'captured' || p.amount !== o.amount) return null;
  return { sku, payment: p.id };
}

function send(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); }
function body(req) { // Vercel parses JSON bodies; plain Node (tests) gets the raw string
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; }
}

module.exports = { P, env, on, currency, minor, rz, signatureOk, settled, send, body };
