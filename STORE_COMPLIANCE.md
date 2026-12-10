# Store compliance & release checklist

Status key: ✅ done in this repo · ⏳ needs an account/device/Mac · ❌ not started.

## Architecture
- ✅ Plain web app (`www/`: canvas + vanilla JS) wrapped by Capacitor 8. `@capacitor/ios` is installed; on a Mac: `npx cap add ios && npx cap sync ios && npx cap open ios`.
- ✅ Monetization lives in `www/monetize.js` (`window.MONEY`). In a browser it simulates test ads and purchases; with the release flag and no native plugins it disables both. Web portals (Poki/CrazyGames/itch) get no real ads or billing.

## Monetization (Android)
| Piece | Plugin | Version | Native SDK |
|---|---|---|---|
| Ads + consent | `@capacitor-community/admob` | 8.3.0 | Google Mobile Ads 25.4.x, UMP 4.0.0 |
| In-app purchases | `cordova-plugin-purchase` (CdvPurchase) | 13.20.0 | Play Billing Library **9.0.0** (Play requires 8+ for new apps and updates after 1 Nov 2026) |

- **Ad formats:** rewarded (opt-in) and interstitial (skipped for `no_ads` owners). No banners.
- **Audience:** not child-directed (`tagForChildDirectedTreatment: false`), max ad content rating **T** (Teen).
- **Consent (UMP):** at every launch the app requests consent info and shows Google's consent form when status is REQUIRED. Ads are requested only when `canRequestAds` is true. Until consent is OBTAINED (or NOT_REQUIRED), requests carry `npa=1` (non-personalised). With consent, the Ads SDK reads the TCF string itself. When `privacyRequired()` is true, the game must show a "Privacy options" button that calls `MONEY.showPrivacyOptions()`. Create the GDPR message in AdMob > Privacy & messaging, or the form never shows.
- **Purchases:** granted only in the PURCHASED state, then consumed (packs) or acknowledged (unlocks). UPI purchases that sit PENDING are delivered when they complete, in-session or on a later launch. Owned unlocks are restored on every launch. There is no receipt server: grants are trusted on-device, which is fine for a single-player game.

### In-app products (Play Console > Monetize > In-app products, IDs must match exactly)
| Product ID | Type | Grants | India price |
|---|---|---|---|
| `aura_starter` | consumable | 690 aura (shown once, first 48 h) | ₹29 |
| `aura_670` | consumable | 670 aura | ₹67 |
| `aura_1800` | consumable | 1,800 aura | ₹169 |
| `aura_4690` | consumable | 4,690 aura | ₹420 |
| `skin_rizz` | non-consumable | Rizz | ₹49 |
| `skin_goat` | non-consumable | GOAT | ₹99 |
| `skin_menace` | non-consumable | Menace | ₹169 |
| `skins_bundle` | non-consumable | Rizz + GOAT + Menace | ₹269 |
| `deal_rizz` | non-consumable | Rizz + 670 aura (daily deal) | ₹69 |
| `deal_goat` | non-consumable | GOAT + 1,800 aura (daily deal) | ₹169 |
| `deal_menace` | non-consumable | Menace + 4,690 aura (daily deal) | ₹420 |
| `deal_aura` | consumable | 1,067 aura (daily deal, once a day) | ₹67 |
| `no_ads` | non-consumable | no interstitials + 200 aura | ₹99 |
| `supporter` | non-consumable | no interstitials + 670 aura + a narrator shout-out | ₹129 |
| `everything` | non-consumable | all worlds + every skin + no ads + shout-out + 10,670 aura | ₹1,067 |

Deals, skins, the bundle, Supporter and EVERYTHING show in the shop only once Play returns a price for them, so a product you skip just stays hidden. The four aura packs and NO ADS always show. Prices for every other country, and what happens when someone buys a skin they already own: ../PRICING.md.

Play has a single "in-app product" type. Consumable vs non-consumable is decided by the app (`MONEY.SKUS`), not the console.

## Recorded voices and sounds (ElevenLabs)
- The narrator, the unc, the death sounds and the stream reactions in `www/sfx` (files starting `n_`, `u_`, `d_`, `s_`, `v_`) were generated with ElevenLabs.
- **Licence, before release:** audio made on ElevenLabs' free plan is for non-commercial use and needs attribution. A game with ads and purchases is commercial, so the account must be on a paid plan (Starter or higher) that includes a commercial licence. Check which plan terms cover clips made earlier on the free plan; if they are not covered, regenerate them on the paid plan with `node --env-file=.env scripts/sounds.js <names>` (about 4,650 credits for all of them).
- The voices are stock ElevenLabs voices (Liam, Chris), not clones of real people.
- The API key lives in `game/.env` (git-ignored). It is only used by `scripts/sounds.js` on the dev machine and is never in the app.

## Google Play
| Requirement | Status | Note |
|---|---|---|
| Target API level | ✅ | compile/target SDK 36 (`android/variables.gradle`). |
| Permissions | ✅ | `INTERNET`, `VIBRATE`, plus merged from the SDKs: `com.android.vending.BILLING`, `com.google.android.gms.permission.AD_ID`, `ACCESS_NETWORK_STATE`, AdServices (ad ID, attribution, topics). |
| Contains ads | ⏳ | Declare **Yes** (App content > Ads). |
| Target audience | ⏳ | **13+** only (13–15, 16–17, 18+). Don't select any under-13 group, or the Families policy applies. Not "Designed for Families". |
| Data safety form | ⏳ | See below. |
| Privacy policy URL | ⏳ | Host `PRIVACY.md` (GitHub Pages / Vercel) and link it in the listing and the AdMob privacy message. |
| Advertising ID declaration | ⏳ | App content > Advertising ID: **Yes, used for advertising and analytics** (AdMob). |
| Deceptive behaviour / system UI mimicry | ✅ | In-level "ad", "rate us" and "battery" props are game cards with "not really / fake" copy, no OS look-alike, no outbound links. Real ads are only ever AdMob's full-screen formats. |
| Content rating (IARC) | ⏳ | Cartoon stick-figure "pop", no blood, no gambling (fixed-price items, no loot boxes). Answer "Yes" to ads and in-app purchases. |
| New personal developer accounts | ⏳ | Closed test with 12 testers for 14 continuous days before production access. |
| Icon / splash / screenshots / feature graphic | ⏳ | `assets/icon.png`, `assets/splash.png`; `npx @capacitor/assets generate --android` after changes. |
| Landscape only | ✅ | `android:screenOrientation="sensorLandscape"`. |

