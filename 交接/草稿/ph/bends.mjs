import * as R from '/home/user/drive-safe/site/js/sim/road.js';
for (const e of ['city','rural','hwy']) { console.log(e, R.bends(e,'ph').map(b=>`${Math.round(b.s)}-${Math.round(b.end)} r${Math.round(b.r)} t${Math.round(b.turn)}`).join(' | ')); }
