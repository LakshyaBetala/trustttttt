# Google Play listing and release steps (v2.18)

Everything to paste into Play Console, the files to upload, and the order to do it in. The graphics are in `releases/store-v2.18/`.

## 1. Name

**App name in Play Console (30 characters max):** `Trust Issues - Calm Platformer` (reasons in 1b).

### 1a. What the name check found (Google Play US, 12 Nov 2026)
"Trust Issues" is not unique. These are live:

| Title | Developer | Installs |
|---|---|---|
| Trust Issues: Rage Platformer | IMAP Games | 10+ |
| Trust Issues: Troll Platformer | Genzz | 10+ |
| Trust Issues 3D: Troll Game | Genzz | paid, 0+ |
| Trust Issues | Hsb Studios | 1+ |
| Momo: Trust Issues | Babar Ilyas | 1K+ |
| Trust Issues: Party Game | EmberLab | 50+ |

All are tiny, and Play does not require unique names, so this does not block publishing. It does mean:
- do not use "Rage Platformer" or "Troll Platformer" after the name (both exist as exact titles);
- a US trademark application for "TRUST ISSUES" (serial 99143625, filed April 2025) is pending. One source lists it for board and card games only, another adds game software. I did not check the USPTO record itself;
- search the name on Play again on the day you publish. New games in this genre appear weekly.

### 1b. The pick
I checked about 100 other names over four rounds (meme names, Level Devil style rhymes, therapy-speak phrases). The clean ones worth knowing: Cap Trap, Bro Thought, Aura Debt, Womp Womp, Toxic Trait, Anger Issues. None of them says what this game does to you as well as "Trust Issues", so the name stays.

**Use this as the app name in Play Console:**

> Trust Issues - Calm Platformer

(30 characters, no exact match on Play.) It works the way "Level Devil - NOT A Troll Game" does: a deadpan lie that also carries a search word, "platformer". Alternatives that are also free: "Trust Issues: The Door Is Real" (30), "Trust Issues - He Never Lies" (28), "Trust Issues - Unc Got Cooked" (29).

The name on the phone's home screen and inside the game stays "Trust Issues". To rename the game later, change `BRAND` in `www/game.js` (name and the two logo words), the `<title>` and `<h1>` in `www/index.html`, `app_name` in `android/app/src/main/res/values/strings.xml` and `appName` in `capacitor.config.json`.

**Lines for clips and captions** (from the name check; these are hooks, not store text):
- "my toxic trait is thinking that door is real."
- "bro thought the floor was a floor."
- "this game gave me trust issues."


## 2. Text

**Short description (80 max):**

> A calm, honest platformer. The narrator would never lie to you. Probably.

(73 characters. No capitals for emphasis, no "best", "free" or "#1": Play rejects those.)

**Full description:**

> A calm, honest platformer.
>
> A streamer has pulled you, a 31-year-old "unc", into his game, live, in front of his chat. He is very nice about it. He gives tips. The tips are true. The doors say EXIT and mean it. The floor is a floor.
>
> None of that is a lie. He said so himself.
>
> WHAT IS IN IT
> • 86 levels in 5 worlds. Each world is one run: die once and you are back at its first level. He calls this character development.
> • A tower in every world, up to 216 metres tall. Nothing in a tower kills you. You just fall. All the way down.
> • Completely safe props: buttons you must not press (or must), doors that run away, teleport pads, rolling balls, pistons on springs, and walls of spikes with exactly one gap.
> • A narrator who watches how you play and has something to say about it, in three voices: US, UK and India (English and Hinglish together). You can mute him. He will take it personally.
> • Aura. You lose 1 every time you die and earn it back by clearing levels. Yes, it can go below zero.
> • A Daily level, the same for everyone that day, and an endless Chaos run.
> • Skins for the unc. Some of them even help.
> • A level editor. Build a trap, beat it yourself, send the code to a friend.
> • A final boss. It is him.
>
> GOOD TO KNOW
> • Free to play, with ads (some are optional and give you a retry) and in-app purchases (aura, skins, remove ads).
> • The game itself plays offline. No account, no sign-up.
> • Cartoon stick-figure falls, no blood, some light teasing. For ages 13 and up.
>
> This is a peaceful game. Nobody has ever thrown a phone because of it. Trust me.

