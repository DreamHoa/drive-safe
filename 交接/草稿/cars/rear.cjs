// four cars x day/night x brake: scenes for mirrors.cjs, 10.6 m between centres = about 5.5 m of road between bumpers
const o={};for(const [k,c] of [['sedanL',0xb0b0b0],['ev',0xb0b0b0],['evsuv',0xb0b0b0],['suv',0xb0b0b0]])for(const n of [0,1])for(const b of [0,1])o[k+(n?'_n':'_d')+(b?'_b':'')]={env:'city',look:n?'night':'day',cars:[[k,0,10.6,{color:c,brake:!!b}]]};console.log(JSON.stringify(o));
