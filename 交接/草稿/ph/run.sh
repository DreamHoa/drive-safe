. /tmp/claude-0/s/030704002320/scratchpad/ph/env.sh; f=$1; shift
for n in $@; do SPP=${SPP:-8} $PY -B $f $n 2>&1 | grep -E "triangles|Error|error|line" ; done; echo FIN
