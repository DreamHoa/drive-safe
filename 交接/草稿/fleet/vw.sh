#!/bin/bash
# vw.sh key exclude cams W H S opts...
cd "$(dirname "$0")"; mkdir -p v; k=$1; shift; ex=$1; shift; c=$1; shift
timeout 900 ../bv/bin/python -I vw.py g/$k/m.glb v/$k "$ex" "$c" "$@" 2>&1 | grep -E "OBJ|SIZE|Error" 
