// POST /api/order { sku, currency } -> a Razorpay order for that product, priced here.
'use strict';
const S = require('./_store');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return S.send(res, 405, { error: 'POST only' });
  if (!S.on()) return S.send(res, 503, { error: 'store off' });
  const b = S.body(req), sku = b.sku;
  if (typeof sku !== 'string' || !S.P[sku]) return S.send(res, 400, { error: 'unknown product' });
  const cur = S.currency(b.currency);
  try {
    const o = await S.rz('orders', { amount: S.minor(sku, cur), currency: cur, receipt: ('ti_' + Date.now()).slice(0, 40), notes: { sku, game: 'trust-issues' } });
    S.send(res, 200, { id: o.id, amount: o.amount, currency: o.currency, key: S.env().key });
  } catch (e) { S.send(res, 502, { error: 'could not create the order' }); }
};
