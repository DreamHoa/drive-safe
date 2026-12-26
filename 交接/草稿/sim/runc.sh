cd /home/claude/drive-safe; D=/home/claude/scratch/sim
for e in ${2:-hwy city rural}; do timeout 100 node test/cover.mjs $e ${1:-10} ${3:-max} ${4:-core} > $D/c_$e.txt 2>&1 & done; wait; cat $D/c_*
