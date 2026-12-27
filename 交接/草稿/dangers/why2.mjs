import { byId, laneOf, leader, gapTo } from '/home/user/drive-safe/site/js/sim.js'; import { drive } from '/home/user/drive-safe/test/driver.mjs';
// how each arming ended + why cancelled
const [,,id,env,n=14]=process.argv, sp={hwy:108,city:45,rural:66}[env]; const d=byId[id],arm=d.arm,tick=d.tick;let q={},cur; const inc=(k)=>q[k]=(q[k]||0)+1; let never=0,armedT=0,tot=0;
d.arm=(S,E)=>{const r=arm(S,E); if(r!==false){inc('ARM');E._x=laneOf(S,S.ego.x);} return r;};
d.tick=(S,E,tt)=>{const was=S.ev; const o=E.onset; tick(S,E,tt); if(was&&!S.ev&&o===null) inc(E.fake?'fake':Math.abs(S.ego.x-E._x)>1?'player moved':tt>13?'timeout':'other '); if(o===null&&E.onset!==null) inc('LIVE');};
for(let i=1;i<=n;i++){const {S}=drive({env,only:id,look:'day',seed:i*31+5,speed:sp,head:2,r:1.2,looks:true,wander:id==='merge_both'?8:14,time:60}); if(!S.done.some(x=>x.id)) never++;}
console.log(id,env,q,'never',never+'/'+n);
