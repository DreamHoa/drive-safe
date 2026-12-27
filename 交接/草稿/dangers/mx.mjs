import { byId, laneOf, leader, gapTo, KMH } from '/home/user/drive-safe/site/js/sim.js'; import { drive } from '/home/user/drive-safe/test/driver.mjs';
const id=process.argv[2]||'missed_exit',n=+(process.argv[3]||8),q={}; const d=byId[id],arm=d.arm;
const inc=(k)=>q[k]=(q[k]||0)+1;
d.arm=(S,E)=>{const r=arm(S,E); if(r!==false){inc('armed');return r;} const e=S.ego,y=laneOf(S,e.x);
 if(e.v<16) return inc('slow'),r; if(S.actors.some(a=>a.kind==='slip'&&a.s>e.s-200)) return inc('slip near'),r;
 const c=S.actors.filter(a=>a.role==='traffic'&&!a.script&&!a.lat&&a.s>e.s&&a.x-y<1&&a.x-y>-4.5&&gapTo(S,a)>0&&gapTo(S,a)<75+Math.max(0,e.v-a.u)*6); if(!c.length) return inc('nobody ahead'),r; const s=c.filter(a=>!a.big); if(!s.length) return inc('only big'),r; if(!s.some(a=>a.u>17)) return inc('they are slow'),r; inc('gap or right side busy'); return r;};
for(let i=1;i<=n;i++) drive({env:'hwy',only:id,look:'day',seed:i*31+5,speed:108,head:2,r:1.2,looks:true,wander:14,time:60}); console.log(q);
