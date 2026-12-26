// distracted driver, per event: node dis.mjs env id n
import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
const [env,ids,n=6]=process.argv.slice(2),SP={hwy:108,city:50,rural:62};for(const id of ids.split(',')){let o=[],pl={},t=0;for(let i=1;i<=+n;i++){const {S}=drive({env,only:id,look:id==='stopped'?'night':'day',seed:i*31+5,speed:SP[env]*(id==='stopped'?.935:1.1),head:1,r:2.6,looks:false,wander:6,time:45,straight:i%2===0});t+=S.t;for(const d of S.done)if(d.id)o.push(`${d.how==='crash'?'X':'·'}v${(d.v0*3.6).toFixed(0)}/g${d.gap0?.toFixed(0)}/m${d.minGap?.toFixed(0)??'-'}/b${d.brake?.toFixed(1)??'-'}`);else pl[d.name]=(pl[d.name]||0)+1}console.log(id,'per',(t/o.length).toFixed(0),o.join(' '),JSON.stringify(pl))}
