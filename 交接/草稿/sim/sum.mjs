// long trips, list of crashes: node sum.mjs env speed n [look]
import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
const [env,speed,n,look='day']=process.argv.slice(2);let ev=0,t=0;for(let i=1;i<=+n;i++){const seed=i*13+2,{S}=drive({env,look,seed,speed:+speed,head:2,r:1.1,looks:true,wander:5,time:170});t+=S.t;ev+=S.done.filter(d=>d.id).length;if(S.hit){const d=S.done.at(-1);console.log(seed,S.t.toFixed(0),d.id??d.name,S.hit.kind,(S.hit.speed*3.6).toFixed(0),S.hit.rear?'REAR':S.hit.lane?'LANE':S.hit.side?'side':'front')}}console.log(env,look,'events',ev,'per',(t/ev).toFixed(0));
