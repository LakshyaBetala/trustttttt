# Google Play listing and release steps (v2.19)

Everything to paste into Play Console, the files to upload, and the order to do it in. The graphics are in `releases/store-v2.19/`.

## 1. Name

**App name in Play Console (30 characters max):** `Trust Issues: Trust Me Bro` (reasons in 1b).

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

> Trust Issues: Trust Me Bro

(26 characters.) The tail is the narrator talking: "source: trust me bro" is his whole personality, and the logo already carries a "trust me" sticker. Others in the same spirit, all within 30 characters:

| Title | Characters | The joke |
|---|---|---|
| Trust Issues: Who Hurt You? | 27 | The question people ask someone with trust issues. This game did. |
| Trust Issues: Still Trusting? | 29 | His own line after a death ("still trusting me?"). It speaks to the people who trust. |
| Trust Issues: Unlocked | 22 | "New fear unlocked": the game is where you get them. |
| Trust Issues: Bro Trusted | 25 | What chat types when you walk into the fake door. |

I did not check these five for an exact-title match on Play; search before you paste. None of them carries a search word, so the short description does that job ("platformer"). The title is only a text field in Play Console and can be changed at any time; it is not in the build.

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

## 3. Graphics (all in `releases/store-v2.19/`)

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

## 5. Ads: what the game does, and what AdMob decides

**Where ads can appear**

| Place | Kind | Rule in the game |
|---|---|---|
| SPONSOR SAVE on the restart screen | Rewarded (the player chooses it) | Once per world. Respawns on the same level. |
| Double aura after a world, and the other "watch" buttons | Rewarded | Only when tapped. |
| RESTART WORLD | Interstitial | From the third death in a world, about one restart in three, never in World 1, never on the day of install. |
| MAIN MENU on the restart screen | Interstitial | Never in World 1, never on the day of install. |
| Between worlds | Interstitial | After Worlds 2, 3 and 4. |

All interstitials share one timer: never two within 4 minutes, and never within 5 minutes of a rewarded ad. A "be right back" card shows for a second before each one, the game's audio is silent under it, and the NO ADS purchase removes all of them (rewarded ads stay, because the player asks for those).

**How long an ad is.** You do not set the length; AdMob picks the ad. What you can set is one switch per ad unit, "high-engagement ads" (on by default):

| Format | Switch off | Switch on (default) |
|---|---|---|
| Interstitial: the skip button appears after | up to 5 s | up to 12 s |
| Rewarded: the reward is given after | up to 30 s | up to 60 s |

My advice: turn the switch **off** for the interstitial unit (a rage game should let people skip after 5 seconds) and leave it **on** for the rewarded unit (they chose to watch, and longer ads pay more). An ad on every restart is not an option: AdMob's own rule is at most one interstitial per two user actions, never while playing, and never one straight after another.

**Testing ads on a real phone: yes, do it.** `trust-issues-v2.19.apk` already shows Google's test ads (they say "Test Ad"), so you can try every ad button safely. Once your real IDs are in, never tap your own real ads: add your phone as a test device first (AdMob > Settings > Test devices), or Google may suspend the account for invalid clicks.

## 6. Release steps, in order

### Step 1. AdMob (about 20 minutes)
1. Go to https://admob.google.com and sign in with the Google account that should receive the money. Accept the terms and fill in the payment country.
2. **Apps > Add app > Android.** "Is the app listed on a supported app store?" > **No** (you link it after publishing). Name it Trust Issues. AdMob now shows the **App ID**. It looks like `ca-app-pub-1234567890123456~1234567890` (with a `~`).
3. In that app: **Ad units > Add ad unit > Rewarded.** Name it "rewarded". Leave the reward settings as they are (the game decides the reward). Create it and copy the **ad unit ID**, which looks like `ca-app-pub-1234567890123456/1111111111` (with a `/`).
4. **Add ad unit > Interstitial.** Name it "interstitial". Turn "high-engagement ads" off for this one. Copy its ID.
5. **Privacy & messaging:** create and publish the **European regulations (GDPR)** message and the **US states** message. Without them, ads do not serve in Europe.
6. Put the three IDs into the project:
   - `android/app/src/main/res/values/strings.xml`: replace the value of `admob_app_id` with your App ID (the one with `~`).
   - `www/monetize.js`, line 10: `const REAL_IDS = { rewarded: 'your rewarded ID', interstitial: 'your interstitial ID' };`

   Or send me the three IDs and I will put them in and rebuild. They are not secrets (they ship inside every app).
