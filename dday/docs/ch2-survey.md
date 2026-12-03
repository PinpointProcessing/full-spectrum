# Chapter 2 survey (parked)

Bryan, after Version 261: "The gameplay is boring for the hold the base game. It feels repetitive, nothing is happening, it's too long, and I don't really know what I'm doing." Then he switched back to the horror game, so the survey was stopped after its first part: the measurements of a fight, his Chapter 2 history and research on holdout missions. The three redesign drafts were never written. This is what came back, as the three readers wrote it.

## ch2-hold-the-base-history-and-design

CHAPTER 2 ("HOLD THE BASE"): BRYAN'S ASKS SINCE VERSION 159, THE CURRENT DESIGN, THE GUIDANCE AND THE TENSIONS
(Read only. Sources: dday/CLAUDE.md lines 11-1056, dday/docs/dday-test.md (Chapter 2 appears only in its Versions 158-160 sections), dday/docs/drafts/v259-alpha-bravo-drafts.md, js/ddcounter.js, js/ddcseq.js, js/ddhud.js, js/ddplay.js, js/ddmeta.js, css/style.css, index.html. The only scratch files are copies of CLAUDE.md slices in /tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/ch2/.)

Two corrections to the brief:
- Seven waves came after Version 253 and were built in Version 254, not Version 248. Bryan's words were "Let's test with 7 waves - increasingly harder", so he asked for it as a test. Version 248 was the order of the gun row and the cycle button.
- The "counterattack" in CLAUDE.md's Versions 145 to 153 is Chapter 1's tank and men arriving on the hilltop. It is not Chapter 2.

Status tags: IN = in the game now. CHANGED = in, but altered later. REVERSED = taken out or replaced. DORMANT = the code is there but never runs.

=== 1. EVERYTHING BRYAN ASKED FOR OR DECIDED, IN ORDER ===

