cd /home/user/drive-safe
for i in unlit pothole_rural,water_rock pothole_hwy closure,narrow debris,stopped; do timeout 1200 node test/more.mjs wx 16 $i; done
timeout 600 node test/fair.mjs rural 12 cargo
for p in car behind rush traffic kinds; do timeout 600 node test/sim.test.mjs $p; echo "== $p $?"; done
echo ALLDONE
