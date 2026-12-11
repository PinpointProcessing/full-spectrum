# The draft camera views' tools

Behind `js/camview.js` (v135: the VIEW button, Map / Squad / Low / Shoulder; a draft for Bryan to try, not a finished feature).
The test is `tools/tests/v135-view.js`; these make the pictures and the numbers. Run from this folder, one browser at a time:

    NODE_PATH=$(npm root -g) node shots.js ../../.. OUT 9873 l1-gate,l1-fight today,squad,mid,ots 2

- `scenes.js` the set-ups: Kilo Relay's gate and the fight in its yard, Hollis Station's cove, the fight in its yard and the power
  cut, Depot 9's bridge, the fight there and the production hall, the lab, two looking south. Each: how it starts, where the men
  stand, the map view's own camera there (`today`).
- `shots.js ROOT OUT [PORT] [scenes] [views] [dpr]` every scene from the map view (`today`) and each draft view at 390 x 844
  with the HUD on (`W=` and `H=` for another page). In the page a view is chosen as the button does it: `camvSet('squad'|'mid'|'ots'|null)`.
- `measure.js ROOT OUT.json [PORT] [scenes] [views]` per scene and view: a frame's draw calls and triangles (tier 1), the camera's
  place and lens, tap error and one finger's size on the ground at 5, 15 and 30 m, how much of the walkable ground ahead can be
  tapped, how many of the hostiles within 45 m and of our own men are in the picture. `mtab.py OUT.json` prints it as tables.
- `walk.js ROOT [PORT] [levels] [views]` the camera walked through each map at 60 steps a second: inside anything, slid, pulled in,
  the biggest move and turn in a step (the test does the same walk and fails on any of them).
- `orders.js` real taps in each view (the two-tap move, a silent volley, focus fire); written for the first prototype's `?cam=`
  flag and not brought up to the button since.
- `sheet.py OUT.jpg "TITLE" "SUBTITLE" "row label|img,img,img,img" ...` the sheet (rows = scenes, columns = views; `COLS=`,
  `COLSUB=`, `CAPS=` name the columns); `tile.py` a plain contact sheet.

With the frame loop stopped a tool has to step the view itself, as a frame does: `update(dt); syncUnits(simT); followTick(dt);
camvTick(dt); if(camPan)panTick(dt); updateCamera();`. The game's own camera moves hand the view back to Map for as long as they
last and for up to 6 s after one that went somewhere (`CAMV.seq`); a tool that drops a pan (`camPan=null`) clears `CAMV.seq` and
`camShowT` too, or the view waits.
