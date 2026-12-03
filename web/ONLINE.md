# Online layer: accounts, leaderboards, Hall of Shame

Optional. The game plays forever offline; `www/online.js` (`window.ONLINE`) queues everything in localStorage
(key `trustissues_online`, outside the `ti_` save so the SAVE_VER wipe never signs anyone out) and sends it when it can.
Server: Vercel functions in `web/api` (copied to `dist/site/api` by `npm run site`), Neon Postgres over its HTTP SQL
endpoint (`_db.js`, plain `fetch`, no npm dependencies, every query parameterised).

## Env vars
| var | what |
|---|---|
| `DATABASE_URL` | Neon connection string (set by the Vercel ↔ Neon integration). The SQL endpoint is `https://<its host>/sql`. |
| `ONLINE_VERSIONS` | optional, e.g. `2.36,2.37`: scores from any other game version get 426 "update the game". Unset = any well-formed version. |
| `RAZORPAY_*` | unchanged, see `_store.js`. |

## Endpoints
All JSON. Errors: `{ ok: false, error }` with 400 (bad input), 401 (unknown token), 403 (wrong name/code), 409 (name taken /
already named), 426 (version), 429 (rate limit), 5xx. CORS is answered for `https://localhost`, `capacitor://localhost`,
`http://localhost` (the Capacitor WebViews) and the site itself.

| call | body / query | returns |
|---|---|---|
| `POST /api/player` `hello` | `{ token?, platform }` | `{ token? , name, deaths }`; a new anonymous player when the token is missing/unknown |
| `POST /api/player` `claim` | `{ token, name }` | `{ name }`; signed-in players only (v2.61: sign-in is Google or an email code, no recovery codes; see the comment at the top of player.js) |
| `POST /api/player` `login` | `{ name, code }` | `{ token, name, deaths }`; new device token, the previous device is signed out |
| `POST /api/player` `recode` | `{ token }` | `{ code }`; the old code stops working |
| `POST /api/player` `delete` (or `DELETE /api/player`) | `{ token }` or `{ name, code }` | `{ ok }`; hard delete |
| `POST /api/score` | `{ token, v, worlds:[{world,deaths,ms}], dailies:[{date,deaths,ms}], deaths }` | `{ deaths: accepted, total, rejected:[reason] }` |
| `GET /api/board` | `b=w1..w5&by=deaths\|time`, `b=daily&date=YYYY-MM-DD`, `b=shame`; `&me=<name>` | `{ top:[{rank,name,deaths,ms}] (50), me }` cached `s-maxage=30, stale-while-revalidate=120` |
| `POST /api/verify` | + optional `token` | links the purchase to the player |
| `POST /api/restore` | `{ token }` (new) or `{ payment_id }` (as before) | `{ items:[{sku,payment_id}] }`: every one-time product on the account, each re-checked with Razorpay |

`me` on the boards is a name, not a token: names are public, and it keeps every board URL cacheable.
Only named, unbanned players appear on boards. Ranks use SQL `rank()` (ties share a rank).

## Schema (`_db.js`, created on first use or `node web/api/_db.js`)
- `players`: `id uuid`, `name` (unique on `lower(name)`), `token_hash` (sha256 of the 256-bit device token), `recovery_hash`
  (sha256 of the code), `platform`, `banned`, `deaths` (lifetime, only goes up), `created_at`, `last_seen`.
- `world_bests (player_id, world)`: `best_deaths` + `best_deaths_ms` (the fewest-deaths run), `best_ms` + `best_ms_deaths`
  (the fastest run), `version`, `at`. Cascades on player delete.
- `daily_bests (player_id, day)`: `deaths`, `ms` (fewest deaths, then time). Cascades.
- `purchases (payment_id)`: `sku`, `player_id` (ON DELETE SET NULL: deleting an account keeps only payment id, product, date).
- `rate (key)`: fixed-window counters (`s:<id>`, `d:<id>`, `claim:<id>`, `login:<name>`, `loginip:<sha256 ip>`, `new:<sha256 ip>`),
  rows older than a day swept opportunistically.

