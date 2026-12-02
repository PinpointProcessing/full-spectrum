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
gun mount, the lamps, the helicopter and the dinghy are our own.

To add or change one: download the kit from kenney.nl, unzip it into a folder of its own, and run

```bash
python3 -I tools/models/convert.py KITS_DIR js/models-data.js name=kit-folder/model-file,...
```

with every model the game uses in the list (the file is written whole each time).
