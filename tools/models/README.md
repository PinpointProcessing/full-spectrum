# The game's models, and how each is made

Nothing here runs in the game: these make the data files the game loads (`js/models-data.js`, `js/body-data.js`,
`js/heli-data.js`). Sources and licences are in `docs/model-credits.md`.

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
