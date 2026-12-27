cd /home/user/drive-safe; O=/tmp/claude-0/s/652448468891/scratchpad/sim; N=${1:-10}
printf '%s\n' "hwy cn" "hwy ph" "city cn" "rural cn" "city ph" "rural ph" | xargs -P 4 -L 1 bash -c 'node test/fair.mjs $0 '$N' - $1 why > '$O'/fair_$0_$1.txt 2>&1'
