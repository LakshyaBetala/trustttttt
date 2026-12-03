# playtrustissues.com: design (v2.60 redesign)

## Brief
Home page for "Trust Issues: Trust Me Bro", a free troll rage platformer. Audience: gen-Z players in India and abroad, streamers. Job: get them to press Play (web) or install the app. Stack: the existing static site (HTML/CSS/vanilla JS on Vercel); a framework would add nothing.

## Concepts considered
| | Concept | Anchor | Orig | Fit | Feas | Portable (low=good) |
|---|---|---|---|---|---|---|
| A | **The page is a run**: you scroll through the game's five painted worlds; the header is the game's HUD (world, deaths); the narrator lies to you on a full-bleed stage built from real game art | the game's HUD, worlds and the lying narrator | 4 | 5 | 4 | 1 |
| B | Evidence board of unc's deaths (case files, red string) | unc dies a lot | 3 | 3 | 4 | 3 |
| C | Every section floor is fake: sections drop as you scroll | fake floors | 4 | 4 | 2 | 2 |

Picked **A**: only this game has this narrator, these worlds and this HUD; C's trapdoor lives on inside A's stage.

## Concept card
- Idea: the website is a run of the game. The host lies, you trust him, unc dies, the HUD counts it.
- Metaphor: the game's own screen: painted worlds, ground tiles, the facecam, the HUD.
- Signature: the stage. A full-bleed painted world, the narrator's real facecam, his tip typed huge; TRUST HIM walks unc into it (fake floor, door with teeth, the host is the boss); DON'T gets him sawed anyway. Stamp, shake, the header's skull count goes up.
- Emotion: being trolled and laughing about it.
- Motion verb: drop like a fake floor: things land from above with a hard stop; what's gone falls away.
- Screenshot: the stage mid-death: unc falling through the gap, red FELL stamp, facecam grinning.

## System
- Palette: night #0e0a1c (ground), cream #f4f1ea (ink), muted #bdb5cf, line rgba(244,241,234,.13), hazard #f2c400 (accent), trap #e0312f (death/curtain).
- Type: Bebas Neue (display, uppercase, ink stroke on art), Barlow Semi Condensed (UI/body 17-18 px).
- Shape: 12-18 px radius on UI, 0 on full-bleed art. Buttons: ink outline + hard shadow, press down.
- Motion: one ease cubic-bezier(.2,.8,.2,1); landings use a short overshoot; death = 0.4 s shake + stamp slam.
- Idle: the facecam blinks/talks, chat ticks, the tape scrolls (all off under reduced motion).
- Sections: hero split (copy | stream) → tape → stage (full-bleed) → worlds rail (accordion) → build (split over W3) → FAQ (2-col) → finale (W5, his true face).
