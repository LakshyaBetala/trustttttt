# Trust Issues: Trust Me Bro — launch checklist

Status as of 10 Dec 2026, v2.65. **[DONE]** = finished and checked. **[YOU]** = needs your click: a legal agreement, money, an ID check or a signing key.

## 1. Website (playtrustissues.com)

- **[DONE] Site and game.** All pages and the web game are live. No missing images or files. No JavaScript errors on desktop or phone.
- **[DONE] Saving your progress.**
  - Everything is saved on the device: levels unlocked and cleared, aura, owned skins, settings. All of these are `ti_*` keys in the browser.
  - When the player is signed in, the whole save is copied to the server (`players.save_data`). Signing in on another phone or browser loads it back.
- **[DONE] Leaderboards.** Tabs: OVERALL, **AURA** (new), W1–W5, DAILY, HALL OF SHAME.
  - AURA = aura in the bank + the shop price of every skin owned. It is worked out on the server each time the cloud save runs.
  - The phone layout is redone: tabs fit, column labels, medals for the top 3, your own row highlighted.
- **[DONE] Google sign-in.**
  - The sign-in screen (OAuth consent) is now **In production**. Before, it was in "Testing" with 0 test users, so Google sign-in failed for everyone.
  - Home, privacy and terms links are set.
  - No logo on the sign-in screen on purpose: adding one triggers Google's verification review.
- **[YOU] Ads on the website (AdSense).**
  - The AdSense account exists (`pub-4832113848405210`) but has no website added.
  - Steps:
    1. In AdSense, open Sites and add playtrustissues.com.
    2. Agree to the terms.
    3. Request review.
  - ads.txt and the AdSense tag are already on the site. Approval usually takes from a few days to 2 weeks.
- **[YOU] Search Console.**
  - Add playtrustissues.com as a "Domain" property and verify it with a DNS TXT record (GoDaddy or Vercel DNS).
  - Then submit https://playtrustissues.com/sitemap.xml.
- **[YOU] Payments on the website.** Razorpay refused gaming. Options:
  - **Xsolla Web Shop (recommended):**
    - Built for game stores. It is the "merchant of record", so it handles card, UPI and PayPal payments, tax and refunds in every country, and pays you out in India.
    - Sign-up needs your PAN, bank account and address. Only you can enter those.
    - Once you have a project ID and API key, I will connect them to `web/api/order.js` and `verify.js`. The server already checks orders and refuses forged payments.
  - **Paddle or Lemon Squeezy** (also merchants of record): possible, but both are stricter about in-game currency.
  - **Stripe India:** invite-only for this kind of business.
  - Until then, web buying shows "coming soon". Players can still unlock everything by playing.

## 2. Android (Google Play)

- **[DONE] Play developer account.** Almmatix (personal account, identity verified), logged in as lakshbeta2006.
- **[DONE] App and store assets** in `releases/store-v2.65/`:
  - `feature-1024x500.png` (new art);
  - `icon-512.png`;
  - 8 captioned 1920×1080 screenshots, `01_…` to `08_…`, made from real gameplay;
  - the store text is in `STORE_LISTING.md`.
- **[YOU] Create the app in Play Console.**
  - I filled in the form: name "Trust Issues: Trust Me Bro", package `com.playtrustissues.game`, Game, Free.
  - The final step means accepting Google's Play App Signing terms and the US export declaration. Those are legal agreements in your name, so you click them.
  - Path: Play Console → Create app → tick the 3 declarations → Create app.
- **[YOU] Upload key.** Android Studio → Build → Generate Signed Bundle → create a new key store.
  - Keep the .jks file and its password safe forever. Lose them and you can never update the app.
  - Then run `npm run release` in `game/` and sign the AAB, or build the signed bundle straight from Android Studio.
- **[YOU] AdMob (ads in the app).**
  - The account shows "Your account wasn't approved". Tick "I confirm I've read the AdMob Program Policies" and Resubmit.
  - Once it's approved, add the app in AdMob and create 2 ad units: Rewarded and Interstitial.
  - Paste the App ID into `android/app/src/main/res/values/strings.xml` (`admob_app_id`) and the 2 unit IDs into `www/monetize.js` (`REAL_IDS`), or send them to me.
  - Until then the app shows Google's test ads only.
- **[YOU] Closed test (required for new personal accounts).**
  - At least 12 testers must stay opted in for 14 days before you can apply for production.
  - Create a closed test track, add testers' Gmail addresses (friends, a Google Group), and share the opt-in link.
- **[YOU] In-app products.** Monetize → Products → In-app products. Create these IDs with these India prices:
  - aura_120 ₹35
  - aura_550 ₹145
  - aura_1500 ₹359
  - aura_5000 ₹1079
  - starter_pack ₹35
  - deal_rizz ₹59
  - deal_ghost ₹95
  - deal_goat ₹119
  - deal_menace ₹199
  - deal_aura ₹59
  - no_ads ₹155
  - A merchant (payments) profile is needed first. That means bank details, so it's yours to set up.
- **[YOU] App content forms.** Policy → App content:
  - Privacy policy: https://playtrustissues.com/privacy/
  - Ads: Yes.
  - Content rating questionnaire: cartoon violence (stick figure deaths), no gambling, has in-app purchases.
  - Target audience: 13+ (avoids the kids policy).
  - Data safety:
    - collects email (optional sign-in), game progress and purchase history;
    - device or other IDs for ads (AdMob);
    - encrypted in transit;
    - users can request deletion at playtrustissues.com/account/delete.
- **[YOU → me] App link fingerprint.** After the first upload, copy the "App signing key certificate" SHA-256 from Play Console → App integrity and send it to me. I will add it to `site/.well-known/assetlinks.json` so level links open the app.

## 3. iPhone (App Store)

- Needs:
  - a Mac with Xcode (or a cloud Mac such as MacinCloud or Codemagic);
  - an Apple Developer account ($99 a year, your ID).
- Steps:
  1. `npx cap add ios`, then open it in Xcode.
  2. Set the bundle ID (com.playtrustissues.game) and signing.
  3. Add StoreKit purchases (cordova-plugin-purchase already supports iOS) and AdMob iOS IDs.
  4. Archive and upload to TestFlight, then submit.
- Apple also requires "Sign in with Apple" if you offer Google sign-in inside the app.
- Until then, iPhone players can play at playtrustissues.com/play in Safari.

## 4. Other places to launch (free)

- **Poki** (biggest web-games portal; read `launch-marketing`): send the web build at developers.poki.com. Poki wants web exclusivity, so decide before pushing the site hard.
- **CrazyGames, itch.io, Newgrounds:** upload the web build zip from `releases/trust-issues-web-*.zip`.
- **Indus Appstore (India) and Samsung Galaxy Store:** the same AAB/APK, free developer accounts.
