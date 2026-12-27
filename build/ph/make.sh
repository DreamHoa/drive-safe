#!/bin/bash
# Rebuild all Philippine assets (about 20 minutes on 3 threads, 45 on 2).   make.sh <work folder> <python with bpy> <node_modules with gltf-transform>
# To redo one thing: run its line alone with the same variables, then the last four lines.
set -e; W=$1; PY=$2; NM=$3; H=$(cd "$(dirname "$0")" && pwd); S=$H/../../site; export PHTEX=$W/tex PHOUT=$W/raw PHTHREADS=${PHTHREADS:-2}; mkdir -p "$PHOUT" "$W/npm" "$S/models/ph" "$S/img/ph"; cd "$H"
[ -d "$W/tex" ] || python3 -I get.py "$W"
for n in r1 r2 r3 r4 r5; do SPP=${SPP:-14} $PY -B rural.py $n; done; for n in c1 c2 c3 c4 c5 c6 c7; do SPP=${SPP:-14} $PY -B city.py $n; done; SPP=${SPP:-20} $PY -B sky.py; SPP=${SPP:-16} $PY -B props.py; SPP=${SPP:-20} $PY -B veh.py; $PY -B plants.py; $PY -B trees.py
python3 -I signs.py "$W/fonts" "$S/img/ph"; python3 -B leaves_post.py "$PHOUT" "$S/img/ph" "$PHTEX"
EXT=.png python3 -B post.py "$PHOUT" "$W/fin" c1 c2 c3 c4 c5 c6 c7 r1 r2 r3 r4 r5; python3 -B atlas.py "$W/fin" "$S/img/ph"; for n in city rural; do python3 -B shops.py "$S/img/ph/$n.webp" "$S/img/ph/$n.webp"; done
python3 -B post.py "$PHOUT" "$S/img/ph" props sky:1:82 veh:.75
ln -sfn "$NM" "$W/npm/node_modules"; cp pack.mjs "$W/npm/"; node "$W/npm/pack.mjs" "$PHOUT" "$S/models/ph"
