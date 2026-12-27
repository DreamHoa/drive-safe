# batch.sh out dir env country from to step : runs sp.mjs in chunks
cd /tmp/claude-0/s/652448468891/scratchpad/sim; node sp.mjs $2 $3 $5 $6 $4 > $1 2>&1
