cd /home/user/drive-safe; D=/tmp/claude-0/s/652448468891/scratchpad/more
if [ $1 = cn ]; then node test/more.mjs tab 12 rural - day,rain,night why > $D/f_cn_rural.txt 2>&1; node test/more.mjs tab 12 hwy dog,runner,cut_in day,rain,night why > $D/f_cn_hwy.txt 2>&1; node test/more.mjs tab 12 city - day,rain,night why > $D/f_cn_city.txt 2>&1
else node test/more.mjs tab 12 rural - day,rain,night why ph > $D/f_ph_rural.txt 2>&1; node test/more.mjs tab 12 city - day,rain,night why ph > $D/f_ph_city.txt 2>&1; node test/more.mjs tab 12 hwy - day,rain,night why ph > $D/f_ph_hwy.txt 2>&1; fi
