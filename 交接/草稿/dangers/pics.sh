#!/bin/bash
# pics.sh name cols w h : renders name.json to name.png
cd /home/claude/drive-safe; B=/tmp/claude-0/s/023068509043/scratchpad/more; timeout 400 node test/props.cjs $B/$1.png "$(cat $B/$1.json)" ${2:-2} ${3:-800} ${4:-500} > $B/$1.log 2>&1; echo done >> $B/$1.log
