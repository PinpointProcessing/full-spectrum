# Pictures of the game, for judging its look

Each starts the game in a headless browser (Playwright, software WebGL: slow, fine for stills) through `tools/tests/harness.js`
and writes PNGs. `ROOT` is the game's folder, so a second copy of it (the commit before, say) gives the "before" set.

| Tool | What it takes |
| --- | --- |
| `shots.js ROOT OUT [PORT] [only,comma] [dpr]` | the set at phone size: Level 1's helicopter in, hovering and off, the beach, the squad close up, the river, a run, the yard; Level 2's landing and cove; Level 3's canal and dock |
| `poses.js ROOT OUT.png [PORT]` | the soldiers close up in the game's poses: standing, aiming, on the move, down and dead and in the boat, carrying and throwing, from the other side (`Z=` the zoom) |
| `helichk.js ROOT OUT [PORT] [dpr]` | the helicopter's two flights stepped 60 times a second: the largest change from one step to the next, and pictures along the way |
| `wtune.js ROOT OUT [PORT]` | the water's glints at several settings side by side (`VARS='swell,tightness,brightness,calm share;...'`, post.js's `uGl`) |
| `wwide.js ROOT OUT [PORT]` | open water on a wide screen and a phone, the camera turned toward the moon too |
| `views.js ROOT OUT [PORT] [only,comma] [dpr]` | the scenery from several sides on all three maps (seven views of Level 1, six of Level 2, eight of Level 3: top down, turned, tilted low, wide); `MAP=1` keeps only the map's part of the screen, `SEEN=1` shows every hostile, `PRE='js'` runs something in the page first |
| `perf.js ROOT [PORT]` | what a frame costs on each map: draw calls, triangles, textures, shader programs and how long the map took to build (`GFX=0` a slow phone's tier, `GFX=1` a phone's) |
| `pair.py BEFOREDIR NOWDIR OUT.jpg name...` | the same shots from two sets side by side |
| `sheet132.py BEFOREDIR NOWDIR OUT.jpg` | the before / now sheet in `docs/drafts/v132-look.jpg` |
| `sheet133.py BEFOREDIR NOWDIR OUT.jpg` | the before / now sheet in `docs/drafts/v133-look.jpg`, from two sets of `views.js` pictures taken with `MAP=1` |

```bash
NODE_PATH=$(npm root -g) node tools/look/shots.js . /tmp/now 9790 "" 2
```

A pose only moves while it's drawn (figure.js eases it by the game's clock), so a tool that steps `update` by hand calls
`syncUnits(simT)` after every step; and the water's clock is the frame's time, so a tool that wants the same water twice
passes `render` the same time.

A look judged from one side isn't judged (v132's water was fine from the south and a white sheet turned north-east), so
`views.js` turns and tilts the camera on every map; set an older copy of the game beside this one (`git archive COMMIT | tar -x -C DIR`)
for the before set, and `perf.js` on both for what the change cost.

## The map draft (v139)

`mapdraft/dump.js PORT ROOT OUT.json` starts Depot 9 in a headless page and writes what the game built: every object, the guards
(where, which way, their walks), the lamps, the squad ashore, the ways out, the C4 spots. `mapdraft/draw.js OUT.json OUT.jpg`
draws Draft N from it: the map as it is on the left of a dotted line, the new ground east of it (the power station and the radio
tower, their men and walks, the road on to the east gate, the canal's pipe and plank bridge, the pylons) written into the script
by hand, with the notes under it (`docs/map-draft-N.jpg`). The draft was built in v140 (`docs/drafts/v140-map.jpg`), so from
then on the game's own map has that ground and the script would draw its sketch over it: to draw Draft N again, dump from a
copy of v139 (`git archive 5c124b5 | tar -x -C DIR`).

```bash
NODE_PATH=$(npm root -g) node tools/look/mapdraft/dump.js 9795 . /tmp/depot.json
NODE_PATH=$(npm root -g) node tools/look/mapdraft/draw.js /tmp/depot.json /tmp/draft.jpg
```