7. After the app is live on Play: in AdMob, **Apps > your app > App settings > App store > Add**, and pick the Play listing. AdMob then reviews the app (a day or two) before full ad serving.
8. Later, when you have a website for the app: put an `app-ads.txt` file on it (AdMob shows you the one line to paste) and enter that website in the Play listing. Until then AdMob shows a warning, and some advertisers skip your app.

### Step 2. Build
In `game/`: `npm test`, then `npm run release`. The bundle appears at `android/app/build/outputs/bundle/release/app-release.aab`. The script prints a loud warning for as long as the sample ad IDs are still in place.

### Step 3. Your upload key (once, then keep it for the life of the app)
In PowerShell, in a folder **outside** the project (for example `C:\Users\laksh\keys`):
```
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```
It asks for a password (choose one and write it down) and your name and country (press Enter to skip the rest, then type `yes`). The result is one file, `upload-keystore.jks`. Back it up somewhere safe together with the password. If you lose it you must ask Google support to reset the upload key before you can update the app.

### Step 4. Sign the bundle
```
& "C:\Program Files\Android\Android Studio\jbr\bin\jarsigner.exe" -sigalg SHA256withRSA -digestalg SHA-256 -keystore C:\Users\laksh\keys\upload-keystore.jks C:\Users\laksh\devil_level\game\android\app\build\outputs\bundle\release\app-release.aab upload
```
It asks for the password and ends with "jar signed." That signed `app-release.aab` is the file you upload. You never upload the key itself: Play reads the key's certificate from the first bundle you upload and remembers it.

### Step 5. Play Console: create the app
1. https://play.google.com/console > **Create app.** Name: the title from section 1. Default language: English (United States). **Game. Free.** Tick the declarations.
2. **Dashboard > Set up your app:** work down the list. The answers are in section 4 (privacy policy URL, ads: yes, content rating form, target audience 13+, data safety, advertising ID).
3. **Grow > Store presence > Main store listing:** paste the text from section 2 and upload the graphics from section 3.

### Step 6. Products
**Monetize > Products > In-app products:** create the 15 products with the exact IDs in `STORE_COMPLIANCE.md`, set each to Active, and set prices from `../PRICING.md`. Play only lets you create products after a bundle with the billing permission has been uploaded, so if the page is locked, do step 7 first and come back. A product you skip stays hidden in the shop.

### Step 7. Closed test
1. **Testing > Closed testing > Create track.** Add your testers' Gmail addresses to an email list.
2. **Create new release.** The first time, Play offers **Play App Signing**: accept it (Google keeps the real signing key; yours is the upload key). Upload the signed `app-release.aab`, paste the "What's new" text, save, review, **Start rollout**.
3. Send the testers the opt-in link from the track's "Testers" tab. They install from Play like any app.
4. If your developer account is a personal one created after November 2023, you need **12 testers opted in for 14 days in a row** before Play lets you apply for production. Use the two weeks to play every world on real phones, try a purchase with a licence tester account (Settings > Licence testing) and watch the ads.

### Step 8. Production
**Production > Create new release > Add from library** (the tested bundle), then roll out to 20% first. Watch **Quality > Android vitals** (crashes) and the reviews for two days, then raise it to 100%. Google's first review of a new app usually takes a few days.

### For every later update
Raise `versionCode` and `versionName` in `android/app/build.gradle` (I do this in each build), run `npm run release`, sign with the same key, upload to closed testing, then promote.

## 7. Checked for this build, and not checked

Checked by machine: every level and variant beaten by a solver bot (220 runs), 200 random tower layouts climbed, every prop level beatable from a late start, the whole game rendered in a real browser with no errors (every level, every death, every story scene in all three narrators), every voice clip transcribed to confirm its words.

Not checked by anyone: play on a real phone, the tone of the voices, real ads, a real purchase, memory on a low-end phone. The closed test is where those get found.
