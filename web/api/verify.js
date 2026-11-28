// POST /api/verify { order_id, payment_id, signature, token? } -> { ok, sku, payment_id } once the payment is genuine AND captured.
// With the online layer's device token the purchase is also linked to that player, so /api/restore { token } finds it on a new device.
'use strict';
const S = require('./_store'), O = require('./_online'), D = require('./_db');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return S.send(res, 405, { error: 'POST only' });
  if (!S.on()) return S.send(res, 503, { error: 'store off' });
  const b = S.body(req);
  if (!S.signatureOk(b.order_id, b.payment_id, b.signature)) return S.send(res, 400, { ok: false, error: 'signature' });
  try {
    const s = await S.settled(b.payment_id, b.order_id);
    if (!s) return S.send(res, 402, { ok: false, error: 'not captured' });
    if (typeof b.token === 'string' && b.token.length <= 100) await D.sql(`insert into purchases (payment_id, sku, player_id) select $1, $2, id from players where token_hash = $3
      on conflict (payment_id) do update set player_id = coalesce(purchases.player_id, excluded.player_id)`, [s.payment, s.sku, O.hash(b.token)]).catch(() => {}); // the link is a bonus: never fail a genuine payment over it
    S.send(res, 200, { ok: true, sku: s.sku, payment_id: s.payment });
  } catch (e) { S.send(res, 502, { ok: false, error: 'could not check the payment' }); }
};
