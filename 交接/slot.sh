#!/bin/bash
# Software 3D takes every core. Run each browser job through this: only 2 at a time, the others wait their turn.
#   bash 交接/slot.sh node test/props.cjs out.png narrow
R=$(cd "$(dirname "$0")/.." && pwd)
while :; do for n in 1 2; do exec 8>"$R/.git/ds-slot$n"; flock -n 8 && { "$@"; exit $?; }; done; sleep 2; done
