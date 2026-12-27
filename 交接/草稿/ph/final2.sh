. /tmp/claude-0/s/030704002320/scratchpad/ph/env.sh; export PHOUT=/tmp/claude-0/s/030704002320/scratchpad/ph/work2 PHTHREADS=2
SPP=20 nice -n 12 $PY -B sky.py 2>&1 | grep -E "triangles|rror"; SPP=16 nice -n 12 $PY -B props.py 2>&1 | grep -E "triangles|rror"; echo FIN
