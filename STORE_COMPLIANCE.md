# Store compliance & iOS-readiness checklist

Scope: what is already true of this build, and what is still needed before a Play Store / App Store submission.
Status key: ✅ done in this repo · ⏳ needs an account/device/Mac · ❌ not started.

## Architecture (why iOS is cheap later)
- ✅ Plain web app (`www/`: canvas + vanilla JS, no engine, no native code) wrapped by Capacitor. `@capacitor/ios` is installed; on a Mac: `npx cap add ios && npx cap sync ios && npx cap open ios`.
- ✅ No platform-specific APIs used. Audio is unlocked on first touch (required by iOS Safari/WKWebView). `viewport-fit=cover` + `touch-action: none` handle notches and scroll hijack.
- ✅ Same `www/` ships to web portals (Poki/CrazyGames/itch) unchanged.

## Google Play
| Requirement | Status | Note |
|---|---|---|
| Target API level (34+ for new apps in 2026) | ✅ | Capacitor 7 Android template targets current SDK (`android/variables.gradle`). |
| Permissions minimal | ✅ | Only `INTERNET` (Capacitor default; no network calls are made). |
| Data safety form | ⏳ | Declare "No data collected, no data shared". True for this build (local storage only). |
| Privacy policy URL | ⏳ | Host `PRIVACY.md` (GitHub Pages / Vercel) and link it in the listing. |
| Deceptive behaviour / system UI mimicry | ✅ | In-level "ad", "rate us" and "battery" props are styled as game cards with explicit "not really / fake" copy, no OS look-alike, no outbound links, no real ratings prompt. |
| Monetization: IAP must use Play Billing | ⏳ | The "+500 AURA" button is a stub that shows a toast. Wire `@capacitor-community/in-app-purchases` (or RevenueCat) before enabling; never a custom payment flow. |
| Ads | ❌ | None included. If adding rewarded ads, use AdMob via `@capacitor-community/admob` and update Data safety. |
| Content rating questionnaire | ⏳ | Cartoon violence: none (player "pops" into particles). No gore, no gambling (skins are fixed-price, no loot boxes). Expect "Everyone / PEGI 3". |
| Families policy | n/a | Don't opt into "Designed for Families" (gen-Z tone); keep rating honest. |
| New personal developer accounts | ⏳ | Closed test with 12 testers for 14 continuous days before production access. |
| App signing | ⏳ | Debug APK only so far. Production needs an upload key + Play App Signing, build `bundleRelease` (AAB). |
| Icon / splash / screenshots / feature graphic | ❌ | Capacitor defaults still in place. Use `@capacitor/assets` with a 1024×1024 icon. |
| Landscape only | ✅ | `android:screenOrientation="sensorLandscape"` + fullscreen theme. |

## Apple App Store
| Requirement | Status | Note |
|---|---|---|
| Xcode project | ⏳ | `npx cap add ios` on macOS (Xcode 16+). |
| Guideline 4.2 minimum functionality (not "just a website") | ✅ | Native-feeling fullscreen game, offline, haptics via `navigator.vibrate` (Android) — add `@capacitor/haptics` for iOS. |
| Guideline 3.1.1 IAP | ⏳ | Same as Play: route "+500 AURA" through StoreKit via the IAP plugin; no external payment links. |
| Guideline 5.1.1 privacy / App Privacy "nutrition label" | ⏳ | "Data not collected". Privacy manifest not required (no required-reason APIs used). |
| Guideline 2.3 accurate metadata / no fake system alerts | ✅ | Same prop styling as above. Keep screenshots honest. |
| Guideline 1.1 objectionable content | ✅ | Taunts are mild ("skill issue", "cooked"); no slurs. Keep it that way in future copy. |
| Age rating | ⏳ | 4+ / 9+ (mild cartoon). |
| Orientation lock | ⏳ | In Xcode: landscape only (`UISupportedInterfaceOrientations`). |
| Apple developer account | ⏳ | $99/yr. |

## Both stores: things to do before submitting
1. Replace the IAP stub with a real billing plugin, add a restore-purchases button (Apple requires it), and a product `aura_500`.
2. Generate icons/splash (`npx @capacitor/assets generate`).
3. Host the privacy policy and put the URL in both listings.
4. Keep a `CHANGELOG` of copy changes: every taunt/prop string is reviewable at store submission.

## Release checklist (v1.4, 2026-11-07)
1. `android/app/build.gradle`: bump `versionCode` (currently 1) and `versionName` ("1.0") per upload; Play rejects a reused versionCode.
2. Create an upload keystore (`keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`), keep it OUT of git, add a `signingConfigs.release` block reading credentials from `~/.gradle/gradle.properties`, then `./gradlew bundleRelease` → `app/build/outputs/bundle/release/app-release.aab`. Enrol in Play App Signing on first upload.
3. Test-only code is stripped automatically by `npm run release` (it sets `window.__TI_RELEASE = true` for the store bundle only: no promo codes, no CODE button, no BUY AURA / NO ADS until billing and ads are wired; debug builds keep them for testing). Previously manual: `PROMO` (codes `rizz12345` +500 aura, `rizzler12345` +2000 aura, `worldall12345` unlocks every world) and the CODE button in the shop (game.js); `?level=` is already http-only. Keep `window.__ti` (harmless) or strip it.
4. Monetization: aura packs and "NO ADS · ₹49" are stubs that toast. Either hide both buttons for the first release or wire Play Billing (`@capacitor-community/in-app-purchases`) with products `aura_100`, `aura_300`, `aura_1000`, `no_ads` and a Restore button.
5. Ads: none shipped. `showInterstitial()` is the hook; if AdMob is added, update the Data safety form (ads SDK collects device identifiers) and the privacy policy.
6. Data safety: "No data collected or shared" is true today (localStorage only, no network).
7. Assets: `assets/icon.png` (narrator) and `assets/splash.png` are generated; run `npx @capacitor/assets generate --android` after any icon change. Capture 8 landscape screenshots (title, W2 gym, W4 lava zig-zag, death stamp, shop, creator, trophies, Daily share) + a 1024×500 feature graphic.
8. Content rating: cartoon stick-figure "pop", no blood; narrator copy audited PG (2026-11-07). Expect Everyone / PEGI 3.
9. Closed test: 12 testers × 14 days for a new personal account, then production.
10. Device pass on a real phone: audio (first-tap unlock), haptics, immersive bars, touch pads, a full World 1 run.
