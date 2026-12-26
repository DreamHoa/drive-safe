#!/bin/bash
# all.sh N ids... : run each kind, 3 at a time
cd /home/claude/drive-safe; n=$1; shift; printf "%s\n" "$@" | xargs -P 3 -I{} sh -c "timeout 300 node test/more.mjs {} $n | head -n -1"
