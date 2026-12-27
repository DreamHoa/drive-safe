#!/bin/bash
# run.sh name... : one after the other
cd /home/user/drive-safe; D=/tmp/claude-0/s/652448468891/scratchpad/more
for n in "$@"; do bash 交接/slot.sh node test/props.cjs $D/$n.png $D/$n.json 2 960 540 > $D/$n.log 2>&1; done
