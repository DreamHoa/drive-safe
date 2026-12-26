#!/bin/bash
# t.sh out names [size]: stills into world/<out>
cd /tmp/claude-0/s/023068509043/scratchpad/world; WxH=${3:-1280x720} NODE_PATH=/opt/node-tools/node_modules timeout 580 node /home/user/drive-safe/test/mirrors.cjs /tmp/claude-0/s/023068509043/scratchpad/world/$1 $2
