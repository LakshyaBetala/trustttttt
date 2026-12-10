# playtrustissues.com: how it is hosted

Live on **Vercel**, project `playtrustissues` (https://playtrustissues.vercel.app; the domain is attached and verified, and
goes live when GoDaddy's DNS points at Vercel, see `../../RELEASE-CHECKLIST.md` step 1).

`npm run site` builds `dist/site`: the landing page, /privacy, /press, the playable game at /play (the `--site` web build:
webmoney.js for AdSense H5 ads and the Razorpay store), the store's functions at /api (from `web/api`), the Android app-link
file, robots, sitemap, a 404, and `vercel.json` (headers). `web/.vercel` keeps the link to the Vercel project.

## Updates
From `game/`: `npm run site`, then inside `dist/site`: `npx vercel deploy --prod`.

## Before the old Cloudflare plan (kept in case you move off Vercel Hobby)
## First time (about 15 minutes)
1. **Cloudflare account** (free): sign up at dash.cloudflare.com.
2. **Move the domain's DNS to Cloudflare**: Add a site > playtrustissues.com > Free plan. Cloudflare shows two nameservers;
   paste them at the registrar where you bought the domain (Domain > Nameservers > Custom). Takes minutes to a few hours.
3. **Upload the site**: from `game/`, run `npx wrangler pages deploy dist/site --project-name trust-issues`
   (the first run opens a browser to log in). Or in the dashboard: Workers & Pages > Create > Pages > Upload assets > drag `dist/site`.
4. **Custom domain**: Pages project > Custom domains > add `playtrustissues.com` and `www.playtrustissues.com`.
5. **Email**: Email > Email Routing > enable, then route `support@playtrustissues.com` to your own inbox. It is the contact on
   the privacy policy, the press kit and the creator button, so it must work before you share the site.

## Updates
`npm run site` then `npx wrangler pages deploy dist/site --project-name trust-issues`.

## Still to fill in
- **app-ads.txt** (AdMob earns less without it): once AdMob gives you a publisher ID, create `site/app-ads.txt` with one line
  `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` (your ID), and set playtrustissues.com as the developer website in Play Console.
- **App links from the Play Store build**: `.well-known/assetlinks.json` holds the debug key only (test APKs). Add the
  "App signing key certificate" SHA-256 from Play Console > Setup > App integrity to the same list.
- **Google Play button**: when the listing is public, swap "Android app coming soon" on the home page for the store link
  (https://play.google.com/store/apps/details?id=com.playtrustissues.game).
- **Privacy policy URL** in Play Console and in the AdMob privacy message: https://playtrustissues.com/privacy/
