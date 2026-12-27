# sh.sh <out> <scenes json>  -> stills without the car
cd /tmp/claude-0/s/030704002320/scratchpad/ph; o=$1; shift; SCENES="$1" WxH=${2:-1280x720} timeout 110 node /tmp/claude-0/s/030704002320/scratchpad/ph/tree/test/ph.cjs $PWD/$o all
