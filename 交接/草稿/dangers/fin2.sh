cd /home/user/drive-safe; M=/tmp/claude-0/s/030704002320/scratchpad/more
until grep -q ALLDONE $M/final.txt; do sleep 3; done
timeout 500 node test/more.mjs water_rock 10
timeout 900 node $M/cause.mjs hwy 40 1
timeout 600 node $M/cause.mjs hwy 20 0
timeout 600 node $M/cause.mjs rural 20 0
timeout 600 node $M/cause.mjs city 20 0
echo ALLDONE
