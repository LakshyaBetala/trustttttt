# Level authoring guide (Trust Issues)

Everything a world author needs. Read fully before writing a world file.

## Files
- `www/levels/core.js` — `build(m => …)` map helper and `defineWorld(name, tagline, levels)`.
- `www/levels/wN.js` — one world = exactly 10 sublevels, one continuous run (death on sublevel 2+ restarts the world).
- `test/bots/wN.js` — `BOTS[N] = [fn × 10]`; each `fn(view, input, s)` is a scripted route proving the sublevel is beatable.
- `test/run.js --world N` — headless verification: runs every bot against **every variant** of every sublevel. Must print `n/n passed`.
- `test/levels.test.js` — structural checks (map size, one `P`, a portal, variant indexes).
- `www/game.js` — the engine. Read `resetAttempt`, `updatePlay`, `updateFx`, `checkHazards`, and the `G` object.

## Map
32 columns × 18 rows of 40px tiles. Pixel x of tile `tx` is `tx*40`. `build(m => …)` starts with solid borders at x=0, x=31 and a floor from row 13 down. Row 0 is open unless `m.ceiling()`.
Legend: `#` solid · `H` grippy wall (wall-jumpable; also solid) · `C` crumble (0.32s after stepping, returns after 3s) · `F` falling platform (0.32s after stepping, never returns); both render exactly like `#` concrete until stepped on, then sag, crack and shatter, so the narrator is the only tell · `]` / `[` conveyor belt (solid, carries you right / left at 110 px/s) · `S` spring · `^` floor spike (sits on the tile above a floor) · `v` ceiling spike (hangs from the tile above it) · `P` player start (needs solid under it) · `O` portal (first `O` in row-major order is index 0).
Helpers: `m.fill(x0,x1,y0,y1,c)`, `m.put(x,y,c)`, `m.pit(x0,x1)` (removes floor rows 13–17), `m.ceiling()`, `m.ledge(x0,x1,y)`, `m.spikes(x0,x1,y=12)`, `m.clear()`.

## Physics (120 Hz fixed step; the numbers that decide what is possible)
- Player 26×26 (`G.size(n)` shrinks/grows). Run speed 330 px/s (`G.speed(m)` multiplies). Ground accel reaches full speed in ~0.08s.
- Jump: 140px high (3.5 tiles; a ledge 3 tiles up is reachable, 4 is not). Full jump covers ~225px horizontally at run speed; releasing jump early cuts height (short hop ≈ 64px high, ~195px long at run speed). Coyote time 0.09s, input buffer 0.12s.
- Wall jump off `H`: 127px up, pushed 360 px/s away for 0.14s; repeated wall jumps climb any height. Wall slide caps fall speed at 140.
- Spring: launch 1250 → 325px high when jump is held; ~148px if released. Max fall 1100 px/s.
- Movers: `movers: [{x0, x1, y, w, speed, y1?}]` (tiles; w in tiles; speed px/s), player rides on top. Gravity flip `G.gravity(-1)` makes the ceiling the floor.

## Hazards (`hazards: [...]` on a sublevel/variant, or `G.hazard(spec)` at runtime; coordinates in tiles, fractional allowed)
- `{type:'ball', x, y, len, speed, amp?, r?}` wrecking ball: pendulum from pivot (x,y), rope `len` px, angle = amp(1.1)·sin(t·speed). Kill radius 26.
- `{type:'saw', x0, y0, x1, y1, speed, r?}` sawblade patrolling between two points (smooth back-and-forth). Kill radius 22.
- `{type:'cannon', x, y, dir(±1), every(1.5s), speed(420)}` fires bullets (radius 10) that die on solids. `G.shoot(x, y, vx, vy)` fires one manually.
- Also: `G.laser(speed, delay)` sweeping wall (negative speed = from the right), `G.riser(speed, delay)` rising acid, `G.crusher(cx)` falling block, `G.collapse(x0,x1,y0,y1)` removes tiles, `G.spikes(x0,x1,y)` pops spikes, `G.set(x0,x1,y,c)` writes tiles, `G.movePortal(i, tx, ty)`, `G.addPortal(tx, ty)`, `G.invert(true)` swaps left/right, `G.gravity(±1)`, `G.speed(m)`, `G.size(px)`, `G.dark(sec)` blackout except a glow around the player, `G.lag(sec)` freezes the picture (sim continues), `G.flipScreen(sec)` rotates the view 180°, `G.popup('ad'|'rate'|'battery', cx, wait)` drops a physical fake-popup block, `G.dropBubble(wait)` drops the narrator bubble, `G.dropHud(wait)` drops the aura counter as a crusher, `G.card(big, small)` big centered text, `G.say(text)` narrator line, `G.later(sec, fn)`.
- Portals: `fake: [i]` = touching kills ("FAKE!"); `troll: [i]` = touching plays the win fanfare and calls `onTroll(s, p, G)` instead of winning (use it to spawn the real portal elsewhere, add a laser, etc.).

