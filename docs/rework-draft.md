# The rework: Operation Nightfall (draft, not built)

Bryan, after v125:

> Okay, we are going to rework this.
> 1) I want to scrap everything passed the warehouse, you can keep the mechanics saved. But Level 1, 2, and 3 are going to be tutorial levels.
> The missions objective, knock out power, communications, and destroy the warehouse.
> The player opens up to a map with three locations. Power Supply, Communications, and Weapons Warehouse.
> The player will have to select the first two. Before going to the Warehouse, but later will be optional. These three levels are the tutorial. Knocking out the power shuts everything down. Communications stops backup.
> So the player should take communications out first, once that is done, they go to the power supply level. The player sabotages the power supply and all the lights go out then at the warehouse people are on high alert but it's dark, no lights are on and communications are down (not walkie talkies).
> The two buildings on the far edge can be removed and replaced with a weapon storage facilities with missiles being transported in and out. The player needs to plant C4 and blow up the missile production, then the general Armory, then escape. Secret items like upgraded weapons and scientist notes talking about a new scientific medical breakthrough that will change the battlefield.
> Draw me a draft of the level and make any changes you think could improve the game. Be as creative as you can.

Pictures: `docs/map-draft-K.jpg` (Level 3, the Weapons Warehouse) and `docs/ops-map-draft-L.jpg` (the operations map in three states).

## How I read it

