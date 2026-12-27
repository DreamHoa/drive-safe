. /tmp/claude-0/s/030704002320/scratchpad/ph/env.sh; export PHTHREADS=3; until grep -q FIN /tmp/claude-0/s/030704002320/scratchpad/ph/hq.log; do sleep 3; done
SPP=20 nice -n 15 $PY -B veh.py 2>&1 | grep -E "triangles|rror"; nice $PY -B trees.py; date +%T; echo FIN2
