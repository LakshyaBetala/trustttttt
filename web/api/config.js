// GET /api/config -> is the store on, the public key id, and every product's price in both currencies.
'use strict';
const S = require('./_store');
module.exports = (req, res) => {
  if (!S.on()) return S.send(res, 200, { store: false });
  const e = S.env(), products = {};
  for (const k in S.P) products[k] = { inr: S.P[k].inr, usd: S.P[k].usd, type: S.P[k].type };
  S.send(res, 200, { store: true, key: e.key, intl: e.intl, products });
};
