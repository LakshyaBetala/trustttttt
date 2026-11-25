// POST /api/restore { payment_id } -> { ok, sku } for a one-time product paid on another browser or after clearing data.
// The payment id is on the player's Razorpay receipt email. Consumables (aura packs) are not restored: they were spent.
'use strict';
const S = require('./_store');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return S.send(res, 405, { error: 'POST only' });
  if (!S.on()) return S.send(res, 503, { error: 'store off' });
  const id = S.body(req).payment_id;
  if (typeof id !== 'string' || !/^pay_[A-Za-z0-9]{8,24}$/.test(id)) return S.send(res, 400, { ok: false, error: 'payment id looks like pay_XXXXXXXXXXXXXX' });
  try {
    const s = await S.settled(id);
    if (!s || S.P[s.sku].type === 'consumable') return S.send(res, 404, { ok: false, error: 'nothing to restore' });
    S.send(res, 200, { ok: true, sku: s.sku, payment_id: s.payment });
  } catch (e) { S.send(res, e.status === 400 ? 404 : 502, { ok: false, error: 'could not check the payment' }); }
};
