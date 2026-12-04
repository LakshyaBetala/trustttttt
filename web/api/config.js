// GET /api/config -> the Google sign-in client id (public), is the store on, its public key id, and every product's price in both currencies.
'use strict';
const S = require('./_store'), { GOOGLE_ID, mailOn, route } = require('./_online');
module.exports = route(async (req, res) => { // route(): CORS for the app's WebView, which reads this to show its sign-in buttons
  const google = GOOGLE_ID, email = mailOn();
  if (!S.on()) return S.send(res, 200, { store: false, google, email });
  const e = S.env(), products = {};
  for (const k in S.P) products[k] = { inr: S.P[k].inr, usd: S.P[k].usd, type: S.P[k].type };
  S.send(res, 200, { store: true, key: e.key, intl: e.intl, products, google, email });
});
