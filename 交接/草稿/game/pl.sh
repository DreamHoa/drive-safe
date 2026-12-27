#!/bin/bash
# pl.sh name parts
cd /home/user/drive-safe; export NODE_PATH=$(npm root -g); D=/tmp/claude-0/s/652448468891/scratchpad/game; mkdir -p $D/$1
s=$(date +%s); node test/play.cjs $D/$1 $2 > $D/$1.log 2>&1; echo "exit $? in $(( $(date +%s)-s ))s" >> $D/$1.log
