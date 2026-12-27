#!/bin/bash
# job.sh country env look set runs -> t/<...>.txt
cd /home/claude/drive-safe; c=$1; p=""; [ $c = ph ] && p=ph
timeout 200 node test/more.mjs tab ${5:-12} $2 $4 $3 why $p > /home/claude/scratch/more/t/$c.$2.$3.$4.txt 2>&1
