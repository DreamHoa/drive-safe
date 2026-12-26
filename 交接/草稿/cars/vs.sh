#!/bin/bash
# vs.sh out query
cd /tmp/claude-0/s/023068509043/scratchpad/cars; timeout 118 node shot.cjs "http://localhost:8132/_s/v.html?$2" $1 | grep -v Driver
