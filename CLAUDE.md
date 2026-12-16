# Warehouse Yard — squad tactics prototype

Combat demo for Bryan's next game after Ashvale: modern squad tactics (Full Spectrum Warrior squad control + Aliens: Dark Descent look and campaign feel) with base building and async PvP planned later. This demo only tests the battle layer.

## The game idea (long term)
- Main HQ: level up, research weapons, build defenses, store vehicles, collect resources. Modern setting, human vs human.
- Missions: overlay of enemy territory, scouting options, pick the first target, take it, then push to the next outpost/checkpoint. Captured areas become sub-bases (recruit locals, repair gear, heal the wounded, build makeshift tech). Clear the region, upgrade HQ, continue the war.
- Later: async online raids. Players build base defenses, and their forces defend on their own when attacked.
- Visual target: close to Aliens: Dark Descent.

## The demo (warehouse-yard.html)
Single self-contained HTML page. Three.js r128 from cdnjs (global `THREE`) renders the 3D world; a 2D canvas overlay on top draws the HUD bits (hp bars, hit %, previews, tracers, rain).

Scenario: rainy night, 600x900 map (units ≈ 10 cm). 4 soldiers start in the SW corner by containers: Alpha (A1 Reyes, A2 Kowalski) and Bravo (B1 Hayes, B2 Okafor). One big warehouse in the middle with 4 hostiles behind crates watching the south roll door. Sandbag nest (U shape with single bags off each side) ahead-left. Flank routes: west window, east window and east door.

### Decisions made (keep unless Bryan changes them)
- Real-time with slow-mo (quarter speed) while giving orders, plus Pause. Not turn-based.
- Squad is the main unit, split into two 2-man fire teams. Individuals are for special moves (flank, grenade, revive).
- Group move = two taps: first tap previews ghost positions (green = in cover, red = exposed, from known enemies), tap the marker again to go. Single soldier moves on one tap.
- Soldiers act on their own to survive: return fire, shift to nearby cover if exposed ~2 s, but never wander off on a plan of their own. Player orders lock out auto-moves for 4 s.
- Angled 3D camera from the south (pitch 60° zoomed out → 46° zoomed in). Bryan liked this far more than top-down.
- Hit chance shown per shot as "64% · open / cover / heavy", XCOM style.

### Controls
- One-finger drag: pan the map (with glide). Pinch: zoom 1–4×. Fit map button resets.
- Tap a soldier: select his fire team. Hold a soldier (380 ms): select just him.
- Box select: hold empty ground then drag, or press Box then drag.
- Tap a visible enemy: focus fire. Suppress button then tap an enemy: pin that area. Grenade (single soldier, 1 each, 170 range). Tap a downed teammate with a soldier selected: go revive.
- Keyboard: Space pause, Esc clear, 1/2 select teams, wheel zoom.

### Rules and numbers (first guesses, not tuned)
- Hit chance: 0.86 − dist/900; half cover −0.28, heavy −0.42; shooter moving −0.15, target moving −0.08; suppression up to −0.25; enemies −0.10. Clamped 5–95 %.
- Bursts of 3, every 1.6–2.2 s, range 380. Damage 11–16 per hit (enemies ×0.6).
- Suppression: +0.06 per incoming shot, +0.17 per suppress-fire shot, decays 0.18/s. Pinned above 0.65: fires at 40 % rate, −0.25 accuracy, enemies stop repositioning.
- Cover = an object within 15 of the target that the shot line crosses. Full objects (containers, walls, truck, racks, fence) block line of sight; half cover (sandbags, crates, barrels, pallets, barrier, window sills) doesn't.
- Downed players bleed out in 45 s; a teammate standing still within 24 revives in 3 s at 35 hp.
- Enemies: cone vision (±62°, 300) until alerted, then reposition inside the warehouse when exposed, fall back below 40 hp.
- Pathfinding: A* on a 10-unit grid with string-pulling. Cover points are generated around every object edge.

### Known gaps / next ideas
- Balance untested at real speed. Bryan's playtests matter more than the numbers above.
- Enemy AI only shifts and falls back: no pushing, flanking, or grenades.
- Phone performance of the 3D lighting is unverified. If it stutters: drop the 4 flashlight spotlights first, then shadow map size (2048 → 1024).
- Bryan plans to add a second squad of 4 once the one-squad mechanics feel right.
- File should be split into modules (map data, pathfinding, combat/AI, 3D scene, overlay, input, HUD).