## Sublevel object
```js
{ title, say, taunt?, map, movers?, hazards?, fake?, troll?,
  tick(s, p, G, dt)?, onJump(s, p, G)?, onTroll(s, p, G)?,
  variants: [ { say?, taunt?, map?, movers?, hazards?, fake?, troll?, tick?, onJump?, onTroll? }, ... ] }
```
`s` is per-attempt scratch state (reset on death). `G.mem` survives deaths within the sublevel. `p` (the view) has `cx, cy, tx, ty, onGround, vx, vy, wall (±1 when touching an H wall mid-air), riding, movers[{x,y,w,dir}], blocks[{x,w,top,st}]`. A variant is merged over the sublevel on every attempt (hash of run seed, sublevel, deaths), so the trap changes each death. `G.variant` tells scripts which one is active.

## Design rules (what makes a world ship)
1. Every sublevel: **2–3 variants** that change which trap fires / where, and at least one **surprise element** (hazard, prop, rule change) — never a plain platforming screen.
2. **A universal safe route must exist** across all variants: the bot plays one fixed route and must survive every variant. That is the skill the player learns; variants punish guessing, not knowledge.
3. Difficulty escalates within the world and across worlds (W2 < W3 < W4 < W5). Later worlds: faster hazards, tighter windows, combos (ball + laser, cannon + crumble, gravity flip + saw), sub 1 of each world is a breather.
4. Keep it fair: every death must be readable in a clip (a tell ≥0.25s, or the lie is the tell). No pixel-perfect windows under 8px. No softlocks: if the player can get stuck, something must kill them.
5. Copy: gen-Z, mild, no slurs or profanity, no real brands, nothing that mimics an OS dialog. Narrator lies ~60% of the time; the lie is the joke.
6. No external assets. Everything is drawn by the engine.

## Bot authoring
`BOTS[N][sub] = (v, i, s) => { … }` sets `i.l / i.r` (hold), `i.j` (jump held) and `i.jPressed = true` (press this frame). Helpers to copy from `test/bots/w1.js`: `hold`, `near`, `jumpAt(v, i, [x0,x1], …)` (press jump when on ground inside a window), `wallClimb(v, i, side)`. `s` is the same per-attempt scratch object the level's `tick` uses, so a bot can read flags the level sets (e.g. `s.t` after `onTroll`). Iterate with `node test/run.js --world N --only <globalIndex>` (globalIndex = (N−1)·10 + sub) to see the last positions before a failure.


Hazard `{ type: 'flag', x, y, line? }`: the fake checkpoint. Non-lethal. When the hero reaches it, it shouts CHECKPOINT!, then uproots and walks off screen (narrator says `line`). Creator code `f`.

Hazard `{ type: 'drop', x, y }`: an icicle hanging under tile (x, y). It drips when the hero is within 140 px, falls when the hero is within 70 px horizontally and below it, and shatters on the first solid tile. 0.6 s to fall 12 tiles: a steady runner clears it, a hesitater dies. Creator code `i`.

Hazard `{ type: 'cam', x, y, a0, a1, speed }`: a security camera under tile (x, y). Its red beam sweeps from angle a0 to a1 (radians from straight down, default ±0.8) with angle = a0 + (a1−a0)·(0.5+0.5·sin(t·speed)); the beam stops at the first solid tile; touching it kills. Deterministic from attempt start. Creator code `c`.

Hazard `{ type: 'npc', x, y }`: a harmless bystander standing on tile (x, y+1). Picks a random line per attempt and says it when the hero passes. Creator code `N`.

Worlds may have 10–14 sublevels (`sizeOf(w)`); flat indexes are cumulative (`startOf(w)`), so bots are indexed by `BOTS[world][sub]`.

## Multi-screen levels (v1.3)
`build(edit, cols, rows)` makes a bigger grid (up to 96×54); the camera follows the hero with a 60 px lead and clamps to the level. All hazard/zone coordinates stay in tiles. Legend additions: `~` lava (kills on overlap below its surface, `m.lava(x0, x1, y0?, y1?)`), `w` window platform (solid while lit: sin(t·2.2) > −0.2 with t = seconds since the attempt started, 2.9 s cycle, flickers before switching), `j` wings pickup (grants a double jump for the rest of the attempt; a level can also set `doubleJump: true` or call `G.doubleJump()`). Vertical movers: `movers: [{ x0, x1, y, y1, w, speed }]`. Bots see world coordinates, unchanged.
