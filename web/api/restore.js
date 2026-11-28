// POST /api/restore { payment_id } -> { ok, sku } for a one-time product paid on another browser or after clearing data.
// The payment id is on the player's Razorpay receipt email. Consumables (aura packs) are not restored: they were spent.
// POST /api/restore { token } -> { ok, items: [{ sku, payment_id }] }: every one-time product linked to that online account.
'use strict';
const S = require('./_store'), O = require('./_online'), D = require('./_db');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return S.send(res, 405, { error: 'POST only' });
  if (!S.on()) return S.send(res, 503, { error: 'store off' });
  const b = S.body(req), id = b.payment_id;
  if (b.token !== undefined) return byAccount(res, b.token);
  if (typeof id !== 'string' || !/^pay_[A-Za-z0-9]{8,24}$/.test(id)) return S.send(res, 400, { ok: false, error: 'payment id looks like pay_XXXXXXXXXXXXXX' });
  try {
    const s = await S.settled(id);
    if (!s || S.P[s.sku].type === 'consumable') return S.send(res, 404, { ok: false, error: 'nothing to restore' });
    S.send(res, 200, { ok: true, sku: s.sku, payment_id: s.payment });
  } catch (e) { S.send(res, e.status === 400 ? 404 : 502, { ok: false, error: 'could not check the payment' }); }
};

async function byAccount(res, token) {
  if (typeof token !== 'string' || token.length > 100) return S.send(res, 401, { ok: false, error: 'not signed in' });
  try {
    const rows = await D.sql('select payment_id, sku from purchases u join players p on p.id = u.player_id where p.token_hash = $1 order by u.created_at limit 50', [O.hash(token)]), items = [];
    for (const r of rows.filter(r => S.P[r.sku] && S.P[r.sku].type !== 'consumable')) { const s = await S.settled(r.payment_id); if (s && S.P[s.sku].type !== 'consumable') items.push({ sku: s.sku, payment_id: s.payment }); } // re-checked: a refund stops restoring
    S.send(res, 200, { ok: true, items });
  } catch (e) { S.send(res, 502, { ok: false, error: 'could not check the payments' }); }
}
