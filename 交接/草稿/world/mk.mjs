import fs from 'fs';
const hw=[['sedan',0,45],['truck',3.75,90],['suv',-3.75,70],['sedan',0,-35],['suv',-3.75,-60],['truck',3.75,-70]];
const ru=[['suv',0,35],['sedan',-3.5,50,{h:Math.PI}],['sedan',0,-20],['truck',0,-45]];
const st=[['taxi',0,22],['bus',-3.3,38],['sedan',2.95,14,{role:'parked'}],['sedan',-6.6,30,{h:Math.PI}],['taxi',0,-14],['bus',-3.3,-30],['person',6,16,{u:1.3,role:'walker'}]];
const s={
 h0:{s:800,cars:hw},h1:{s:1150,cars:hw},h2:{s:10280,cars:hw},h3:{s:10560,cars:hw},htop:{s:10560,cars:hw,top:[90,90,60]},
 r0:{env:'rural',s:2140,cars:ru},r1:{env:'rural',s:2450,cars:ru},r2:{env:'rural',s:1975,cars:ru},r3:{env:'rural',s:2050,cars:ru},r2n:{env:'rural',s:1985,look:'night',cars:ru},r3w:{env:'rural',s:2050,look:'rain',cars:ru},rtop:{env:'rural',s:2050,cars:ru,top:[60,90,25]},
 c0:{env:'city',s:400,cars:st},c1:{env:'city',s:800,cars:st},c2:{env:'city',s:2235,cars:st},c3:{env:'city',s:2285,cars:st},ctop:{env:'city',s:2285,cars:st,top:[60,95,25]},
 p2:{country:'ph',env:'rural',s:600,cars:ru},p3:{country:'ph',env:'rural',s:670,cars:ru},ptop:{country:'ph',env:'rural',s:670,cars:ru,top:[60,90,25]},
};
Object.assign(s,{hw:{s:10085,cars:hw},rw:{env:"rural",s:1935,cars:ru},cw:{env:"city",s:2198,cars:st},c4:{env:"city",s:6580,cars:st},c4b:{env:"city",s:6625,cars:st}});
Object.assign(s,{Lr3:{...s.r3,side:'L'},Lc3:{...s.c3,side:'L'},Lh3:{...s.h3,side:'L'},Lrw:{...s.rw,side:'L'}});
for(const k of ['h3','r3','c3','p3','r3w'])s[k+'rep']={...s[k],rep:1,ego:{psi:s[k].env==='hwy'?0:.02}};
for(const k of ['r2n','r3w'])s[k].big=1;
Object.assign(s,{c1w:{...s.c1,look:'rain'}});delete s.r3w.big;
fs.writeFileSync('sc.json',JSON.stringify(s));