- The order is Communications (Level 1's map) first, then Power Supply (Level 2's map), then the Weapons Warehouse (Level 3's map). "Later will be optional": in later operations the player picks the order or skips a sabotage, and pays for it (below).
- "The two buildings on the far edge" are the data center (Bio Lab) and the fortress (the HQ). Everything south of the runway road stays as it is.
- "Communications are down (not walkie talkies)": the base can't call for backup (no reinforcements, no siren), but its guards still have walkies, so an alert spreads to guards within about 30 m.
- "Scrap everything past the warehouse": the Bio Lab's inside, the prisoners, the scientists, the monsters, the HQ, the road east, the tunnel and Level 4 leave play; their code stays in the files.

## In short

Operation Nightfall: three tutorial levels on one night, chosen from an ops map with three sites. Communications (Level 1's map, Kilo Relay) comes first and means no backup. Power Supply (Level 2's map, Hollis Station) comes second and means lights out. The Weapons Warehouse (Level 3's map, Depot 9) is last. Its south half stays as it is (warehouse yard, canal, bridge, container yard, road, watchtower). The data center and fortress are replaced by a missile production hall, a loading yard with a gantry crane, a rail spur with an outbound missile train, and a walled armory with a vault. At the warehouse: plant two remote C4 charges on the production line and detonate when you choose. The blast pulls the armory's guards to the fire. Break into the armory, loot the vault (an upgraded suppressor, an M203, and the LAZARUS notes plus a CX-9 sample: a drug that keeps wounded soldiers fighting), set the big charge, then ride the missile train out and press DETONATE from it as the tutorial's last tap. Changes that make this work: light now affects spotting (dark, lamp, torch, flare). Guards answer the dark with torch pairs, 'Who's there?' and flare men. 'Comms down' is shown as a 30 m walkie ring with no siren and no reinforcements. Level 1 ends with C4 instead of the confusing RPG. Levels 1 and 2 get checkpoint saves. Classes unlock when the tutorial is done. Everything past the warehouse (the Bio Lab inside, prisoners, scientists, monsters, HQ, road, tunnel, Level 4) leaves play, and its code stays.

## The operations map

WHEN: after the intro card, and again before each level and after each report. It is drawn over the boat screen's night sea, dimmed. On a phone in portrait the chart fills the top 62% and a briefing panel the bottom; on a wide screen the chart is on the left and the panel on the right. The intro card's level buttons become OPERATION NIGHTFALL: Continue / New operation / Replay a site.

THE CHART: a wet, creased sea chart. The coast runs along the bottom and our ship sits offshore at the bottom centre (WARDEN). The header reads OPERATION NIGHTFALL · 23:40. Three pins, each with an icon, Bryan's name in big type and a codename in small type:
- COMMUNICATIONS · Kilo Relay, on a headland on the left (0.22, 0.66). Icon: a lattice mast with a blinking red light. The helicopter's dotted route comes in from the sea.
- POWER SUPPLY · Hollis Station, at a cove on the right (0.76, 0.58). Icon: a pylon with a lightning bolt.
- WEAPONS WAREHOUSE · Depot 9, inland in the middle at the head of a canal (0.48, 0.28). Icon: a missile on a rack. A dinghy route runs up the canal.
Two links run into Depot 9: a cyan dashed radio arc from Kilo with ripples running along it, and a row of pylon ticks from Hollis with a yellow pulse running along it. Under Depot 9 sit two chips: BACKUP ON (radio icon) and LIGHTS ON (bulb icon).

PIN STATES: NEXT is an amber double ring pulsing once a second. LOCKED is grey with a padlock and the reason under it: AFTER COMMS for Hollis, COMMS AND POWER FIRST for Depot 9. DONE is a red grease-pencil X over the icon with a stamp, e.g. DOWN · 00:12 (the start time plus the minutes played). The first time the map opens after a site falls, its link is cut on screen over 0.8 s: the radio ripples stop halfway and drop (LINK CUT), or the power pulse dies and the line goes grey (GRID DOWN). The matching chip flips to BACKUP OFF or LIGHTS OFF.

WHAT EACH SABOTAGE DOES (the card lines): Communications: 'No backup. No radio calls, no siren, no reinforcements. Their walkies still reach 30 m.' Power: 'Lights out. Every lamp dark, their eyes short, torches only.'

A PIN'S PANEL (tap a pin): a recon sketch drawn live from that level's own objects (walls white, containers rust, water navy), with the insertion arrow, a red X on the target and red ticks on the posts command knows about. Tap it to open it full screen. Then threat pips (1-3), guards (~7 / ~11 / ~27), WHEN IT'S DOWN (one line), NEW IN THIS MISSION (three bullets, the same words as that level's field notes), INTEL n/1 (n/3 at Depot 9), three medal pips (GHOST: never past Calm; NOBODY DOWN; INTEL FOUND), and START or REPLAY.

BRIEFING: Major Ruth Calder, call sign WARDEN, on the radio from the ship, in story.js's talk panel with a radio portrait. Text only until voiced. 'Three targets on this coast. One job: that depot never ships another missile.' / 'The relay on the point is their voice. Cut it and nobody calls for help.' / 'The power station runs everything. Cut it and they fight blind.' / 'Then Depot 9. Production line first, armory second. Plant, clear, blow, get out.'

BETWEEN MISSIONS: ops map, then START, then the boat screen (loadout), then Deploy. After a report: back to the ops map with the link-cut animation, then the next pin. The clock carries the night: Kilo 23:40, Hollis 01:05, Depot 9 02:30. One ledger, warehouseYard.ops.v1 = {comms, power, order, intel, medals}, is what Depot 9 reads at reset. It replaces v125's outage clock (OUT_T).

LATER (not the tutorial): all three pins open, and each card shows IF SKIPPED in red. Skip comms: radio calls bring 3 men and the siren. Skip power: every lamp lit, no torches, guards at Calm. Doing power before comms costs too: the station radios it in, and a repair crew relights the depot's north 2 minutes into the assault.

AFTER DEPOT 9: the chart zooms out, the three sites become captured flags, two grey pins fade in at the edges (OPERATION 2 · intel pending), and classes unlock (PROMOTE on the boat screen).

## Level 1 · Communications

LEVEL 1 · COMMUNICATIONS · Kilo Relay (same map and flow: the helicopter drop, the shed guard, the gate pair, the yard of four, the wounded scout, the mast).

CHANGES
- It reads as a comms site. The mast (468,178) is taller with three dishes, a cable runs on the ground to the hut, a second dish sits on the hut's roof, and the truck at (560,440) becomes a radio van with a mast on its roof (same footprint and cover).
- You can hear their net. Every 40 s the hut's speaker plays 'Kilo, this is Depot, radio check.' / 'Depot, Kilo, loud and clear.' (text until voiced).
- One radio man: the yard guard at (468,362) gets the antenna and the CALLING IT IN ring. If his call goes out, two techs come out of the hut's door (360,240) with rifles. That is backup in miniature, the thing Depot 9 won't have.
- The finish is C4, not the RPG. Once the scout is up, a ring pulses at the mast's foot (480,212): RADIO TOWER · PLANT C4. The tip glows the C4 button on the selected man's card. Plant 3 s, fuse 8 s, the blast circle drawn, and the planter runs clear by himself ('Charge set! Get clear!'). The RPG still works for anyone who tries it.
- The mast falls: it topples east over 1.8 s, the guy wires snap, the dish rolls off and the red beacon dies. The next radio check cuts to static mid-word: 'Kilo, this is Depot, do you r—'. Banner: 'Kilo's off the air. Depot can't call for help.'
- Secrets: the relay logbook on the hut's rack (350,205). It draws Hollis's yard patrol and the hole in its west fence on the next map, and has one odd line: 'LAZARUS batch 11 to Depot 9. Keep it cold.' The radio man's walkie drops where he falls: at Depot 9, guards' walkie calls then show as subtitles with a ping where the caller stands.
- A save at the yard checkpoint (Retry from checkpoint). No more restarting from the beach after ten minutes.

TEACHES: the camera, team tabs, the two-tap move with ghosts, one man from his card, sneaking and the detection ring, the takedown, the silenced volley, suppress and a frag, man down and revive, checkpoints, things to use, what a radio man is, and C4 (somewhere quiet, before Depot 9 needs it under fire). The locking tips stay as they are.

ENDS: back to the dinghy as now. A held end shot, low and side-on at the fallen mast as the boat pulls away, then the report. On the ops map Kilo is crossed off, the radio link is cut and BACKUP OFF shows under Depot 9.

## Level 2 · Power Supply

LEVEL 2 · POWER SUPPLY · Hollis Station (same map: the cove, the fishermen's camp, the road checkpoint, the fenced station, the transformer yard, the generator hall, the control building).

CHANGES
- A pylon line leaves the station's NE corner (608,20) and runs north-east off the map: pylons at (650,-10), (760,-45) and (870,-80), each with a blinking red light. It feeds Depot 9.
- Light matters (the new rule, taught here while the lamps are still on). Inside a lamp's pool a guard notices you faster, and in the dark slower. Shoot out a light: with a silenced man selected, tap a lamp, the pill reads SHOOT OUT LIGHT · 85%, one shot, a glass tinkle, and guards within 12 m walk over to look. The teaching lamps are the camp's (236,640) and the checkpoint's (690,420).
- Doors: the control building's front door and the door between its two rooms get real doors, so the level teaches kicking a door in and Breach behind a shut door.
- Field notes, not locking tips: the first time something new is on screen, a one-line chip slides in low on the left for 4 s and never takes a tap. Examples: 'NEW · FENCE: see and shoot through it, not walk', 'NEW · LIGHTS: in a lamp's pool they see you sooner', 'NEW · BREACH: tap the marker at the doorway'.
- The panel becomes OVERLOAD (3 s at the console, 497,76). First a feeder screen: FEEDER 1 TOWN, FEEDER 2 PORT, FEEDER 3 DEPOT 9 · BAY C · DO NOT INTERRUPT, flashing red. Then a GRID OVERLOAD 0:06 chip. The 15 transformers blow in a snake 0.18 s apart, row by row, with blue-white flashes and sparks; anyone within 3 m is knocked down. The lamps die in a wave outward from the panel and the siren winds down instead of up. Three transformers keep burning: the only light left. A man near one is backlit and spotted faster, so the quick way out past them is the risky one and the dark west side is the safe one.
- The long view: a 5 s shot with the HUD hidden. The camera sits low, looking north-east past the pylons, and Depot 9's lights on the horizon go out in a wave, leaving two red battery lights on its crane. Words: 'Depot 9 · power out'. Then back to the squad as the guards' torches click on, and the hunt in the dark as now.
- Secrets: the THERMAL SIGHT in a maintenance cage in the generator hall (200,84), TAKE 2 s. At Depot 9 its carrier marks hostiles in his view cone within 30 m in the dark, and sees through smoke out to 25 m. It shows as FOUND on the boat screen. The station log on the control desk (414,80) draws Depot 9's torch-pair routes at its start, marks the sewer pipe UNGUARDED, and says: 'Feeder 3 must NEVER drop. LAZARUS stock spoils above 6 C.'
- A save at the yard checkpoint inside the gate (L2_REST).

TEACHES: the boat screen's loadout, fences, timing a patrol, sight-blocking rows, flanking an MG instead of charging it, doors and Breach, light and shooting out lights, a thing to use under pressure, smoke, carrying the wounded, and getting out by torchlight.

ENDS: the boat out on the bay's shore as now. End shot from the boat looking north: the burning yard small behind the station and two red points on the dark horizon. Then the report. On the ops map Hollis is crossed off, the power line goes grey, LIGHTS OFF shows, and Depot 9 unlocks.

## Level 3 · The Weapons Warehouse

LEVEL 3 · WEAPONS WAREHOUSE · Depot 9, 02:30, heavy rain, lightning about every 20 s. The ledger says comms are cut and power is cut, so COMMS DOWN · POWER DOWN chips show from the start. The base starts at Alert I.

THE DARK RULES
- Every lamp is off. Light multiplies how fast a guard notices you: dark ×0.55, in fire, flare or lamp light ×1.5, inside a torch beam ×2.5. A lightning flash lights everything for 0.2 s. Our chest torches stay off while a team is hidden and come on at contact. Cards read 'Hidden · dark' or 'Hidden · lit'.
- Guards see about 14 m in their cone in the dark. Most walk in torch pairs. A beam within 45 m of one of ours is drawn even when its guard is out of sight, so their light gives them away. 'Who's there?': once a guard's awareness passes 0.35 he stops and points his torch at the noise for 2.5 s, and a FREEZE tag pops over our hidden men in range. Standing still outside the beam, they gain almost nothing.
- Walkies, not radios. An alerted guard keys his walkie: a pale blue ring grows to 30 m, and everyone inside it is alerted with his last-known spot. No siren, no reinforcements, nothing base-wide. The first time: 'Base? Base!... Nothing. Lines are dead.' Roll calls inside an area still catch a man killed quietly. With Level 1's walkie, their calls show as subtitles and ping where the caller is.
- Flare men replace the radio men: the warehouse (347,459), the bridge (422,14), the container yard (250,-107) and the gate line (468,-398). Once alerted, a FIRING FLARE ring runs for 2.5 s (pin him to pause it, kill him to stop it). Then a parachute flare hangs over the last-known spot for 15 s of swinging white light. Inside it the dark bonus is gone and alerted guards see full range. Two flares each.
- The tower's sniper has a night scope. His red cone is the one place the dark doesn't hide you.

FLOW
1. Landing (kept): the dinghy into the SW dock. The skyline is dark except for two red lights on the crane. Reyes: 'Lights out. Radios dead. Let's go to work.'
2. The warehouse yard (kept): four guards behind crates with torches, one of them the flare man. Inside, a medical crate stencilled CX-9 (245,330): PRY OPEN 2 s, LAZARUS page 1 (a manifest). A checkpoint when cleared.
3. The canal, three ways (kept). The bridge has the MG, the pillbox gun, the flare man and two riflemen. The sewer pipe is the quiet way; a new torch pair walks the south bank (x 200-360, y 215), so time it. The broken rail bridge is the exposed way.
4. The container yard: a torch pair in the west half's middle aisle and one post in the east half. The dark pays most between the stacks.
5. The road: the gun jeep as now, its headlights the one moving light. When the first of ours crosses the canal, the convoy comes in the east gate: a second jeep and a missile truck. It drives west, turns north through a new gap in the old sandbag line (x 546-586) and backs the truck to the hall's bay door. Its headlights spot at ×2.
6. The gate line (the old front's sandbags, kept): the heavy gun (searchlight dead), an MG and the flare man. The quiet way: up the container yard's west strip, take the sniper from the foot of his ladder, then north up the west strip to the hall's man door (50,-570).
7. The missile production hall (x 50-440, y -690 to -440): dark, and the line stands still because you cut its power. Three techs are restarting it by torchlight; they run to a guard if they see you, so zip-tie them. A torch pair walks the floor. The foreman's office holds page 2: 'Warheads 14-20 refit for aerosol payload. Medical corps crosses on the crates. Ask nothing.' Two C4 rings: MOTORS (175,-545) and WARHEADS (325,-545). These charges are remote: once both are set, the planter's C4 button becomes a red DETONATE that works from anywhere. The blast circle is drawn, and 'Too close!' shows over anyone inside it.
8. Detonate when you choose. A chain runs down the line in 1.6 s (slowed for the first second): the roof lifts, the parked missile truck goes up, and the gantry crane folds and falls south across the loading yard. A red FALL ZONE shows for 1.2 s first, and the crane stays there as new cover. Then four rocket motors cook off over 25 s, each with a red landing circle 1.5 s ahead; our men step out of the circles by themselves, and no motor lands in the armory or on the train. The hall burns for the rest of the level and lights the north. Every guard within 45 m who isn't fighting goes to look at the fire, the armory's gate pair included. The base goes to Lockdown and no backup comes ('Call it in!' 'With what?'). Checkpoint 3: a medic station and an ammo drop at (485,-187), and a save.
9. The armory compound (x 670-984, y -712 to -440, concrete T-walls), gate on the south side. Guards: the gate pair (gone to the fire if you waited), a door guard, and the officer walking a loop to the loading yard with the key card (it drops where he falls). The bunker's blast door (800,-585) opens with his card (quiet) or a C4 breaching charge (loud: everyone within 80 m). Inside are racks, the ammo stack and the VAULT (the same card, or a charge). In the vault: the M4 SD Mk II (its suppressor lasts 120, not 40), the M203 (3 rounds, 36 m), one CX-9 auto-injector (a man downed or hurt is back at 100 and can't be pinned for 30 s), and Dr. Brandt's journal, page 3: 'CX-9 closed a gut wound in eleven minutes. A man shot at dawn stood watch that night. Our soldiers will never stay down again.'
10. The big charge goes on the ammo stack (5 s). It is remote with a 90 s fail-safe: ARMORY 1:30 at the top. Anything left in the vault is lost when it goes.
11. Escape on the missile train. It sits on the spur: a guard van, a reefer car, two flatcars of tarped missiles and the loco. A TRAIN marker sits on flatcar 1, opposite the compound's north gap (x 700-740), and reads DRIVER IN THE CAB until the driver is down. A tap sends everyone, the wounded carried, and one man takes the cab. ENGINE 0:08 counts down while the hunt closes in. Then the train rolls east and smashes the rail gate (x 992). The camera locks low and side-on, then past the edge turns back to the burning base, and a big red DETONATE fills the bottom of the screen: the tutorial's last tap (or it goes by itself at the fail-safe). The armory goes: the biggest blast in the game, a dome of fire, a shockwave ring racing out, the missile stock going off after it, and a smoke column lit orange that is the report's backdrop. 'Mission complete!' The report gets an INTEL tab: the LAZARUS dossier with a black bar lifted for each page found, the finds, and 'Missile shipment: taken' (you rode off with it). On the ops map all three sites are crossed off and classes unlock.

Numbers: about 27 guards (south 14 with the new canal pair, the sniper, north 12: gate line 3, hall 2, loading yard 2, armory 4, the train's driver), plus the gun jeep and the convoy. About 15 minutes. Saves at the warehouse, the bridge, after the line blows and at the train. Field notes for the pipe, the window vault, the pillbox gun, the tower, remote C4, the walkie ring and flares. Nothing at Depot 9 is new except its own set pieces and the dark rules, all practised at Hollis.

## More ideas

- **Fake all clear**: Level 1's captured walkie can also say 'All clear, false alarm' once per area: that area stops hunting, unless they found a body or saw you in the last 10 s.
- **The reefer car knocks**: On the ride out, the train's reefer car (BAY C; its cooling died when you cut the power) knocks three times. WARDEN: 'Reyes... what's in the last car?' It leaves a thread for later.
- **One blip after you leave**: As the train clears the gate, the contact sensor pings once: something fast moving south through the base, with nothing behind it.
- **Red-cross warheads**: Finished rounds on the line are stencilled CX-9 / AEROSOL. Hayes: 'Missiles with a red cross on them?' Okafor: 'You don't heal anybody with a warhead.' The line's blast vents a violet mist that blocks sight for 12 s.
- **Requisition**: Medals become points on the boat screen for small upgrades: a suppressor kit, a frag pouch, a second C4 charge, field dressings (bleed-out 90 s instead of 60).
- **Blow the train instead**: Optional: C4 on the loco chains down the cars for a 'shipment destroyed' bonus, but your ride is gone and it's the long walk back to the dinghy through a hunting base.
- **Turn their missile on them**: Before the line blows, LAUNCH from the parked missile truck (6 s) arcs its missile onto the armory. It counts as the armory's charge but goes off at once, so the vault's loot is lost.
- **Night vision, later**: A Recon class tool once classes open: a green look, but glare near fires, flares and torches pointed at him.
- **Order matters later**: In later operations, doing power before comms lets the station radio it in, and a repair crew relights the depot's north 2 minutes into the assault.

## Questions for Bryan

- The general Armory: I put it on the far edge beside the missile hall, where the fortress was. Did you mean that, or the big warehouse in the south yard (blow the hall, come back south and blow the warehouse, then the dinghy)?
- The escape: ride the missile train out and press DETONATE from it (the draft), go back to the dinghy at the dock, or offer both as a choice?
- The LAZARUS notes: keep them purely military (a drug that keeps wounded soldiers fighting), or keep a faint hint of the creatures for later (the reefer car that knocks)?
- Classes were waiting on the HQ's radio tower, which is gone now. Should they unlock when the tutorial is done, after Depot 9?

## How it was made

Four designers (stealth and systems, set pieces, story and secrets, tutorial flow) pitched ideas separately; a fifth merged the best into this plan with coordinates on Level 3's map. The level picture is drawn on the game's real Level 3 layout (the objects south of the road from the running game).

## Bryan's answers (round 2) and the plan as it stands

Bryan: "1) let's just make it one building. A weapons lab and production area. Steal classified intel (optional) which would have the secret journals we spoke about and the blow up the weapon production (primary). Lab is in an underground level, bright white rooms and thin hallways, security teams with shotguns, a couple of rooms have journals and a couple more have upgraded weapons (all upgraded weapons can have ranking and rarity colors). The train evacuation should be the way out. 3) the Lazarus notes can have a faint hint of creatures and zombies for later. 4) classes unlock after the tutorial. 5) after exiting with the train we see the units sitting and talking about the mission (maybe it can talk specifically about events the player chose to do) probably text bubbles are best for now, unless we can make the voices sound human. 6) After the conversation, a knock on the fridge happens. If the player completed the optional mission than they cautiously go to the door and open it with the door as cover, a zombie sprints out and runs towards the other units and is shot up and killed. The squad examine the body, and the mission ends. If the optional objective was not complete, the squad mate opens the door and a zombie jumps on the unit and bites him. The other squad mates kill the zombie and the bitten unit survives (but will turn on the next level)"

Pictures: `docs/map-draft-K2.jpg` (the surface with one building) and `docs/lab-draft-M.jpg` (the lab underground).

- **One building** on the far edge, the WEAPONS LAB & PRODUCTION: its ground floor the production floor (primary: two remote C4 charges, MOTORS and WARHEADS, set off when you choose) and the stores and loading bay with the lift and stairs down.
- **The lab, underground (optional):** bright white rooms, thin halls, its own backup lights (the dark doesn't help down here), security in pairs with shotguns. The ARCHIVE holds the classified intel drive (the optional objective). Journals in Dr Brandt's office, the test chamber (a cell with claw marks) and cold storage (the LAZARUS log, racks of CX-9). Upgraded weapons in the armory cage and the test range.
- **Upgraded weapons** carry a rarity colour (common grey, uncommon green, rare blue, epic purple, legendary gold) and a rank; e.g. M4 SD Mk II (rare), a suppressed shotgun (epic), a scoped marksman rifle (legendary). Kept in the armory between missions.
- **LAZARUS:** CX-9 keeps wounded soldiers fighting; the journals hint at more: "subject 11 still has a pulse three hours after", scratching from the cell, "keep them cold".
- **Out by the train**, the only way out.
- **On the train (the ending):** the squad sits on the flatcar and talks in text bubbles about what this player did (the intel taken or not, who went down, whether the base was alerted, the warehouse taken quietly or loud, the lab's finds). Then three knocks from the refrigerated car.
  - Intel taken: they know what might be in there. Two take cover either side, one opens the door using it as cover; a zombie sprints out at the others and is shot down. They look over the body ("That's one of their test subjects."). Mission complete.
  - Intel not taken: a squad mate opens the door without a thought; a zombie leaps on him and bites. The others kill it; he lives, marked BITTEN on his card and in the roster (he turns on the next level).
- **Classes** unlock once the tutorial (all three levels) is done.
