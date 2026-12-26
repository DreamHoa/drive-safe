// traffic part for one road: node flow.mjs env speed  (parts so that no command runs long)
import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { MORE } from '/home/claude/drive-safe/site/js/events-more.js';
const [env,speed,n=5,core='']=process.argv.slice(2);let T=0,D=0,k=0,worst=0,w=null,cr=[];const long=[];
const used=core?Object.fromEntries(MORE.map(d=>[d.id,1e6])):{};
for(let i=1;i<=+n;i++){const still={};let q=0;const {S}=drive({env,seed:i*19+4,speed:+speed,head:2,r:1.1,looks:true,wander:5,time:170,used:{...used},each(S){if(q++%15)return;for(const a of S.actors)if(a.role==='traffic'&&a.solid&&!a.hidden){if(a.u<.3){still[a.id]??=[S.t,S.ev?.id??S.done.at(-1)?.id];const d=S.t-still[a.id][0];if(d>45&&!still[a.id].l){still[a.id].l=1;long.push(`seed ${i*19+4} t${S.t.toFixed(0)} #${a.id} ${a.kind} x${a.x.toFixed(1)} ds${(a.s-S.ego.s).toFixed(0)} F${a.force} script${a.script} lat${!!a.lat} since ${still[a.id][1]} egov${(S.ego.v*3.6).toFixed(0)}`)}worst=Math.max(worst,d)}else delete still[a.id]}}});T+=S.t;D+=S.dist;k+=S.done.filter(d=>d.id).length;if(S.hit)cr.push(i*19+4+':'+(S.done.at(-1)?.id??'-')+'@'+S.t.toFixed(0))}
console.log(env,'avg',(D/T*3.6).toFixed(0),'every',(T/k).toFixed(0),'still',worst.toFixed(0),'crash',cr.join(' '));console.log(long.join('\n'));
