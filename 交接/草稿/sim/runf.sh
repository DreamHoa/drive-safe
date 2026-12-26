cd /home/user/drive-safe; D=/tmp/claude-0/s/023068509043/scratchpad/sim
for e in ${2:-hwy city rural}; do timeout 100 node test/fair.mjs $e ${1:-5} ${3:-core} > $D/f_$e.txt 2>&1 & done; wait; cat $D/f_*
