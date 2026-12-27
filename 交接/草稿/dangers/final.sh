cd /home/user/drive-safe
for i in blind_spot bus_pull water_rock; do timeout 500 node test/more.mjs $i 10; done
for i in pothole_hwy water_rock closure pothole_rural narrow unlit debris,stopped; do timeout 900 node test/more.mjs wx 16 $i; done
timeout 600 node test/fair.mjs rural 24 cargo,debris,stopped; timeout 600 node test/fair.mjs hwy 12 cargo,debris,stopped
for p in car behind rush traffic kinds; do timeout 600 node test/sim.test.mjs $p; echo "== $p $?"; done
echo ALLDONE
