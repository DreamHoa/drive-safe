#!/bin/bash
# rn.sh key... : render g/<key>/m.glb to r/<key>_{0,1,2}.png, two at a time
cd "$(dirname "$0")"; mkdir -p r
printf '%s\n' "$@" | xargs -P2 -I{} sh -c '[ -s r/{}.json ] || timeout 900 ../bv/bin/python -I rn.py g/{}/m.glb r/{} > r/{}.log 2>&1 || echo FAIL {}'
