. /tmp/claude-0/s/023068509043/scratchpad/ph/env.sh; export PHOUT=/tmp/claude-0/s/023068509043/scratchpad/ph/work2 PHTHREADS=2
for n in r3 r1 r5 r2 r4; do SPP=14 nice -n 12 $PY -B rural.py $n 2>&1 | grep -E "triangles|rror"; done
for n in c1 c3 c4 c2 c6 c5 c7; do SPP=14 nice -n 12 $PY -B city.py $n 2>&1 | grep -E "triangles|rror"; done; echo FIN
