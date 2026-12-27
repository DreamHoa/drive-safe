import {LAID} from '/home/user/drive-safe/site/js/sim/countries/ph-plots.js';
for(const id of 'AB')for(const s of [1,-1])console.log(id,s,LAID[id][s].map((e,i)=>`${i}:${e.kind}@${Math.round(e.a-120)}`).join(' '))