## Names
3–16 of `A–Z a–z 0–9 _`, case kept for display, unique ignoring case. Reserved: admin, narrator, narr8r, support, unc,
trustissues, official, staff, dev… Blocklist (`_online.js`): stems matched inside the name after folding leet (0→o 1→i 3→e
4→a 5→s 7→t 8→b) and dropping `_` (fuck, shit, slurs, Hindi/Hinglish abuse…); short words that hide inside innocent ones
(ass, rape, dick, cock, pedo…) only when they are the whole name. Extend the two lists; `test/online.test.js` holds the
names that must stay allowed (grape, torpedo, peacock, assassin).

## Anti-cheat (server side, `_online.js` + `score.js`)
- Every number must be an integer in range: world 1–5, deaths 0–100 000, time ≤ 6 h; Daily date within a day of UTC today.
- **Time floor per world**: `[15,16,17,18,20]` levels × 2 s = 30 / 32 / 34 / 36 / 40 s (Daily: 4 s). Deliberately low:
  far under what the solver bots need, so no real run is refused. Tighten it from the bots' fastest frame counts later.
- Lifetime deaths: positive deltas only, ≤ 1000 per call, ≤ 120 accepted per player per minute (the client keeps the rest
  and sends it next minute), so the Hall of Shame cannot be pumped.
- Rate limits: 20 score calls / player / minute; 30 new players / IP / hour; claims 20 / player / hour; failed log-ins
  8 / name / hour and 30 / IP / hour (deletion by name + code counts the same).
- Version allowlist: `ONLINE_VERSIONS`.
- `banned = true` (set by hand in the Neon console: `update players set banned = true where lower(name) = '…'`) hides the
  player from every board; their submissions are still accepted, so they cannot tell.
- Bests only ever improve (`least()` in the upsert); a replayed old submission changes nothing.

### Later: full replay verification (design only)
Campaign levels are deterministic (same every play) and the game already runs headless in node (`test/load.js`, the bots).
So a clear can be proven instead of trusted: the client records its input stream per level (frame number + pressed keys,
run-length encoded: a few hundred bytes per level), sends it with the world clear, and the server, or a queue worker if a
replay is too slow for a function, loads the same game build in the headless harness, feeds the inputs frame by frame and
checks that the exit is reached, with the deaths and frame count matching the claimed deaths and ms. Needs: a fixed
timestep in the sim (frame count, not wall clock), the Daily's seed taken from the date, the game version pinned per
replay (keep old builds addressable), and only the top N of each board verified, so the cost stays small. A failed replay
sets `banned`.

## Other sign-in methods later (design only)
The recovery code stays as the fallback; platform accounts become extra keys on the same `players` row:
- table `player_logins (provider text, subject text, player_id uuid references players on delete cascade, primary key (provider, subject))`.
- **Google Play Games Services (Android)**: the app gets a server auth code from PGS sign-in, `POST /api/player { action:'link', provider:'pgs', authCode }`;
  the server exchanges it with Google (OAuth client secret in env) for the player's stable PGS `playerId` and stores it.
  On a new phone, the same `link` call with no token finds the row and returns a fresh device token: no code needed.
- **Game Center (iOS)**: `generateIdentityVerificationSignature` gives publicKeyUrl, signature, salt, timestamp; the server
  fetches Apple's public key, verifies the signature over `teamPlayerID + bundleId + timestamp + salt`, and stores
  `teamPlayerID` as the subject.
- **Sign in with Apple**: verify the identity token (JWT) against Apple's JWKS, audience = the app's bundle id, subject = `sub`.
  No email is stored even if Apple sends one.
- Linking needs an existing token (attach to the current player); conflicts (subject already on another row) ask the
  player which account to keep. Deleting the player cascades the logins.
