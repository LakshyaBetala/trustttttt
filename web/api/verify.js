// POST /api/verify { order_id, payment_id, signature } -> { ok, sku, payment_id } once the payment is genuine AND captured.
'use strict';
const S = require('./_store');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return S.send(res, 405, { error: 'POST only' });
  if (!S.on()) return S.send(res, 503, { error: 'store off' });
  const b = S.body(req);
  if (!S.signatureOk(b.order_id, b.payment_id, b.signature)) return S.send(res, 400, { ok: false, error: 'signature' });
  try {
    const s = await S.settled(b.payment_id, b.order_id);
    if (!s) return S.send(res, 402, { ok: false, error: 'not captured' });
    S.send(res, 200, { ok: true, sku: s.sku, payment_id: s.payment });
  } catch (e) { S.send(res, 502, { ok: false, error: 'could not check the payment' }); }
};
