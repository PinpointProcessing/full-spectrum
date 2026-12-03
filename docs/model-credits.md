# Model credits

The vehicle models are from [Kenney](https://www.kenney.nl)'s asset kits, all Creative Commons Zero (public domain):

| In the game | Kenney kit | Model |
| --- | --- | --- |
| The cargo truck (Kilo Relay, Depot 9's yard) | Car Kit | `delivery` |
| The burnt-out car | Car Kit | `sedan` |
| The gun jeep (a pickup with our own gun mount and crew) | Car Kit | `truck` |
| The train's locomotive | Train Kit | `train-diesel-box-a` |
| Its flatcars | Train Kit | `train-carriage-flatbed` |
| The refrigerated car | Train Kit | `train-carriage-container-green` |
| The guard van | Train Kit | `train-carriage-box` |

They are converted offline by `tools/models/convert.py` into `js/models-data.js` (positions, normals and the kit's palette baked
into vertex colours; no textures or loaders at run time) and repainted and built by `js/models.js`. The loads on the train, the
gun mount, the lamps and the dinghy are our own.

To add or change one: download the kit from kenney.nl, unzip it into a folder of its own, and run

```bash
python3 -I tools/models/convert.py KITS_DIR js/models-data.js name=kit-folder/model-file,...
```

with every model the game uses in the list (the file is written whole each time).

## The soldiers' body (since v132)

The squad and the hostiles are drawn on one rigged, textured figure: `Soldier.glb` from the examples of three.js r128
(`https://github.com/mrdoob/three.js/blob/r128/examples/models/gltf/Soldier.glb`). three.js's own example page credits it as
"model from mixamo.com"; its parts are named `vanguard_Mesh` and `vanguard_visor`, so it is Mixamo's character Vanguard.
Mixamo belongs to Adobe.

What we do with it: the mesh is refitted offline to the game's own skeleton and cut to half its triangles, its texture is
repainted (olive drab for the squad, coyote brown for the hostiles, its stripes made a mask the game tints in the team's
colour), and the result is packed into `js/body-data.js`. None of its animations are used: the game's own drive it. Steps in
`tools/models/README.md`.

Its licence, as far as it could be checked from here: Mixamo's characters are understood to be free to use in games,
commercial ones too, without royalties, and not to be handed on as raw assets. Adobe's own page saying so could not be opened
from the session this was made in, so that sentence is from memory, not from the source. **Before the game is sold or
published for real, read Adobe's Mixamo terms, or swap the body for one made for this game.** It is an armoured trooper, a
little futuristic for a modern setting, which is a second reason it may be replaced.

## The helicopter (since v132)

Our own model: built by a script in Blender (`tools/models/heli/bl_heli.py`), no download, nothing to credit.

## The surfaces (since v133)

The grain of the ground, the wear on what's built and the grass are cut from scanned textures by
[Poly Haven](https://polyhaven.com), all Creative Commons Zero (public domain):

| In the game | Poly Haven texture | Used as |
| --- | --- | --- |
| Asphalt (yards, roads) | `asphalt_02` | a grey tile: its grain |
| Concrete (pads, slabs, quays) | `concrete_floor_02` | a grey tile: its grain |
| Sand (the beaches) | `coast_sand_01` | a grey tile: its grain; the bare earth in the grass too |
| Grime on tops, the patches in the grass | `green_metal_rust` | a grey tile |
| Rain streaks down walls, crates, containers | `rusty_painted_metal` | a grey tile |
| Grass and leaf litter (the scrub, the verge) | `forrest_ground_01` | a colour tile |

Only each scan's colour picture is used, shrunk to 512 px, and for the grey ones only its brightness with the broad light and
dark taken out: `tools/models/surf/surf_pack.py` packs them into `js/surf-data.js` (about 440 KB), and the game's shaders lay
them by where a point is in the world (post.js). Steps in `tools/models/README.md`.

The trees, the undergrowth and the mist are our own: drawn by the game when it starts (terrain.js's `foliageTex`, post.js's
`mistTex`), nothing downloaded.

## The tests' font

`tools/tests/vendor/fonts` holds Chakra Petch (Cadson Demak; SIL Open Font License 1.1, `OFL.txt` beside it; from Google's
fonts repository). The game itself still asks Google Fonts for it; the copy is only handed to the test browser, so a test that
measures whether words fit measures them in the letters a player sees.
