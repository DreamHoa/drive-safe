. /tmp/claude-0/s/030704002320/scratchpad/ph/env.sh; export PHTHREADS=3; until grep -q FIN2 /tmp/claude-0/s/030704002320/scratchpad/ph/hq2.log; do sleep 3; done
SPP=20 nice -n 15 $PY -B sky.py 2>&1 | grep -E "triangles|rror"; SPP=16 nice -n 15 $PY -B props.py 2>&1 | grep -E "triangles|rror";  date +%T; echo FIN3
