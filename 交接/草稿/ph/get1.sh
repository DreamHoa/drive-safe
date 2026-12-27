while read c n k s; do python3 -I cat.py "$c" $n $k $s > ref/$n.log 2>&1; python3 -I sheet.py $n; done <<'E'
Aliaga-Santo_Domingo_Bypass_Road prov1 8 0
Cuyapo-Guimba,_Nueva_Ecija_Road prov2 8 0
Streets_in_Manila manila 12 0
España_Boulevard espana 12 0
Quezon_Avenue qave 8 0
Utility_poles_in_the_Philippines poles 12 0
Sari-sari_stores sari 12 0
North_Luzon_Expressway_(Pulilan_segment) nlex1 8 0
South_Luzon_Expressway slex 8 0
E
echo ALLDONE
