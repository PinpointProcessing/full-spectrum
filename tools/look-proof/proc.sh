#!/bin/bash
# simplify Poly Haven models to game budgets (ratio: the share of vertices kept; 1 copies it as it is):
# GT=path/to/gltf-transform proc.sh IN_DIR OUT_DIR name:ratio:error ...
IN=$1; OUT=$2; shift 2; GT=${GT:-gltf-transform}   # (npm i @gltf-transform/cli somewhere outside the repo, then GT=.../node_modules/.bin/gltf-transform)
mkdir -p "$OUT"
for spec in "$@"; do
  IFS=: read -r name ratio err <<< "$spec"
  src="$IN/$name/$name.gltf"; tmp="$OUT/_$name.glb"; dst="$OUT/$name.glb"
  if [ "$ratio" = "1" ]; then "$GT" copy "$src" "$dst" >/dev/null 2>&1
  else "$GT" weld "$src" "$tmp" >/dev/null 2>&1 && "$GT" simplify "$tmp" "$dst" --ratio "$ratio" --error "$err" >/dev/null 2>&1; rm -f "$tmp"; fi
  [ -f "$dst" ] && echo "$name $(stat -c %s "$dst")" || echo "$name FAILED"
done
