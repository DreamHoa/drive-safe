. /tmp/claude-0/s/030704002320/scratchpad/ph/env.sh; export PHTHREADS=3
for n in r1 r2 r3 r4 r5; do SPP=14 nice -n 15 $PY -B rural.py $n 2>&1 | grep -E "triangles|rror"; date +%T; done
for n in c1 c2 c3 c4 c5 c6 c7; do SPP=14 nice -n 15 $PY -B city.py $n 2>&1 | grep -E "triangles|rror"; date +%T; done
SPP=20 nice -n 15 $PY -B sky.py 2>&1 | grep -E "triangles|rror"; SPP=16 nice -n 15 $PY -B props.py 2>&1 | grep -E "triangles|rror"; nice $PY -B plants.py; date +%T; echo FIN