### Data safety answers
- **Data collected and shared:** yes, by the Google Mobile Ads SDK (AdMob), shared with Google for **advertising, analytics and fraud prevention**:
  - Device or other IDs: Android advertising ID, app set ID.
  - App activity: app interactions (launches, taps, ad views).
  - App info and performance: diagnostics (launch time, hang rate, energy use).
  - Location: approximate, derived from the IP address.
- **Collected by us (v2.59+, optional online features):** Personal info > **Name** (the username a player picks, shown on leaderboards; optional). App info > **User IDs** (a random player record ID and, if they sign in, their Google account ID; never email or real name). App activity > **Other user-generated content / game progress** (cloud save, scores). Purpose: **App functionality** (accounts, leaderboards, cloud save) and **Fraud prevention**. Not shared. Optional: yes.
- **Encrypted in transit:** yes (TLS). **Deletion:** in-game Online > Account > Delete my account, or playtrustissues.com/account/delete (record, scores, cloud save and Google link removed). Users reset or delete their ad ID in Android settings.
- **Purchases:** Google Play handles payment. The app keeps only order IDs, locally, to avoid double grants, and sends nothing to us, so there is no Financial info declaration.
- **Game save:** on the device; a copy goes to our server only when the player has an account (cloud save).

## Apple App Store (later)
| Requirement | Status | Note |
|---|---|---|
| Xcode project | ⏳ | `npx cap add ios` on macOS. Both plugins support iOS; `monetize.js` currently targets Google Play only. |
| 3.1.1 IAP | ⏳ | StoreKit through the same plugin; add a Restore Purchases button. |
| App Privacy label / ATT | ⏳ | AdMob needs an ATT prompt (or a UMP IDFA message) and a "Data used to track you" label. |
| Age rating / orientation / account | ⏳ | Answer the questionnaire with ads + IAP; landscape only; $99/yr developer account. |

## Release checklist
1. **Replace the sample AdMob IDs.** `npm run release` warns loudly while they are in place:
   - App ID: `android/app/src/main/res/values/strings.xml` > `admob_app_id` (format `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`).
   - Ad unit IDs: `www/monetize.js` > `REAL_IDS = { rewarded: '…', interstitial: '…' }` (format `ca-app-pub-…/…`). These are used only in the release build.
   - Never click your own live ads. Register test devices in AdMob instead.
2. Create the six in-app products above (Play Console > Monetize). They activate only after an app with the BILLING permission is uploaded to a test track. Add license testers (Setup > License testing) to buy without being charged.
3. AdMob: create the app and two ad units (Rewarded, Interstitial). Publish a GDPR message in Privacy & messaging. Link the app to the Play listing after it goes live, and add `app-ads.txt` on the developer website.
4. Fill in Ads = Yes, Target audience 13+, Data safety, Advertising ID and Content rating as above. Update the privacy policy URL.
5. Test-only code is stripped automatically: `npm run release` sets `window.__TI_RELEASE = true` for the store bundle only (no promo codes, no CODE button, real ad IDs via `MONEY.init({ release: true })`).
6. `android/app/build.gradle`: bump `versionCode` / `versionName` per upload.
7. Signing: an upload keystore kept out of git, `signingConfigs.release` reading from `~/.gradle/gradle.properties`, Play App Signing on first upload. `npm run release` builds the AAB. Sign it with the upload key.
8. Building needs **JDK 21**. If `JAVA_HOME` points at an older JDK, use Android Studio's bundled JBR (`C:\Program Files\Android\Android Studio\jbr`).
9. Device pass on a real phone: consent form (use a VPN to the EU or UMP debug geography), a rewarded ad to completion and one closed early, an interstitial, a license-tester purchase of a consumable and of `no_ads`, then reinstall and check that `no_ads`, a skin and `everything` restore (skins and no ads back, no aura paid twice).
10. Closed test: 12 testers × 14 days for a new personal account, then production.

## Level links (share a friend's level as a link)
`trustissues://play?c=TI1.…` already opens the app on Android. To make normal **https** links open the app (and play in the browser when it isn't installed):
1. Host the web build (`npm run web`, unzip) on a site you control, e.g. Cloudflare Pages or GitHub Pages, so that `https://<host>/play/` serves `index.html`.
2. Set the host in **two** places: `LINK_HOST` in `www/game.js` and `linkHost` in `android/app/build.gradle`.
3. Put `https://<host>/.well-known/assetlinks.json` online, containing the **SHA-256 of your Play App Signing key** (Play Console > App integrity) for `com.playtrustissues.game`:
```json
[{ "relation": ["delegate_permission/common.handle_all_urls"],
   "target": { "namespace": "android_app", "package_name": "com.playtrustissues.game", "sha256_cert_fingerprints": ["<SHA-256 from Play Console>"] } }]
```
Until then the share text carries the level code (FRIEND'S CODE on the title screen).
