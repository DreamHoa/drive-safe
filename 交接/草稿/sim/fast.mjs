import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { ahead } from '/home/claude/drive-safe/site/js/traffic.js';
const tr={};let sp=0;drive({env:'hwy',seed:+(process.argv[2]||7),speed:108,head:2,r:1.2,looks:true,wander:6,time:90,each:(S)=>{S.next=1e9;for(const a of S.actors)if(a.v0>147/3.6){if(!tr[a.id]){tr[a.id]=[];tr[a.id].l=-9}if(S.t-tr[a.id].l>2){tr[a.id].l=S.t;const f=ahead(S,a,a.s,a.x,1);tr[a.id].push(`${(a.s-S.ego.s).toFixed(0)}:${(a.u*3.6).toFixed(0)}x${a.x.toFixed(0)}g${f?f.g.toFixed(0):'-'}v${f?(f.v*3.6).toFixed(0):''}`)}}}});
for(const k in tr)console.log(k,tr[k].slice(0,14).join(' '));
