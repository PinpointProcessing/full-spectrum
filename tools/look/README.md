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
| `pair.py BEFOREDIR NOWDIR OUT.jpg name...` | the same shots from two sets side by side |
| `sheet132.py BEFOREDIR NOWDIR OUT.jpg` | the before / now sheet in `docs/drafts/v132-look.jpg` |

```bash
NODE_PATH=$(npm root -g) node tools/look/shots.js . /tmp/now 9790 "" 2
```

A pose only moves while it's drawn (figure.js eases it by the game's clock), so a tool that steps `update` by hand calls
`syncUnits(simT)` after every step; and the water's clock is the frame's time, so a tool that wants the same water twice
passes `render` the same time.