v158 / v159: the original brief
- "Next up is a counter attack on the base the player just took." The attack comes from inland, and the column is seen marching in. IN (as the opening; the camera's pan up the road now plays only on a retry).
- About 20 seconds to set up after leaving the barracks. REVERSED in v228: after the opening the fight starts at once. A retry gets a 6 s pan and a 10 s setup (DCA.setup 10).
- MG nests and field guns in the field in front of the base. CHANGED: 7 guns, then 5 (v224), then 4 (v231).
- "three waves, hold until all are dead". REVERSED: 7 waves since v254.
- "the other troops fight too". IN.
- "reserve men come out of the barracks as replacements". REVERSED in v224 ("No reinforcements this time").
- "a loss is a retry". IN.
- The field gun fires where it's told, "or automatic if ignored". IN: its crew fires by itself, but since v259 it never shells the blockhouse by itself.
- As built then: waves of 22, 16 plus a tank, and 20 plus two tanks; 15 s between waves.

v160
- "A tank can knock a gun out, in three hits. You can see it smoke after one, then dark smoke after 2." CHANGED to hit points in v224. A tank shell does 100 to a gun (v255), so a nest goes in three again.

v161 / v162
- "Let's do follow view and maybe first person on mounted objects ... turn into an actual 3rd or 1st person shooter ... switch back and forth to team control or individual control." IN for the guns. The Control button came off the squad bar in v163. Bravo's bar still has a 1st person tool.
- v162: the button by a gun reads "Enter". SUPERSEDED by the gun tiles (v224).

v169 (all chapters)
- "Follow by default, open fire by default." REVERSED for Chapter 2 in v224: both squads HOLD there.

v178
- "let's make all levels accessible". IN: the start card has "Chapter 2 · Hold the base". Side effect: started that way, there is no briefing.

Drafts after v223: Bryan's big rework brief
- No base screens.
- The squad "kneeling, cooking, smoking ... (like after DDay in Saving Private Ryan)". IN (the camp).
- "Then all of a sudden artillery strikes ... A bunch of troops ... are blown up". IN.
- "runs through the barracks to the other side". IN, but through the command post since v231.
- Troops out of the woods, "tanks on their way coming down the road". IN.
- "NPC units are already running into the fields to set up advanced defensive points". IN.
- His gun layout: field artillery on the left, a heavy MG left of centre, a nest on the right, two nests down a set of stairs. REVERSED by his own v231 plan.
- "Maybe have the circles around it. When selected, the player enters it ... the player can switch to any already manned". IN (the circles and the gun row).

Round 2 notes (built in v224/v225)
- (1) The flag and a heavy MG where he circled. CHANGED: the map moved in v231. The flag is now by the command post, and there is one heavy MG.
- (2) "make the soldiers more spread out ... so it looks more alive". IN (the camp).
- (3) A smaller interior to run through, "AI units ... shooting through, even one getting killed". IN.
- (4) "a white arrow pointing downwards ... Man a Gun. Make the arrow flash ... After the first gun is selected ... the message disappears". IN.
- (5) "Pressing an empty gun should man it by a squad mate. If an NPC goes on it, it should have a red NPC". CHANGED in v260: only the gun's own Alpha man goes to it. An NPC takes it only once that man is dead for good.
- (6) Guns "can blow up, incapacitating the squad mate (can be healed by a medic)". CHANGED in v254: the man is thrown off, hurt but never below 50 HP, and never put down.
- (7) Behind a gun, "leaving the gun ... or 'back'"; "Pressing an enemy with their thumb would target all guns to that enemy". BACK and LEAVE GUN were built in v224. LEAVE GUN was REMOVED in v255; EXIT GUN is what's left. The thumb on an enemy is IN.
- (8) "first person needs to be fixed". Partly done (v246 to v259).

v224: Bryan's answers
- "do we have any engineer troops?" Answered in v225/v226 (below).
- "yes, or the squad is wiped. (No reinforcements this time) maybe on the top it says NO REINFORCEMENTS in white ... fade in and fade out after 5 seconds". IN.
- "The wounded are healed post battle. The dead stay dead (unless a medal is used)". IN.

v225 to v227: the Engineer, medals and repairs
- "Medals are spent after the battle to revive players that were lost." IN (REVIVE on the report).
- Bazooka man = Engineer. IN.
- v226: the Engineer repairs guns ("yes"). REVERSED in v260.
- v227: "limit repairs to two a game per engineer". CHANGED to three a wave in v255, then REVERSED in v260.

v228: the opening
- "hanging out in the courtyard ... run through the barracks to the field". IN.
- "a lower shot ... zoom into the battlefield directly above the squad's heads". IN.
- "Not skippable". CHANGED in v261: the talk can be skipped, the rest can't.
- "NPC Units should be running into the field and begin engaging already". IN.
- NPCs firing from the windows, one shot dead. IN.

After v230: the move to the D-Day base
- On the first opening film: "No, that did not look good. Let's start here".
- The new plan: the D-Day base. A field gun on the right facing the beach but turnable, a heavy MG in front of it, two light nests on the left. IN.
- Two points like Battlefield's Operations: A, the command post, held; B, their stronghold, "an advance choke point ... Troops will stop regenerating from there ... Losing it would just push back the player", "looking like a road checkpoint". B was built as the push in v254 and REVERSED in v259. Its regeneration lives on as the blockhouse.

v231
- Win by holding the command post through a set number of waves; lost "if both squads are gone or if the command post is overrun". IN.

v232 / v233: their stronghold
- v232: the stronghold "should look a bit better. No walls blocking any roadway", and "light MGs at the left of the fork ... initially facing towards the beach but can be turned towards the allies." The models are IN. The crews were DORMANT since v259: dcGarrison runs only in the push, so those two guns are unmanned scenery.
- v233: "Can we have light machine guns shooting through the windows ... The building can be destroyed with explosions". Destruction is IN. The slit guns are DORMANT since v259: dcSlitTick returns unless C.cpGo, so they never fire.

v234 to v236
- v234: "It should open up and be exposed a little bit more." IN.
- v235: "Make it look better destroyed". IN.
- v236: a wider camp shot; "an artillery whistle come in and a text saying INCOMING!!!"; the group killed; bullets on the base; a wider building with no alleyways; no lag; the squad in front of the base at the end. All IN, except the text, which became a speech bubble in v239.

v237
- "Not an actual whistle, but the sound of an artillery shell coming down". IN.
- "Make the rest a little longer. Maybe they can chat via text bubble". IN; "the rest" here meant the camp.

v238
- "I can't blow up the blockhouse with the field gun ... Like 3 hits." IN.
- "A tank should be coming down the road. Make the first wave a little longer and have at least 1 tank." IN; it is now two tanks plus a second lot of men.
- "The break should be longer too, make it a full 15 seconds with a script." Built as a 15 s camp. The camp is now 27.5 s before the shell. "Break" may have meant the rest between waves; the notes took it as the camp.
- NPCs "nonchalantly walking around and talking". IN.
- The command post's interior should show the outside. IN.
- "Push the stationary weapons out more, about 10 feet." IN.
- "a legitimate base entrance". IN.

v239: the opening filmed
- "Make it Cinematic", the scream too loud, explosions and gunfire all through, the shell closer, "show them as a group in one image", not looking at the blast before it happens, "two smoking ... Three around the fire. One playing with a [stick]", "INCOMING! Should be a speech bubble", not facing the camera, no synchronised motions, "look like they're kissing", "Three guys is enough to get shelled", guns through helmets. All IN.

v246 to v248: guns, tanks and the gun row
- v246: "make the vehicles and stationary weapons look more real". Built behind a draft switch on the start card, OFF by default. There is no record that Bryan accepted it.
- v247: "The field gun was not doing anything to the tank and the tank was not engaging at all. There should be an MG unit on top of the tank". IN.
- v248: "the most powerful stationary weapon to the left and weakest to the right"; "is there a cycle button". IN. The cycle button is now PREV and NEXT.

v249 to v253: the opening's script and sound
- v249: "The script is kind of bland", plus his six lines, "Silence for three seconds" and "INCOMING!!!!! (From the group about to get hit)"; "the troops run frantically to the front, not orderly march". IN.
- v250: "You can add some of your own lines". Four were added. IN.
- v251: the name in the line as the man spoken to: "yes, I guess". "the distant gunfire should continue". IN.
- v252 / v253: "there was no noise at all" and "They sound the exact same". Sound fixes are IN.

v254: Bryan's seven points
- "The defender mission is a bit akward to play. I try to go on the field gun and it took about three clicks. The soldiers killed me before I could even shoot. I switched the the heavy mg and the guy already exited the weapon." Fixed: IN.
- "this game should mostly take place on the stationary weapons". IN.
- "Have the NPCs pushing forward to distract the enemy". IN: they move up through lines 1 to 3 in a wave.
- "After the first wave show Wave 1 complete. And give a timer on the rest". IN (a 20 s rest then; 10 s now).
- "Can the light machine guns have a higher rate of fire, 2x faster. The heavy machine gun can stay slow but has more damage". IN.
- "A stationary weapon should be destroyed first and just hurt the soldier. It doesn't kill the soldier ... no less than 50% health". IN (dcShield).
- "Make more defensive points in the fields". IN: nine horseshoes of bags.
- "At the end of Wave 2, have NPC soldiers run to the second checkpoint ... Move Forward!! Take the checkpoint ahead!! ... objective highlight". REVERSED in v259. The code is DORMANT.
- "Let's test with 7 waves - increasingly harder. Heavy units can start appearing at Wave 5, starting with less reinforcements troops". The 7 waves are IN. Heavy units from wave 5 was REVERSED in v255 (tanks every wave). The smaller infantry in waves 5 to 7 is partly kept.

v255
- "The screen is too busy. The next gun button can be above the count of bullets. On the left side of the screen it can be previous. The bottom can show the teammates that are on the guns. On the top right there is an exit gun button". IN, with the layout changed by v256/v257.
- "The waves should be more hectic. Add one tank to wave 1 and 2, two tanks on 3 and 4, two tanks and a helicopter on 5, three tanks on 6, three tanks and two helicopters on 7." IN (wave 1 raised to two in v256). Neither side flew helicopters in combat in 1944.
- "Enemy units are equipped with smoke." IN.
- "NPC can have rocket launchers". IN: two bazooka men.
- "10 second rest period." IN.

v256 / v257
- v256: "have the field gun already loaded", "start with two tanks", "move the previous button ... to the left of next gun". IN; the PREV placement was then CHANGED by v257.
- v257: "fit the prev and next to the left bottom across from Aim and Fire". IN.

v258
- "Make sure the stationary nests work at a distance too. Obviously not as strong or as accurate". IN: 115 m reach; at 115 m a round hits 0.12 of the time for 0.45 of the damage.

v259
- "Smoke doesn't immune someone from bullets". IN.
- "Bullets, and missiles/field guns drop with distance". IN, in first person only.
- "The checkpoint base can be removed. The building gets destroyed and regenerates troops until it does". IN.
- "The player just needs to hold the command center - the other checkpoint is too confusing for a new player". IN.
- Item 2 (Alpha on the guns, Bravo on foot) was drafted.

v260
- "1) Yes": answering the v259 notes' question whether to make it harder again. "2) Yes drop like gravity. So far shots should aim a little above." "3) the name above the gun at the bottom ... A broken gun should be done for - no repairing for now. Once destroyed the units card appears ... B) his own gun. Guns should be assigned for Alpha. Basically I want it so the field guns and the troops tools can be both used without making the hud look too confusing".
- All IN: each gun belongs to one Alpha man; Bravo fights on foot; an off-gun man gets a name tab and a card; no repairs; a destroyed gun's slot holds its man's card; waves a fifth bigger.

v261
- "I want to be able to skip the text". IN: SKIP TALK, or a tap for the next line. The quiet, the shell and the run still can't be skipped.

=== 2. THE CURRENT DESIGN IN ONE PARAGRAPH ===
Chapter 2 is fought from the base taken on D-Day (map turned a quarter; the field runs north to the woods, the fork and their blockhouse). After a non-skippable cinematic of about 37 to 39 s (27.5 s of camp talk, which can now be skipped, then the 3 quiet seconds, INCOMING, the shell, the scramble through the command post's arch and out), the fight starts straight into wave 1 with no setup. Alpha's four are seated on their own guns by dcAuto: the field gun goes to the Engineer, the heavy MG to the gunner, MG nests 1 and 2 to the riflemen. The guns fire by themselves. Bravo stands on HOLD at three spots in front of the command post, ten NPC troops run out to forward posts, and the camera stays fixed facing north.

What the player can do:
- Tap a gun's tile or circle to be behind it in first person (AIM, FIRE, PREV/NEXT, EXIT GUN; rounds drop with distance).
- Put a thumb on an enemy or a tank from above to turn every gun on it.
- Switch to the BRAVO tab to move Bravo and use their tools (grenade, rifle grenade, smoke, bazooka, medic kit, 1st person).
- Open the card of an Alpha man knocked off his gun. If left alone, he walks back after 10 s.
- Shell their blockhouse three times with the field gun to stop it sending men. While it stands, a quarter of each lot comes from it, plus 2 every 18 s from 15 s into a wave, up to 6 a wave.

Waves: 7 waves. Infantry 19+10, 22+10, 24+12, 29+12, 14+7, 17+7 and 19+10, the second lot arriving 16 to 22 s in; 212 men in all, plus up to 42 more from the blockhouse. Tanks 2, 1, 2, 2, 2, 3, 3 (15 in all, 230 HP each, let loose 7 s apart). Helicopters: 1 in wave 5 and 2 in wave 7, each coming in 12 s into its wave (the second 22 s later), at 1,100 HP, leaving after 6 rocket runs or 120 s. Mortars from wave 3. Enemy smoke from one man in four.

Between waves: a wave ends when every man, tank and helicopter of it is down. Its last 1 or 2 men fall back after 25 s with no change, and its last tanks pull back 45 s after only tanks are left. Each wave end brings "Wave n complete", damaged guns patched, the NPCs topped up to ten and a 10 s rest. A knocked-out gun stays out and its man's card takes its tile.

Win and loss:
- Won when wave 7 is all down: "All 7 waves held".
- Lost if theirs (tanks count, helicopters don't) stand in the ground in front of the command post for 14 s with none of ours there ("They took the flag").
- Also lost if nobody of the two squads is on his feet ("The squads are gone").
- No reinforcements. A loss is a retry from the roster as it was.

How long, by design: about 37 to 39 s of opening (about 14 s with the talk skipped), 6 rests of 10 s, and the fight itself. In the bot fights the fight took 506 to 534 s (v260; 461 s on v259, 678 s on v258, 11 to 15.5 minutes on v255). Wave 1 alone took 56 to 67 s (v256). So about 9 to 10 minutes per attempt.

=== 3. EVERY PIECE OF ON-SCREEN GUIDANCE (AND WHETHER IT IS SEEN) ===

Never seen in normal play:
- dcHint (ddcounter.js:1044): the only full explanation (7 waves, Alpha on the guns, Bravo's tools, off-gun cards, no repairs, the thumb on an enemy, tanks, helicopters, the blockhouse, the flag, no reinforcements). It feeds ddHint into #hint, which is display:none in D-Day on every screen since v147 (css/style.css:403 `body.dd .hint{display:none}`). Its "intro" and "cpGo" branches are dead as well.

Seen only sometimes:
- The briefing (ddmeta.js DDM_NEXT[1]): "They counterattack from inland: seven waves, tanks in every one, helicopters in the fifth and the last. Alpha mans the guns, each man his own, and Bravo fights on foot: hold the command center. A gun knocked out stays out. Their blockhouse keeps sending men until the field gun brings it down." It shows only after Chapter 1's report via NEXT MISSION, not from the start card's "Chapter 2 · Hold the base" (startCounter goes straight in).
- The start card's How to play describes Chapter 1 ("The fallen: ... a replacement comes up"), which is wrong for Chapter 2.

The opening:
- bigText "Chapter 2: Hold the base".
- Speech bubbles: Bryan's six lines plus four added ones, INCOMING!!!!!, THEY'RE COMING BACK! and TO THE FRONT! MOVE!
- The SKIP TALK button, with "or tap for the next line".
- Wave 1's banner ("Here they come: infantry across the whole field, 2 tanks behind them.") is wiped at once: ddcseq.js:163 calls `dcSpawnWave(1);banner('',1);`. dcSpawnWave also only shows bigText "Wave n" for n>1. So on a normal start nothing names wave 1 or says there are 7 until "Wave 2 of 7: a tank with them."

At the fight's start:
- "NO REINFORCEMENTS" (5 s fade).
- The gun row with the flashing white arrow "Man a Gun" over FIELD GUN, until the first gun or enemy is tapped.
- Only on a retry: "They are coming out of the woods.", the pill "They attack in s", then wave 1's banner.

The objective pill (ddObjective, ddhud.js:137-158), first match wins:
1. "They are at the flag · n" or "Tank at the flag · n".
2. "Helicopter! Machine guns on it".
3. "Tank! Field gun or bazooka", for any loose tank within its reach plus 12 m of your men. With 1 to 3 tanks every wave this probably fills most of each wave.
4. In setup: "They attack in s".
5. In setup or a rest: "A gun is empty · s" when an Alpha man is up and off his gun; otherwise nothing in a rest.
6. In a wave: "Hold the base · n left" (n = that wave's men, tanks and helicopters still up), with a chevron on the nearest known enemy.
- The pill never shows the wave number or the total.
- Dead branches: "Take the checkpoint", "Hold the checkpoint", and "Wave n complete" for the push.

Rest clock (#dcRest): "WAVE n IN s" with a bar; no "of 7".

Big texts: "Wave n" (n≥2), "Wave n complete", "Helicopter!" / "Another helicopter", "Helicopter down", "All 7 waves held".

Banners:
- Each wave: "Wave n of 7[: X tanks and a helicopter] with them."
- The blockhouse: "More of them come out of the blockhouse. Bring it down with the field gun: three hits." (first time only), "Direct hit on the blockhouse. n more.", its two breach lines, "Their blockhouse comes down. Its machine guns are silent." (they were already silent; see 4D).
- Guns: "X is hit." / "is badly hit." / "is knocked out."; "X is on his way to the ..."; "X is down."; "Its man is dead. A medic may bring him back."; "Nobody left to man it."
- Helicopters: "A helicopter over the trees! The heavy MG tears it up.", "...turns for home.", "The helicopter is hit · name! It's going down."
- Wave endings: "The last of them falls back into the woods.", "Their last tank pulls back into the woods.", "A tank rolls up to the gate!"
- The win: "The last of them is down. Base held."

Map labels:
- Gun circles: "FIELD GUN · NAME", "· NPC", "· ON HIS WAY", "· TAP TO MAN", "· DESTROYED", with health bars.
- The blockhouse: "BLOCKHOUSE · BLOW IT UP", then its percentage, then DESTROYED.
- The focus reticle and lines, the helicopter's health bar, "REVIVING n%".
- The flag zone itself is not drawn.

The gun row tiles:
- Each shows the gun's name, who is on it (YOU, his name, Private, coming, empty) and its state (READY, FIRING, LOADED, RELOAD n, ON TARGET, TAP TO MAN, ON HIS WAY, DOWN, KNOCKED OUT), a red NPC tag and a health bar.
- An off-gun man gets the tab "NAME · OFF HIS GUN · TAP".
- A destroyed gun's slot holds its man's card, marked "GUN ✕".
- While Bravo is played, ALPHA's tab carries a yellow note "OFF THEIR GUNS".

Gun screen: EXIT GUN, ‹ PREV and NEXT › with the guns' names, AIM, FIRE, rounds left, and on a desktop the keys line.

End screens:
- Loss: "Base lost", "They took the flag" or "The squads are gone", "The counterattack got through in wave n ... The field gun and the bazookas for the tanks, the machine guns for the men in the open.", and "Try the counterattack again".
- Win: the report.

=== 4. DESIGN TENSIONS (WHY IT FEELS LONG, REPETITIVE, EMPTY AND UNCLEAR) ===

A. Too long; most of the length came from Bryan's own asks.
- 3 waves (v159) became 7 waves ("Let's test with 7 waves", v254: explicitly a test).
- "more hectic" with tanks in every wave and helicopters (v255).
- "start with two tanks" (v256).
- "Yes" to harder, giving waves a fifth bigger (v260).
- "no repairing" (v260) means guns wear down through 7 waves.
- The result is 212 or more infantry, 15 tanks, 3 helicopters, and 8.5 to 9 minutes of fighting per attempt.
- On a loss (bots lose in waves 6 and 7) the retry starts again at wave 1, with no mid-fight save.
- The opening's talk grew by his asks: "Make the rest a little longer", "a full 15 seconds with a script", his six lines, plus my four, to 27.5 s. It was "Not skippable" (v228) until v261, and only the talk can be skipped now.
- The end of a wave waits on stragglers (25 s), last tanks (45 s) and helicopters (up to 120 s), so waves can end with dead time.

B. Repetitive.
- Every wave has the same shape: men out of the same woods (y -600 to -700), the same four bounds down the field (DC_STAGE), tanks on the same three ways (road, west, east), the same banners, the same 10 s rest.
- Only the counts change, plus mortars from wave 3 and helicopters in waves 5 and 7.
- The two mid-fight changes of pace are both gone. The checkpoint push (Bryan's own Battlefield-Operations "B", built v254) was removed in v259 as "too confusing". Engineers' repairs were removed in v260.
- The blockhouse is the only side task. It is optional, mentioned in one banner, and 60 to 80 m up the field.
- Side effect of v259: the blockhouse's slit MGs (his v233 ask) and their two light MGs left of the fork (his v232 ask) only ran during the push. They are now silent, unmanned scenery, so the field has no fixed enemy fire to deal with.

C. "Nothing is happening": low agency and low stakes, partly by his own asks.
- "this game should mostly take place on the stationary weapons" (v254): the guns are manned automatically and fire by themselves out to 115 m.
- Bots that never get behind a gun win most fights: v254 idle 4 of 4; v259 18 of 18 with 0.4 men killed; v260 10 of 18.
- His "the soldier has no less than 50% health" (v254): a man on a gun can't be killed by fire there.
- After the checkpoint went, "everyone holds behind the wall and only wave 7 kills anyone" (v259 notes).
- Both squads HOLD; Bravo stands at the command post unless switched to; the camera doesn't follow and faces north; the NPCs do the forward fighting.
- From behind a gun at long range a round hits 0.12 of the time for 0.45 of the damage, so most of what the player fires does little visibly.
- Behind a gun the player only aims and fires; LEAVE GUN went in v255.
- The real-looking gun view he liked in principle (v246) is still a draft switch, off by default.

D. "I don't really know what I'm doing": the guidance exists but is hidden or wiped.
- The only full explanation, dcHint, is never displayed (hint line hidden in D-Day since v147).
- The briefing isn't shown when the chapter is started from the start card, which is how Bryan opens chapters since v178.
- The wave 1 banner is wiped by the opening, and the pill and rest clock never show "of 7".
- The win and lose rules are on screen only once the enemy is at the flag; the flag zone isn't drawn.
- "Man a Gun" disappears after the first tap.
- Nothing on screen explains first-person aiming and the bullet drop ("So far shots should aim a little above", v260).
- The pill is likely "Tank! Field gun or bazooka" most of the time, without saying which squad or how.
- Two modes (the ALPHA tab shows the gun row, BRAVO the tools) plus off-gun cards and tabs add rules to learn, against his v260 goal of "without making the hud look too confusing".
- The start card's controls describe Chapter 1 (replacements come up), which contradicts NO REINFORCEMENTS.

E. Bryan's asks that pull against each other.
- "Not skippable" (v228) vs "skip the text" (v261).
- Reserves (v159) vs no reinforcements (v224).
- Repairs: yes (v226), then 2 a game (v227), then 3 a wave (v255), then none (v260).
- "Heavy units from wave 5" (v254) vs tanks every wave (v255).
- The stronghold to take ("an advance choke point", after v230; built v254) vs "too confusing for a new player" (v259).
- "mostly ... on the stationary weapons" and the gun shielding its man vs "boring ... nothing is happening".
- "Yes" to harder and bigger waves (v260) vs "too long".
- Enemy smoke he asked for (v255) made men invisible, which he then had fixed (v259).
- Helicopters are his ask but not of 1944.

### Numbers

DCA now (js/ddcounter.js):
- Clocks: setup 10 s (only on a retry, after a 6 s intro pan; after the opening wave 1 starts at once); lull (rest) 10 s; flagT 14 s (theirs in cpZone x620-780, y462-558 with none of ours means lost); backT 10 s; tankOut 45 s; tankRoll 30 s; stragglers 25 s.
- Blockhouse: checkHp 650, three field-gun hits bring it down. regen: from 15 s into a wave, 2 every 18 s, at most 6 a wave, only while at least 4 of the wave are out there. cpFrom 0.25 of each lot comes out of it while it stands.
- Guns, 4: FIELD GUN 420 HP (reload 7.5 s, auto-fires after 6 s ignored); HEAVY MG 340 HP (5 rounds, 26-36 a hit, 14 a burst on a tank); MG NEST 1 and 2 260 HP each (10 rounds 0.035 s apart, 11-16 a hit). Reach 115 m: past 44 m the hit chance falls from 0.37 to 0.12 and the damage to 0.45. Shield: a gun takes 0.6 of what hits its man, the man 0.3, never below 50 HP.
- Tanks: 230 HP, reach 70 m, 100 to a gun per shell.
- Helicopter: 1,100 HP, 2 rockets a run (55 to a gun), leaves after 6 runs or 120 s.
- Waves: 7.
  - Infantry (start + second lot, second-lot time): 19+10 @20 s, 22+10 @18, 24+12 @18, 29+12 @16, 14+7 @22, 17+7 @18, 19+10 @16 = 212 men, plus up to 42 from the blockhouse.
  - Tanks: 2, 1, 2, 2, 2, 3, 3 = 15, let loose 7 s apart.
  - Helicopters: wave 5 one, wave 7 two (12 s in, then 22 s later) = 3.
  - Mortars from wave 3. One enemy in 4 carries smoke.
- NPCs: 10 (2 bazooka men with 3 rockets), topped up between waves.
- Opening: the camp talk ends at 24.5 s, the shell's sound at 27.5 s, the run at 30.1 s, the fight at about 37-39 s (about 14 s with the talk skipped).
Wave history:
- v159: 3 waves (22, 16+tank, 20+2 tanks), 15 s rests, 20 s setup.
- v224: 18, 14, 18 men.
- v238: wave 1 18+10 with a tank.
- v254: 7 waves, 16+8 ... 20+10, tanks from wave 5, 20 s rest.
- v255: tanks 1,1,2,2,2,3,3 plus helicopters, 10 s rest.
- v256: wave 1 has 2 tanks.
- v260: waves a fifth bigger, no repairs.
Bot balance (the bot fills empty guns and turns them on tanks):
- v254: idle 4/4 won, about 12-13 min.
- v255: 9/9 won, 11-15.5 min.
- v258: 13/18, 678 s.
- v259: 18/18, 0.4 killed, 461 s.
- v260: 10/18, 2.9 killed, 534 s; the finished code on seeds 1-9: 5/9, 506 s. Losses in waves 6-7.
- Wave 1 lasted 56-67 s (v256).

## ch2-holdout-research

HOLD-THE-BASE MISSIONS: WHAT KEEPS THEM ENGAGING AND WHAT MAKES THEM BORING (research for Chapter 2, "Hold the base")

I edited nothing in the repository and wrote no files.

0. WHAT CHAPTER 2 IS NOW
Taken from dday/CLAUDE.md (Versions 254-261) and js/ddcounter.js (DCA, dcSpawnWave, dcHint, dcRestHud).
- **Waves:** seven (DCA.waves): 19+10, 22+10, 24+12, 29+12, 14+7, 17+7 and 19+10 men. Tanks per wave: 2, 1, 2, 2, 2, 3, 3, on the same three roads (road, west, east). Mortars from wave 3, helicopters in waves 5 and 7.
- **Timing:** 10 s to set up, then a 10 s rest between waves ("WAVE n IN s").
- **Win and loss:** you win when every wave is dead. You lose if the enemy stands in the command post's zone for 20 s with none of ours there, or if both squads are gone. Try again restarts the whole chapter.
- **Same shape every wave:** the banner says "Here they come: infantry across the whole field" or "Wave n of 7: 2 tanks with them". The men bound down 110 m from the tree line, and the tanks take the same roads. Only the numbers change.
- **Length:** the bots' fights took 461 s (v259) to 678 s (v258) of game time, plus the opening. Wave 1 alone took 56-67 s.
- **The fight plays itself:**
  - v254: "four of four idle fights ... won all seven waves", with nobody playing.
  - v259: a bot that never got behind a gun won 18 of 18.
  - v260: the bot won 9 of 9.
  - The guns fire by themselves, the field gun's crew fires it, and the other troops' bazookas kill the tanks.
- **What the player is told:** a hint line of about 100 words (dcHint), the objective pill and the banners. Nothing on screen says how long is left overall, where the next wave comes from, or what this wave needs from the player.
- **Padded ends:** a wave's last men fall back only after 25 s with no change in their number (dcStragglers). The last tanks pull back 45 s after the infantry is gone (DCA.tankOut).

How that maps to Bryan's four complaints:
- **"Repetitive":** the waves have no identity of their own.
- **"Nothing is happening":** the player isn't needed, the enemy is slow to arrive, the waves end slowly, and the rests are empty.
- **"Too long":** seven waves of the same thing.
- **"I don't know what I'm doing":** no single goal or clock, no warning of where the next attack comes from, and instructions written as paragraphs.

1. PACING
- **P1. Build-up, peak, relax inside every wave (Left 4 Dead's Director).**
  - The Director cycles Build Up → Sustain Peak → Peak Fade → Relax. Hordes spawn only during Build Up.
  - From memory of Mike Booth's slides: the peak is held 3-5 s, and Relax keeps threats minimal for 30-45 s.
  - Finales and crescendo events start with "an angry crowd shrieking in the distance, implying chaos is on the way soon" (Valve's GDC 2009 slides).
  - For Chapter 2: contact within about 5 s of a wave starting, one peak 30-45 s in, then a quick fade.
- **P2. Escalate with new problems, not bigger numbers.**
  - Gears of War Horde has a boss wave every 10 waves, then adds a modifier: double enemy health, then double accuracy, then double damage.
  - Halo 3 ODST turns on a new skull as the rounds go up: Tough Luck, then Catch (more grenades), then Black Eye.
  - Titanfall 2's Frontier Defense brings Mortar Titans across the map in wave 4 and Arc Titans in the last wave.
  - Killing Floor ends with a boss, the Patriarch.
  - Chapter 2 escalates almost only by headcount, which is why it reads as the same thing seven times.
- **P3. How long good holdouts last.** Campaign holdouts run about 3-6 minutes, usually ending when relief arrives.
  - Call of Duty 2, Defending the Pointe: reinforcements arrive in roughly 5 minutes (per one guide).
  - Company of Heroes, Carentan Counterattack: a 10-minute timer to set up, then Able Company (Shermans and riflemen) arrives about 4 minutes after the main assault begins.
  - Brothers in Arms: Road to Hill 30 ends with two Shermans relieving Hill 30.
  - Long holdouts get away with their length only through building or a score chase: StarCraft II's Zero Hour is 20 minutes with a base to build, and Halo Reach cut Firefight's default from endless to one round, to finish in under 20 minutes.
  - Shorter versions exist because players want them. Killing Floor has Short (4 waves), Medium (7) and Long (10). Gears 4's Horde Frenzy is 25 waves with a boss every 5.
  - Chapter 2 is about 8-11 minutes of one problem, with no building and no score.
- **P4. Rests that have a purpose.**
  - Killing Floor gives 60 s with the Trader (90 on Beginner), and Killing Floor 2 added a vote to skip it.
  - In Orcs Must Die! Deathtrap a wave waits until the player starts it, and after each wave the player picks one of three random upgrades ("Threads").
  - Kingdom Rush pays bonus gold (about 1 per second left on the timer) and shortens spell cooldowns for calling the next wave early.
  - A 10 s rest with nothing to do is dead air. The same rest with one choice and a "send them now" button is not.
- **P5. End waves crisply.** Once the threat is broken, end the wave ("They're falling back!"). Don't make the player wait 25-45 s for hidden stragglers or idle tanks.

2. EACH WAVE A DIFFERENT PROBLEM
- Halo Reach Firefight: each wave spawns one enemy squad type, six of it, so each wave reads as its own problem. A round is an initial wave, three main waves and a boss wave, with an optional bonus round of 60-90 s.
- Titanfall 2's Frontier Defense has a known signature for each wave, and Gears has its boss waves.
- Plants vs. Zombies marks its big waves with flags on the progress bar, warns "A huge wave of zombies is approaching!", and ends on a "Final Wave".
- For Chapter 2: name each wave after its problem, and have one direction or one gun matter most in each:
  - PROBE: down the road.
  - FLANK: through the west hedgerow, behind smoke.
  - ARMOR: tanks on two roads.
  - BARRAGE: mortars on the nests.
  - AIR: the helicopter.
  - LAST PUSH: everything at once.

3. WARNING WHERE THE ATTACK COMES FROM
- **Into the Breach:** every enemy attack is shown before it happens. Subset Games wanted every death to feel like the player's own fault, and found that showing the attacks also sped the pace up. A player still asked for spawn points to be shown in advance.
- **They Are Billions:** a player called never knowing where the swarm is coming from "an infuriating way to increase difficulty". A Factorio-forum post praising its attacks describes an advance warning of where the main force will come from and a short window to prepare.
- **Ghost of Tsushima: Legends:** red smoke in the sky at the start of each wave shows where the enemies are coming from.
- **Left 4 Dead:** a distant shriek and the music before a crescendo.
- **Aliens: Dark Descent:** guides tell players to read the motion tracker to see which way the aliens will attack.
- **For Chapter 2:**
  - During the rest, put a red arrow or flare at the tree line where the wave will come out, with icons for what's in it ("2 tanks · east road"), and light up the gun that answers it.
  - During the wave, draw each tank's route as a dashed line, and put the red grenade-style circle (layers.js already has one) where mortar rounds will land.
  - Announce the helicopter by sound before it appears; today the warning comes when it shows up, 12 s into the wave.

4. CHOICES BETWEEN AND DURING WAVES
- **Between waves:** Killing Floor's Trader; Frontier Defense spends cash earned from kills on Arc Traps and other boosts; Deathtrap's pick one of three; Kingdom Rush's early call; Warframe's stay-or-extract every 5 waves.
- **During waves:**
  - Into the Breach: choosing which of the shown threats to stop.
  - Mass Effect 3: objective waves split the team between the job and holding the line.
  - XCOM 2's Avenger Defense: destroy the Disruptor (attack) while waves come in (defend). You don't have to kill every enemy; the Disruptor going down ends it.
  - Full Spectrum Warrior: suppress with one team, flank with the other. This is Bravo's natural job on foot.
- **For Chapter 2:** one tap on one of three cards in each rest. For example: repair a gun, mines on a road, 4 riflemen up to a line, or one artillery or P-47 strike for the next wave.

5. SET PIECES
- **Relief as the climax:**
  - Company of Heroes' Shermans arrive about 4 minutes into the assault at Carentan.
  - In Brothers in Arms: Road to Hill 30, Baker is sent alone to fetch the tanks, with three German tanks in the way, and two Shermans relieve Hill 30.
  - Call of Duty 4's "Heat" (internally village_defend) ends with a helicopter pickup while the player covers the rear.
- **Left 4 Dead finales:** call on the radio, fight waves and Tanks in one place, escape on a vehicle. Tanks come in when enough infected are killed, not at random.
- **For Chapter 2, one set piece per wave:**
  - A tank crashes through the hedgerow.
  - An artillery barrage before the BARRAGE wave.
  - The helicopter.
  - The blockhouse collapsing.
  - A finale: the 2nd Armored's Shermans through the gate, P-47s strafing the tree line, and Sgt. Kane's "Move forward!" counter-charge (already in ddcounter.js, unused).

6. SIDE OBJECTIVES INSIDE A HOLDOUT
- **Mass Effect 3:** 11 waves, with objectives on waves 3, 6 and 10 at random places on the map (retrieve packages, escort a drone, hack, upload, kill marked targets) and extraction on wave 11.
- **Ghost of Tsushima: Legends Survival:** objectives on waves 2, 4, 7, 10 and 13, 3 minutes each, while holding three zones.
- **Deep Rock Galactic Salvage:** defend the uplink, then the refuel, in a fixed order; resupply pods called near the uplink help.
- **Left 4 Dead 2's Dead Center finale:** carry gas cans to a vehicle while the horde comes, so progress comes from what the players do, not from a clock.
- **XCOM 2:** destroy the Disruptor.
- **For Chapter 2, optional, timed, with a reward:**
  - "Bring the blockhouse down before it sends more · 0:60" (the field gun, three hits).
  - "Mortar spotter in the tree line: Bravo, go."
  - "Ammo from the burning truck to the heavy MG."
  - Each ends with a clear success or failure line and a reward (a strike, medal XP).

7. THE GOAL ON SCREEN
- Plants vs. Zombies: a progress bar with flags for the big waves and a "Final Wave".
- Kingdom Rush: the skull shows this wave out of the total.
- Warframe: the Cryopod's health bar is the way to fail.
- XCOM 2's Avenger Defense: "don't let them reach the ramp".
- Call of Duty and Company of Heroes: "hold until relieved", said out loud by an NPC.
- **For Chapter 2:**
  - One top bar: "HOLD THE COMMAND POST · RELIEF IN 3:40", with a flag tick for each wave.
  - Under it, the current wave's single line: "FLANK: West hedgerow. Swing the heavy MG left."
  - An "ENEMY LEFT 12" count.
  - The hidden 20-second command-post rule shown as a bar that fills.
  - Replace the paragraph hint with one verb.

8. FEEDBACK
- Halo Firefight scores and medals, Killing Floor's cash at the end of a wave, Frontier Defense's cash per kill, Mass Effect 3's credits per wave and per objective.
- **For Chapter 2:**
  - A large "TANK DESTROYED" or "HELICOPTER DOWN" with sound (the helicopter one exists already).
  - A three-line card in the rest: kills by you, tanks destroyed, ground held.
  - Medal XP for each objective done.

9. LOSSES THAT TEACH
- Into the Breach: every death should feel like your own fault, because everything was shown in advance.
- Warframe's checkpoints every 5 waves and Halo's sets break a long fight into pieces.
- **For Chapter 2:**
  - The loss screen says the cause and the place: "A tank reached the gate by the east road. The field gun wasn't on it."
  - Try again starts at the wave that was lost, not the whole chapter.

10. FEWER LONGER WAVES OR MORE SHORTER ONES
- Many short waves of the same thing only work with something to chase across them (score, loot, co-op), as in Gears, Killing Floor's Long games and Warframe.
- For one player on a phone, 3-5 distinct waves of 60-90 s each, every one with a peak inside it, beat 7 that look alike. Reach's one round, Killing Floor's Short and Gears' Frenzy all exist because players wanted the shorter version.
- A long wave needs beats inside it, like Reach's initial wave, main waves and boss wave.

11. WHY THEY GO BORING (MOSTLY PLAYERS AND PRESS)
- **Static and repetitive:** Windows Central called Helldivers 2's evacuation defense missions "frustrating, tedious, and bland", static and repetitive next to the game's open levels, with poor rewards.
- **The player just watches:** a Steam player on another strategy game said winning was mostly staring at the screen while units fight on their own. That is Chapter 2's idle win.
- **Timers with no reason:** another player blamed arbitrary timers and scripted victory conditions. A clock needs a story reason, such as relief on its way.
- **Too predictable:** Plants vs. Zombies 3 players complained that spawning is "completely linear".
- **Too much at once:** Helldivers 2 players called the civilian evacuations "annoying and overwhelming", with too many enemies to read.

TEN PATTERNS MOST LIKELY TO FIX "REPETITIVE, NOTHING IS HAPPENING, TOO LONG, I DON'T KNOW WHAT I'M DOING" ON A PHONE (ranked)

1. **A fixed, visible clock with a reason.** "HOLD UNTIL THE SHERMANS ARRIVE · 5:00", one bar with a flag for each wave, ending with relief. Total about 5 minutes. (Call of Duty 2's Pointe ~5 min; Company of Heroes' Carentan relief ~4 min in; Brothers in Arms' Shermans; Plants vs. Zombies' flag bar.) Fixes "too long" and "don't know".
2. **Four waves and a finale, each a named problem with one line on screen.**
   - The waves: PROBE, FLANK, ARMOR, BARRAGE/AIR, then the LAST PUSH.
   - Escalate with new threats, not counts (Gears, ODST skulls, Frontier Defense, Halo Reach's one type per wave).
   - Fixes "repetitive" and "don't know".
3. **Show the next wave before it comes.** In the rest, an arrow or flare at the tree line, what's in it, and which gun answers it. In the wave, tank routes and mortar circles (Into the Breach, Ghost of Tsushima's smoke, Left 4 Dead's shriek). Fixes "don't know" and gives the rests a decision.
4. **Make the player the deciding force.**
   - Tune it so the guns left alone can't hold past wave 2. Today idle fights won all seven waves (v254), and the bot won 18 of 18 (v259).
   - Give each wave one threat that only the player's action stops: the field gun aimed by hand on the tanks, the heavy MG on the helicopter, Bravo on the mortar spotter.
   - Fixes "nothing is happening".
5. **A fast start, one peak and a crisp end in every wave.**
   - First contact within about 5 s (they start at the hedgerow, or come at a run).
   - A peak set piece 30-45 s in.
   - "They're falling back!" once about 85% are down or the key threat is dead, in place of the 25 s and 45 s tails (Left 4 Dead's build-up, peak and relax).
   - Fixes "nothing happening" and "too long".
6. **One tap in each rest, and a skip.**
   - Pick one of three: repair a gun, mines on a road, riflemen to a line, or a strike for the next wave (Deathtrap, Killing Floor's Trader, Frontier Defense).
   - Plus SEND THEM NOW, which skips the rest for a small bonus (Kingdom Rush).
   - Fixes empty rests, and the player can shorten the fight.
7. **A timed side objective in the middle waves, for Bravo on foot.** For example: blockhouse down in 0:60, the mortar spotter, ammo to the heavy MG (Mass Effect 3's waves 3, 6 and 10; Ghost of Tsushima's waves 2, 4 and 7; XCOM 2's Disruptor; Left 4 Dead 2's gas cans). Fixes "repetitive" and "nothing happening".
8. **A finale and relief as the payoff.** Everything at once, then the Shermans through the gate, P-47s on the tree line, and Kane's counter-charge as a scripted ending, not a capture (Company of Heroes, Brothers in Arms, Left 4 Dead's escape vehicle). Fixes the flat ending.
9. **Feedback the player can read.** "ENEMY LEFT n", a large confirm on tank and helicopter kills, a three-line card in each rest, and the command post's 20-second rule as a bar. Fixes "am I doing well?".
10. **Losses that teach, and retry from the wave.** The loss screen names the cause and the place; Try again costs at most about 90 s (Into the Breach, Warframe's checkpoints). Fixes "too long" on a retry.

For a phone:
- One line of text at a time, icons over sentences, warnings as shapes on the map (arrows, rings, dashed lines), and every button thumb-sized.
- A 5-minute session fits phone play.
- Bryan's "I don't know what I'm doing" shows the 100-word hint fails on a phone.

A SKETCH OF CHAPTER 2 REBUILT (for Bryan to decide), about 5:30 in all:
- 15 s to set up.
- W1 PROBE: down the road, with Bryan's two tanks. About 60 s.
- 15 s rest, with a choice and the warning for the next wave.
- W2 FLANK: through the west hedgerow behind smoke. Side objective: ammo to the heavy MG.
- Rest.
- W3 ARMOR: tanks on two roads. Side objective: bring the blockhouse down in 60 s.
- Rest.
- W4 BARRAGE and AIR: mortars on the nests and the helicopter. Bravo goes for the mortar spotter.
- FINALE, about 60 s: everything that's left. At 0:00 the Shermans come in, the P-47s strafe, Kane leads the charge, and the chapter is won.

This conflicts with earlier calls of Bryan's:
- He asked for seven waves (v254) and bigger waves (v260). His new "too long" may supersede both, but he should confirm.
- His two tanks in wave 1 (v256) can stay.
- He removed the checkpoint push in v259 as "too confusing", so the counter-charge should be a scripted ending, not an objective.

SOURCES
- Left 4 Dead:
  - https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf
  - https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf
  - https://developer.valvesoftware.com/wiki/Left_4_Dead_2/Scripting/Director_Scripts
  - https://developer.valvesoftware.com/wiki/L4D_Level_Design/Finale_Events_Part_1
  - https://developer.valvesoftware.com/wiki/L4D2_Level_Design/Scavenge_Finale
- Gears of War Horde:
  - https://gearsofwar.fandom.com/wiki/Horde_3.0
  - https://primagames.com/eguides/gears-war-3-eguide/multiplayer/horde-mode/horde-basics
  - https://www.destructoid.com/?p=221873
- Halo Firefight:
  - https://davidjcobb.github.io/ReachVariantEditor/concepts/firefight.html
  - https://www.halopedia.org/Firefight_(Halo:_Reach)
  - https://www.halopedia.org/Firefight_(Halo_3:_ODST)
- Into the Breach:
  - https://gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-
  - https://kotaku.com/into-the-breach-the-kotaku-review-1823365331
- Company of Heroes, Carentan Counterattack:
  - https://strategywiki.org/wiki/Company_of_Heroes/Carentan_Counterattack
  - https://www.ludo.guide/guide/company-of-heroes/mission-04-carentan-counterattack
  - https://www.gamepressure.com/companyofheroes/carentan-counterattack/z85b1
- Call of Duty 2, Defending the Pointe: https://www.gamepressure.com/callofduty2/defending-the-pointe/zf159
- Call of Duty 4, Heat: https://portforward.com/games/walkthroughs/Call-of-Duty-4-Modern-Warfare/Mission-13-Heat.htm
- Brothers in Arms:
  - https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/BrothersINarms
  - https://wikipedia.com/wiki/Brothers_in_Arms_(video_game)
- Deep Rock Galactic:
  - https://deeprockgalactic.wiki.gg/wiki/Salvage_Operation
  - https://deeprockgalactic.wiki.gg/wiki/Point_Extraction
- Mass Effect 3:
  - https://primagames.com/eguides/mass-effect-3-eguide/multiplayer/galaxy-at-war/level-strategy
  - https://docs.google.com/document/d/1Y5QS0m72bLLgti_cOmWc_yfOU4LspyJXfdy5htecAMU/pub
- Ghost of Tsushima: Legends:
  - https://twinfinite.net/guides/ghost-of-tsushima-legends-tips-tricks/3/
  - https://iareds.storage.googleapis.com/ghost-of-tsushima-legends-gameplay-faq-with-useful-tips.html
- They Are Billions:
  - https://devtrackers.gg/theyarebillions/p/495c4605-swarm-direction
  - https://forums.factorio.com/viewtopic.php?p=343927
- Kingdom Rush:
  - https://wikily.gg/kingdom-rush/game-modes
  - https://www.gamedeveloper.com/design/kingdom-rush---the-wonderful-campaign-level-design
- Plants vs. Zombies:
  - https://plantsvszombies.wiki.gg/wiki/Progress_bar
  - https://forums.ea.com/discussions/plants-vs-zombies-3-discussion-en/pvz-3---change-how-wave-progression-works/10297487
- Warframe: https://wiki.warframe.com/Endless_Defense
- Killing Floor: https://en.wikipedia.org/wiki/Killing_Floor_(video_game)
- Titanfall 2:
  - https://www.pcgamer.com/titanfall-2-is-getting-a-cooperative-horde-mode-next-week
  - https://kotaku.com/titanfall-2s-free-new-horde-mode-is-a-great-reason-to-r-1797309445
- Orcs Must Die! Deathtrap: https://robotentertainment.com/news-archive/2024/8/15/orcs-must-die-deathtrap-our-new-loop-and-progression-systems
- XCOM 2:
  - https://new.ufopaedia.org/Missions_(XCOM2)
  - https://steamcommunity.com/app/268500/discussions/0/144512526674463958
- StarCraft II, Zero Hour: https://starcraft.fandom.com/wiki/Zero_Hour
- Aliens: Dark Descent: https://www.gameskinny.com/tips/aliens-dark-descent-tips-and-tricks-guide/
- Helldivers 2 and players' complaints about defense missions:
  - https://www.windowscentral.com/gaming/helldivers-2s-automatons-about-to-hand-the-community-its-first-big-l-meager-rewards-bad-mission-design-are-to-blame
  - https://www.videogamer.com/news/helldivers-2-players-demand-these-defense-mission-changes
  - https://steamcommunity.com/app/1202130/discussions/0/598516531140242631

How sure these are:
- www.gamepressure.com and developer.valvesoftware.com could not be opened from this session (outside its allowed network). What I say from them comes from search result summaries.
- Booth's 3-5 s peak and 30-45 s relax are from my memory of his slides; the PDF wasn't opened.
- Most wave numbers come from fan wikis and guides.
- Nothing in this research was played or tested in the game.

### Numbers

CHAPTER 2 NOW (ddcounter.js and dday/CLAUDE.md):
- 7 waves. Men: 19+10, 22+10, 24+12, 29+12, 14+7, 17+7, 19+10. Tanks: 2, 1, 2, 2, 2, 3, 3. Mortars from wave 3, helicopters in waves 5 and 7.
- 10 s to set up, 10 s rests. The command post is lost after 20 s.
- The wave's last men fall back after 25 s without change; its last tanks pull back after 45 s.
- Bots' fights: 461-678 s of game time. Wave 1: 56-67 s.
- Idle fights won all seven waves (v254). The bot won 18 of 18 (v259) and 9 of 9 (v260).
- The hint line is about 100 words.

HOW LONG HOLDOUTS LAST, AND HOW WAVES ARE BUILT:
- Call of Duty 2, Defending the Pointe: relief in about 5 min (one guide).
- Company of Heroes, Carentan Counterattack: 10 min to set up, relief about 4 min after the main assault.
- StarCraft II, Zero Hour: 20 min, with base building.
- Halo Reach Firefight: one round by default, under 20 min. A round is 1 initial, 3 main and 1 boss wave, each wave six squads of one type. Bonus round 60-90 s.
- Halo 3 ODST: 5 waves a round, 3 rounds a set.
- Gears Horde: boss every 10 waves out of 50. Gears 4's Horde Frenzy: 25 waves, boss every 5.
- Killing Floor: Short 4, Medium 7, Long 10 waves. Trader 60 s (90 on Beginner). Boss last.
- Mass Effect 3: 11 waves, objectives on 3, 6 and 10, extraction on 11.
- Ghost of Tsushima Survival: objectives on waves 2, 4, 7, 10 and 13, 3 min each.
- Warframe: stay or extract every 5 waves.
- Titanfall 2 Frontier Defense: 5 waves; Mortar Titans in wave 4, Arc Titans in the last.
- Kingdom Rush: about 1 gold per second left for an early call.
- Left 4 Dead Director (from memory of Booth's slides): peak held 3-5 s, relax 30-45 s.

TARGET SUGGESTED FOR A PHONE: about 5-6 min in all. 4 waves plus a finale, each 60-90 s, first contact within about 5 s, a peak 30-45 s in, wave over at about 85% down, 15 s rests with one choice and a skip, a 0:60 side objective in waves 2 to 4, a retry from the lost wave costing about 90 s or less.

## Chapter 2 is a ~9-minute fight that plays itself. Left completely alone after the start, it won 14 of 30 fights. Something is always happening on the field (an enemy is within 60 m of the line 77% of the time), but the player has almost nothing to decide and nothing on screen tells him what to do. Only two inputs changed the result. (1) A thumb on each tank as it arrives, about 13 taps a fight, raised the wins to 25 of 30. (2) Shelling the blockhouse once, three field-gun shots. The game never asks for anything else. The guns fire by themselves, their men never leave them, medics revive by themselves, and Bravo on its own AI makes 37% of all kills, more than any gun. All four guns are knocked out in every fight, wins included: the nests by about 3.3 min, the field gun and heavy MG by about 6.8 min. The last 60–135 s are played with no gun at all, and in wave 7 that is mostly two helicopters circling while the pill keeps saying "Helicopter! Machine guns on it". Waves 1–6 all have the same shape (~50–76 s, first enemy within 44 m after 10–14 s, a 10 s rest). Three pill texts plus the rest clock fill 97–98% of the screen checks. The ~900-character hint (dcHint) is never shown, because css/style.css:403 hides `.hint` on D-Day. The one instruction about the blockhouse is on screen for 4.0 s, 0.9 s after the player gets control. The default camera never moves and has none of the four guns in view on an upright phone.

Method: I wrote my own probe, modelled on counter-waves-sim.js. It runs the real opening (not ?noseq) on a 390×760 page and steps update(1/30). Every 0.1 s it moves the camera the way the frame loop does (panTick + ddFrame + updateCamera). Every 0.5 s of game time it records distances, enemy counts, who fired, and what is on screen. Every 5 s it reads the DOM after drawOverlay and hud: the #ddObj pill, #dcRest, .hint, #dcBar. It also hooks banner, bigText, bubble, damage (kills by source), ddTankHit, dcFire, burst, dcSpawnWave and dcWaveDone.
Modes:
- idle: no input at all after the start.
- focus: only dcFocus on each tank once it is let loose; the "thumb on a tank" order.
- bot: the existing sim's bot, which also fills empty guns.
- fill: fills empty guns only.
- bh: the field gun fires at the blockhouse from wave 1.
- bhfocus: bh plus focus.
Runs: 30 idle, 30 focus, 12 bot, 6 each of the others. Every run had 0 page errors and 0 tick errors, and nothing in the repository was edited.

Caveat: the bots never play in first person, and slow-mo while giving orders isn't modelled. The big texts sitting over my screenshots are an artefact of running faster than real time (their timers are real-time).

1) LENGTH (from the Chapter 2 tap)
- The opening lasts 37.6 s before the player has control; about 24.5 s of it is talk.
- Wave 1 is spawned at 23.3–23.7 s, during the talk. It is within 60 m of the guns at about 29 s and within 44 m at about 33 s. When control arrives, the nearest wave-1 man is about 32 m from the guns, and the guns stay empty for another 1.5–6.5 s while their men walk to them.
- The fight after control averages 500 s idle and 516 s focus, so 9.0–9.2 min in total. Won fights ran 8.9–10.8 min idle and 8.6–10.3 min focus.
- There are 6 rests of exactly 10.0 s, with the WAVE n IN s clock: 11.4% of the fight.

2) PER WAVE (mean of 30 idle fights; length only for waves that were beaten)
The MG reach is 115 m (DCA.gw.reach), and enemies spawn about 78–110 m from the nearest gun, so they are "in reach" from 0 s in every wave. What matters is when they get close:

| Wave | Length | Rest after | Men (incl. blockhouse) | Tanks | Helis | First within 60 m | First within 44 m | Seconds with enemy within 60 m | Seconds guns firing | Tail (≤2 men left) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 68 s | 10 s | 35 | 2 | 0 | 5.3 s | 9.6 s | 56 | 53 | 7.7 s |
| 2 | 51 s | 10 s | 36 | 1 | 0 | 8.0 s | 13.9 s | 43 | 51 | 5.2 s |
| 3 | 54 s | 10 s | 40 | 2 | 0 | 8.0 s | 14.0 s | 46 | 54 | 5.0 s |
| 4 | 59 s | 10 s | 45 | 2 | 0 | 7.6 s | 13.1 s | 51 | 59 | 7.2 s |
| 5 | 76 s | 10 s | 27 | 2 | 1 | 8.5 s | 13.7 s | 67 | 69 | 6.7 s (+5.3 s helicopter only) |
| 6 | 66 s | 10 s | 28 | 3 | 0 | 8.4 s | 13.5 s | 57 | 39 | 5.6 s |
| 7 | 149 s | – | 34 | 3 | 2 | 8.0 s | 13.0 s | 104 | 42 | 44.6 s helicopter only (69.6 s in focus fights) |

"Seconds guns firing" counts any gun burst within ±1 s. The blockhouse adds 31.9 men a fight; it never came down in the 30 idle fights.

Three named fights, wave start→end in seconds from the Chapter 2 tap:
- Idle seed 7, won: w1 23→93, w2 104→153, w3 163→216, w4 226→280, w5 290→367, w6 377→431, w7 441→599.
- Idle seed 2, lost (everyone down in wave 6): w1 24→90, w2 100→158, w3 168→225, w4 235→294, w5 304→378, w6 388→492.
- Focus seed 7, won: w1 23→93, w2 103→152, w3 162→212, w4 222→277, w5 287→346, w6 356→410, w7 420→580.

3) DEAD TIME
- No enemy man, tank or helicopter within 60 m of any gun or the bank for 23.0% of the fight (focus 23.6%). Rests are 11.4 points of that; the ~8 s approach at the start of each wave and wave 7's helicopter-only stretch make up the rest.
- Counting only men and tanks, it is 29.9% (focus 35.3%).
- Nothing within 115 m of a manned MG: 12.4%.
- No gun burst within ±1 s: 27% of the fight.
- So the field is rarely empty. What's missing is input and change, not enemies.

4) WHAT THE SCREEN ASKS, EVERY 5 s (3,001 checks in 30 idle fights)
Pill:

| Text | Share of checks |
|---|---|
| "Hold the base · N left · M m" | 32% (+2% without the distance) |
| "Tank! Field gun or bazooka · M m" | 29% (focus: 14%) |
| "Helicopter! Machine guns on it · M m" | 25% (focus: 31%) |
| Rest clock "WAVE n IN s" | 11% |
| "They are at the flag" | 1% |

- Only 5.4 distinct texts a fight once the numbers are stripped. The text changes 3.5 times a minute.
- The longest stretch with the same text was 30–170 s, median about 110 s. Example: "Helicopter! Machine guns on it" stays up through wave 7 after every machine gun is destroyed.
- "Man a Gun" with an arrow over the gun row is shown in 100% of checks; it only goes once the player picks a gun (C.picked).
- The hint line is shown in 0 of 3,001 checks. dcHint's text explains everything (tap a gun, the Bravo tab, the cards, a thumb on an enemy, the field gun for tanks, the blockhouse in 3 hits), but css/style.css:403 hides `.hint` on D-Day, and hud.js:85 would only show it with nobody selected, while Alpha is selected from the start.
- The only words about the blockhouse, "More of them come out of the blockhouse. Bring it down with the field gun: three hits.", appear once, at 38.5 s. They are replaced after a median 4.0 s (minimum 2.5 s), by "Tank is knocked out." in 56 of 60 fights.
- "Alpha is on the guns. Tap BRAVO to fight on foot with their tools." appears once, at 45.1 s, for 4.2 s.
- There are 73 banners or big texts per fight after control: 8.9 a minute, one about every 6.7 s. All of them report something that happened; none asks for a choice apart from the blockhouse one. The most frequent:

| Message | Per fight |
|---|---|
| "Tank is knocked out." | 12.8 |
| "Wave n" | 5.7 |
| "Wave n complete" | 5.7 |
| Gun "hit" / "badly hit" / "knocked out" | ~16 |

- The opening's 8 lines of talk say nothing about the guns. The briefing (ddmeta.js's DDM_NEXT) only appears on the base screen between chapters.

5) WHAT PLAYS ITSELF, AND WHAT THE PLAYER DECIDES
What runs by itself:
- The machine guns fire on their own: about 430–650 bursts a fight.
- The field gun fired 42.5 times a fight on its own, 16.2 of them at tanks. It knocked out 8.6 of about 14 tanks; the heavy MG got 2.2 and the other troops' bazookas 2.8.
- A gun's man never leaves it: in all 60 idle and focus fights, a standing gun was without its man for 0 s; the only empty time was about 6 s at the start, while the men walk to their guns. So "A gun is empty", the OFF HIS GUN name tab and BACK ON THE GUN never come up unless the player moves an Alpha man.
- Medics revive on their own ("Pike brought Finch back").
- Bravo fights on its own (ddcSupport).

Kills by source:

| Source | Share of kills |
|---|---|
| Bravo, untouched | 37% |
| Heavy MG | 14% |
| Field gun | 12% |
| MG nest 2 | 8% |
| MG nest 1 | 7% |
| Other troops | 9% |
| Their bazooka men | 6% |
| Alpha men off their guns | 7% |

The four guns together make 41%.

Every gun is knocked out in every fight, 30 of 30 idle and 30 of 30 focus, wins included:

| Gun | Knocked out, after control (idle) | After control (focus) |
|---|---|---|
| MG nest 2 | 186 s | 247 s |
| MG nest 1 | 200 s | 241 s |
| Heavy MG | 390 s | 410 s |
| Field gun | 404 s | 431 s |

Nothing repairs them. That leaves about 200 s with only the field gun and heavy MG, then a mean of 82 s at the end with no gun at all (60–135 s in won fights). In wave 7, the two helicopters then circle with only rifles able to hurt them.

Outcomes:

| Player input | Fights won | Lost in wave |
|---|---|---|
| None at all (idle) | 14 of 30 (47%) | 4 (1), 5 (1), 6 (5), 7 (9); 12 with everyone down, 4 by losing the flag |
| A thumb on each tank, 12.8 taps a fight (focus) | 25 of 30 (83%) | 5, 6, 6, 7, 7 |
| Same, plus filling empty guns (bot) | 10 of 12 | — |
| Idle, on those same seeds 1–12 | 7 of 12 | — |
| Blockhouse shelled from wave 1 (bh) | 4 of 6 | idle on seeds 1–6: 2 of 6 |
| Blockhouse plus tank focus | 4 of 6 | — |
| Filling guns only | 3 of 6 | there is nothing to fill |

The blockhouse never falls without the player (0 of 30 idle). In 8 of 30 focus fights, shells aimed at tanks behind it brought it down. Squad downs per fight: 7.4 idle, 4.5 focus.

So the decisions that change the result are: each tank as it comes (about 14 a fight, 1–3 a wave), and the blockhouse once. Who mans the guns, the firing, the helicopters, revives and Bravo all happen without the player.

6) THE CAMERA
- After the opening it sits at camT (700, 356), zoom 8.5, yaw 0, dd.track null. It never moved in any of the 60 fights, because only a drag or a tab tap moves it.
- On a 390×760 phone, between the pill (y 118) and the top of the gun row (y 640), none of the four guns is on screen. Their screen x positions are −441, −137, 841 and 831 px.
- The ground in view is 8 m wide at the bank, 24 m wide mid-field and 38 m wide 100 m out. The field is 81 m wide.
- The spawn line (y −65 m) sits just above the view, under the pill. The blockhouse is in view, and 90–100% of the tank roads. The bottom of the picture is the command post gate, with Bravo holding beside it.
- Measured during the fights: at least one enemy on screen 82.6% of the time, but only 51% of the living enemies are on screen at any moment.
- A tank is in play for 60% of the fight and is on screen for 61% of that time.
- A helicopter is on screen for 35% of the time it is up; 29% of its circle is in view.
- With the phone on its side (844×390), only MG NEST 2 is in view.
- So the action is on screen, but the guns and the squad the player commands are not. He watches Bravo and the road while his own guns fire from off screen.

### Numbers

Win rate with no input after the start: 14/30 (47%). With only a thumb on each tank (12.8 taps a fight): 25/30 (83%). Bot (also fills guns): 10/12. Blockhouse shelled from wave 1: 4/6; blockhouse + tanks: 4/6; fill guns only: 3/6. On seeds 1–6, idle won 2/6. Blockhouse down: 0/30 idle, 8/30 focus.
Length: opening 37.6 s (wave 1 spawned at 23.5 s, during it). Fight after control: 500 s idle, 516 s focus. Total 9.0 / 9.2 min. Won fights 8.6–10.8 min. Rests 6 × 10.0 s = 11.4%.
Per wave, idle means — length / men / tanks / helis / first within 60 m / first within 44 m: w1 68 s / 35 / 2 / 0 / 5.3 s / 9.6 s; w2 51 / 36 / 1 / 0 / 8.0 / 13.9; w3 54 / 40 / 2 / 0 / 8.0 / 14.0; w4 59 / 45 / 2 / 0 / 7.6 / 13.1; w5 76 / 27 / 2 / 1 / 8.5 / 13.7; w6 66 / 28 / 3 / 0 / 8.4 / 13.5; w7 149 / 34 / 3 / 2 / 8.0 / 13.0, of which 44.6 s is helicopters only (69.6 s with tank focus).
Dead time (no enemy within 60 m): 23.0% (men and tanks only: 29.9%). Nothing within 115 m of a manned MG: 12.4%. No gun firing for 2.5 s or more: 27%.
Screen, 3,001 checks: "Hold the base" 34%, "Tank! Field gun or bazooka" 29%, "Helicopter! Machine guns on it" 25%, rest clock 11%. 5.4 distinct texts a fight; the text changes 3.5 times a minute; the same text holds for up to 30–170 s. Hint line shown 0%. "Man a Gun" shown 100%. Blockhouse instruction: once, at 38.5 s, for 4.0 s. 73 messages a fight (8.9 a minute), including "Tank is knocked out." 12.8 times.
Self-play: 42.5 field-gun shots a fight by itself, 8.6 of 14 tanks killed by it. Gun's man off his gun: 0 s. Kills: Bravo 37%, guns 41%, other troops 15%. All 4 guns knocked out in 60/60 fights (nests ~190–250 s, heavy MG and field gun ~390–430 s after control). No gun left at all for the last 82 s on average (60–135 s in won fights).
Camera: fixed at (700, 356), zoom 8.5, never moved. Guns on screen: 0 of 4 upright, 1 of 4 on its side. ≥1 enemy on screen 82.6% of the time; 51% of the living enemies on screen. Tanks on screen 61% of their time, helicopters 35%. Ground in view 8 m wide at the bank, 24 m mid-field, 38 m at 100 m out, of an 81 m wide field.
Files, all in /tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/ch2/:
- probe.js — the probe (usage: probe.js SEED PORT SECS idle|focus|bot|fill|bh|bhfocus seq [SHOTDIR])
- runq.sh — runs probe jobs two at a time
- analyze.py — per-fight tables
- agg.py — means across seeds
- view.js and view.txt — what the default camera shows
- out-SEED-MODE.json — raw results, one file per fight
- shots/s1-idle-w{1,3,5,7}-*.png and shots/view-*.png — screenshots