**What's new (first release):**

> First release. 86 levels, 5 worlds, 5 towers, one narrator who would never lie to you.

## 3. Graphics (all in `releases/store-v2.18/`)

| Play Console field | File | Size | Notes |
|---|---|---|---|
| App icon | `icon-512.png` | 512 x 512 PNG | The narrator's face. Play rounds the corners itself. |
| Feature graphic (the cover image) | `feature-1024x500.png` | 1024 x 500 PNG | Logo over the skyline. Shown at the top of the listing and in promotions. Required. |
| Phone screenshots | `01_title.png` to `08_tower.png` | 1920 x 1080 PNG, landscape | Play needs at least 2 and takes up to 8. Upload all eight in this order. |
| 7-inch and 10-inch tablet screenshots | the same eight files | | Optional. Uploading them marks the app as tablet-ready. |
| Video | none | | Optional. A 30-second phone recording of deaths works better than a trailer for this genre. |

The launcher icon and the splash inside the app are already built in (`android/app/src/main/res/mipmap-*`, `drawable*/splash.png`).

## 4. Store settings

| Setting | Answer |
|---|---|
| App or game | Game |
| Category | Arcade |
| Tags | Platformer, Arcade |
| Free or paid | Free |
| Contains ads | Yes |
| In-app purchases | Yes (the 15 products in `STORE_COMPLIANCE.md`) |
| Target audience | 13 and over (untick every group under 13) |
| Content rating (IARC form) | Violence: mild, cartoon. No blood, no gambling, no user-to-user chat, no location sharing. Expect Everyone 10+ or Teen. |
| Data safety | Use the answers in `STORE_COMPLIANCE.md` ("Data safety answers"): AdMob collects the advertising ID and diagnostics; purchases go through Play Billing. |
| Advertising ID declaration | Yes, used for advertising (AdMob). |
| Privacy policy | Host `PRIVACY.md` on a public page (GitHub Pages or Google Sites are free) and paste its URL. Play will not accept the listing without one. |
| Countries | All. India first if you want a quiet start. |

## 5. Release steps, in order

1. **AdMob.** Create the app in AdMob, then one rewarded and one interstitial ad unit. Put the app ID in `android/app/src/main/res/values/strings.xml` (`admob_app_id`) and the two unit IDs in `REAL_IDS` at the top of `www/monetize.js`. Until you do, the app shows Google's test ads and earns nothing. Publish the GDPR consent message in AdMob (Privacy & messaging).
2. **Build.** In `game/`: `npm test`, then `npm run release`. The bundle appears at `android/app/build/outputs/bundle/release/app-release.aab`. The release script prints a loud warning while sample ad IDs are still in place.
3. **Sign.** Make your upload key once and keep the file and its password safe (lose it and you must ask Google for a reset):
   ```
   keytool -genkeypair -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore upload-keystore.jks app-release.aab upload
   ```
   Never put the keystore in the git folder.
4. **Create the app** in Play Console with the package name `com.trustissues.app`. The package name can never be changed after the first upload; the app name can.
5. **Fill in "App content"** (section 4 above), then **Main store listing** (sections 2 and 3).
6. **Products.** Monetize > In-app products: create the 15 products with the exact IDs in `STORE_COMPLIANCE.md` and the prices in `../PRICING.md`. A product you skip stays hidden in the shop.
7. **Closed testing first.** Upload the signed bundle to a closed track and accept Play App Signing. Personal developer accounts created after November 2023 must keep 12 testers opted in for 14 days before production opens. Use those two weeks to play every world on a real phone.
8. **Production.** Promote the tested bundle, start at a 20% staged rollout, watch the crash rate in Android vitals for two days, then go to 100%.

## 6. Checked for this build, and not checked

Checked by machine: every level and variant beaten by a solver bot (220 runs), 200 random tower layouts climbed, every prop level beatable from a late start, the whole game rendered in a real browser with no errors (every level, every death, every story scene in all three narrators), every voice clip transcribed to confirm its words.

Not checked by anyone: play on a real phone, the tone of the voices, real ads, a real purchase, memory on a low-end phone. The closed test is where those get found.
