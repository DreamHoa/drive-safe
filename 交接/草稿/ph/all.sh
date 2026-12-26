while read c n k s; do python3 cat.py "$c" $n $k $s | cut -c1-1500 > ref/$n.log 2>&1; python3 sheet.py $n; echo $n; done <<'L'
Sari-sari_stores sari 12 0
Utility_poles_in_the_Philippines poles 12 0
Waiting_sheds_in_the_Philippines shed 12 0
Streets_in_Manila manila 16 0
Road_signs_in_the_Philippines signs 16 0
Aliaga-Santo_Domingo_Bypass_Road prov1 8 0
Cuyapo-Guimba,_Nueva_Ecija_Road prov2 8 0
North_Luzon_Expressway_(Pulilan_segment) nlex1 12 0
España_Boulevard espana 12 0
Quezon_Avenue qave 12 0
Skyway_Stage_3 skyway 8 0
South_Luzon_Expressway slex 12 0
L
echo ALLDONE
