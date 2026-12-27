#!/bin/bash
# mk.sh car...   bake and pack one after another
S=/tmp/claude-0/s/030704002320/scratchpad; cd /home/user/drive-safe
for n in "$@"; do case $n in
 evgt) a="build/evgt.py -- $S/cars/src/evgt.glb $S/cars/src/seats.pkl $S/cars/w";;
 psedan) a="build/psedan.py -- $S/cars/src/s90.glb $S/cars/src/seats.pkl $S/cars/w";;
 evsuv) a="build/suvs.py -- $S/cars/src/q7.glb $S/cars/w evsuv";;
 csuv) a="build/suvs.py -- $S/cars/src/tucson.glb $S/cars/w csuv";; esac
nice -n 2 $S/bv/bin/python -I $a > $S/cars/w/$n.log 2>&1 && PKG=$S/npm node build/carpack.mjs $S/cars/w $n >> $S/cars/w/$n.log 2>&1; echo "$n: $(tail -1 $S/cars/w/$n.log | cut -c1-220)"; done