### Testing note
Headless browsers here have no GPU, so WebGL runs in software at ~3 fps: fine for screenshots and checking layout, useless for judging pacing. For local tests without network, install `three@0.128.0` from npm and inline `build/three.min.js` in place of the CDN tag.

---

# Beachhead — WW2 lane assault + base defense (beachhead/)

A second, separate game built off the D-Day squad game (Bryan's "D-Day" artifact, Normandy 1944). Bryan asked for a different genre in the style of a lane-assault / base-defense war game: an original take, not a copy of any existing game. Keep its names, art and maps our own.

## The loop
- **Assault**: troops land on the beach (south, z = 200) and push north into a fortified strongpoint. Supply trickles in (5.5/s, cap 650). Pick a lane (West/Center/East), tap a card to land a unit there. Units advance on their own, bounding by pairs from cover to cover. Win by destroying the command bunker within 7:00.
- **Fortify**: build your own strongpoint with a 3,500 budget (the default one costs 3,400). Saved in localStorage (`bh.layout`). The editor refuses layouts that seal the HQ off completely (an A* check).
- **Defend**: the AI attacker plays the beach side against your layout. **Raid**: you attack your own layout. This is the seed of async PvP later.

## Files (plain scripts sharing one global scope; load order in index.html matters)
- `js/data.js`: all numbers. Weapons, damage multipliers, roles, deploy cards, support, structures, the default layout and the neutral terrain.
- `js/world.js`: obstacles (axis-aligned rects only, rotation 0/90), path grids for men and tanks, A* + string pulling, LOS, cover, cover points.
- `js/sim.js`: the battle. No rendering; testable in Node (see below). Squads (shared by both teams), per-man jobs (engineers, medics), defenders, the defender's commander AI, and the attacker AI for Defend mode.
- `js/render.js`: Three.js r128 scene. Reads G, drains `G.fx`. Material colours go through `lin()` (sRGB → linear); without it everything looks washed out.
- `js/overlay.js`: 2D canvas on top: tracers, flashes, HP bars, markers, the Fortify outlines.
- `js/audio.js`: synthesised WebAudio (no sound files yet).
- `js/ui.js`: menu, HUD, cards, squad box, input (tap, drag pan, pinch/wheel zoom), Fortify editor, end report.

## Rules worth knowing (first guesses, tuned only against the AI)
- Hit chance = acc − dist/range × 0.36; half cover −0.26, heavy −0.44; shooter moving −0.15; suppression × 0.28; defenders −0.07; guns firing on a single man −0.15.
- Trenches: heavy cover from the front past 22 m, half cover 8–22 m, none from close up or from down the trench's length (enfilade).
- Concrete (bunkers, HQ, walls) takes 1.5 % from bullets. Bullets still pin bunkers: a pinned bunker fires less and misses more. Explosives do the work: bazooka, tank, mortar, satchel charge, barrage.
- Suppression: pinned above 0.6. Pinned squads don't bound forward; rifle squads close in to 13 m on pinned targets and grenade them.
- Allied men go down at 0 HP (28 s to bleed out); medics revive at 45 HP. Defenders die outright.
- Defender commander (every 2 s): reserves counter-attack the deepest or weakest attacking group, coming in from a flank; reinforcements of 4 every 65 s while the HQ stands; an optional panzer reserve arrives at 2:30.
- Fog of war when the player attacks: defenders are only drawn while one of your men sees them.

## Balance check (headless)
The sim runs without a browser: load data.js, world.js and sim.js into a Node `vm` context, then `newBattle({ layout: DEFAULT_LAYOUT, attackerAI: true })` and call `step(DT)` until `G.over`. At the time of writing the AI attacker wins about half the time against the default strongpoint, usually in the last 30 s. A human using focus fire, smoke and flanks should do better. Bryan's playtests matter more than these numbers.

## Not done yet / next ideas
- Real playtesting at real speed on a phone (the headless browser here renders WebGL in software).
- Squads have no special abilities beyond the automatic ones (no player-thrown grenades, no "assault" button).
- No campaign, HQ meta, research or unit upgrades. No saved replays or real async PvP (that needs a server).
- Sound is synthesised. The D-Day artifact has recorded gun sounds that could be reused.
