#!/bin/bash
# go.sh name cols w h : renders name.json to name.png in the background-safe way
cd /home/user/drive-safe; B=/tmp/claude-0/s/030704002320/scratchpad/more; timeout ${TO:-500} node test/props.cjs $B/$1.png $B/$1.json ${2:-2} ${3:-1600} ${4:-900} > $B/$1.log 2>&1; cat $B/$1.log
