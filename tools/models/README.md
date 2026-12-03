# The game's models, and how each is made

Nothing here runs in the game: these make the data files the game loads (`js/models-data.js`, `js/body-data.js`,
`js/heli-data.js`, `js/surf-data.js`). Sources and licences are in `docs/model-credits.md`.

## The vehicles: `convert.py`

Kenney's kits into `js/models-data.js`. Steps in `docs/model-credits.md`.

## The soldiers' body: `body/`

A rigged, textured figure refitted to the game's own 21-bone skeleton (figure.js's `FB`), so every animation the game has
still drives it. Needs Blender as a Python module (`pip install bpy` into a venv of its own; made with bpy 5.0.1), numpy and
Pillow.

```bash
# the model, in a folder of its own (see the credits for what it is)
curl -L -o DL/Soldier.glb https://raw.githubusercontent.com/mrdoob/three.js/r128/examples/models/gltf/Soldier.glb
# its texture out of the file, repainted for the two sides (img1 is the body's)
python3 -I tools/models/body/glb_images.py DL/Soldier.glb WORK/img
python3 -I tools/models/body/body_tex.py WORK/img/img1.jpg WORK/tex 512
# the mesh refitted to the game's skeleton and rest pose, half its triangles, the fingers curled round a rifle's grip
BL_CURL=1 BL_FOOT=.66 BL_RATIO=.5 BL_IN=DL/Soldier.glb BL_OUT=WORK/body.json VENV/bin/python tools/models/body/bl_body.py
# packed for the game
python3 -I tools/models/body/body_pack.py WORK/body.json WORK/tex js/body-data.js
```

`bl_body.py` moves every vertex with the bone it hangs on: each limb laid along the game's own bone (and scaled to its
length), the torso stretched as one piece between the hips and the neck, the feet shortened a little; the weights of the
model's 60-odd bones are folded into the game's 21. The result is 4,261 vertices and 5,687 triangles a person, one draw call.

## The helicopter: `heli/`

Our own, built by a script: no download.

```bash
BL_OUT=WORK/heli.json [BL_PREVIEW=WORK/pv] VENV/bin/python tools/models/heli/bl_heli.py
python3 -I tools/models/heli/heli_pack.py WORK/heli.json js/heli-data.js
```

`bl_heli.py` lofts the hull from cross-sections, adds the engines, the tail, the wheels, the open cabin and its doors, the
rotor's hub and blades and the tail rotor as parts of their own (so the game can turn them), and bakes the shading in the
creases into the vertex colours. `BL_PREVIEW` also renders it from five sides. Blender's axes to the game's
(x across, y up, z along) is a turn, not a mirror: the triangles keep their winding.

## The surfaces: `surf/`

Small tiling pictures cut from scanned textures (Poly Haven, CC0; which ones: `docs/model-credits.md`), which the game's
shaders lay over the painted ground, the props and the verge (post.js's `surfTex`, `wetGround`, `weather`, `vergeMat`). Needs
numpy and Pillow.

```bash
# the scans' colour pictures at 1k, each set in a folder of its own under DL/t
python3 -I tools/look-proof/fetch.py DL 1k t:asphalt_02 t:concrete_floor_02 t:coast_sand_01 t:green_metal_rust t:rusty_painted_metal t:forrest_ground_01
# packed for the game: name=mode:picture[:options]
python3 -I tools/models/surf/surf_pack.py js/surf-data.js 512 \
  asphalt=g:DL/t/asphalt_02/diff.jpg:std=26,q=66 concrete=g:DL/t/concrete_floor_02/diff.jpg:std=30,q=66 \
  sand=g:DL/t/coast_sand_01/diff.jpg:std=28,q=66 grime=g:DL/t/green_metal_rust/diff.jpg:std=26,flat=.3,q=66 \
  streak=g:DL/t/rusty_painted_metal/diff.jpg:std=34,flat=.5,q=66 veg=c:DL/t/forrest_ground_01/diff.jpg:sat=.7,flat=.5,q=72
```

Mode `g` keeps a scan's brightness only, takes out its broad light and dark (a blur that wraps round the edges, so the tile
still tiles), and puts its mean at mid grey and its contrast at `std`: the game multiplies the paint by it, so the paint's own
colour stays. Mode `c` keeps the colour (the grass). The game reads the tiles by name: asphalt, concrete, sand and grime go
into one texture's four channels, the grass's colour and the streaks into another's.
