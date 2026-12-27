cd /home/user/drive-safe; S=/tmp/claude-0/s/030704002320/scratchpad; export NODE_PATH=/opt/node-tools/node_modules
node test/sim.test.mjs traffic > $S/cars/traffic.log 2>&1; echo "exit $?" >> $S/cars/traffic.log
PORT=8171 node test/play.cjs $S/cars/play keys,crash,replay > $S/cars/play.log 2>&1; echo "exit $?" >> $S/cars/play.log
node $S/cars/page.cjs $S/cars/final/ > $S/cars/page.log 2>&1; echo "exit $?" >> $S/cars/page.log
