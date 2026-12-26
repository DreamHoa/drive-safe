// one kind on its own over more seeds: node k1.mjs env id [n] [seconds]
import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
const [env,ids,n=9,time=55]=process.argv.slice(2),SP={hwy:108,city:50,rural:62};for(const id of ids.split(',')){let f=[],ev=0,t=0,c=0;for(let i=1;i<=+n;i++){let s=null;const {S}=drive({env,only:id,seed:i*53+1,speed:SP[env],head:2,r:1.2,looks:true,wander:6,time:+time,each(S){if(s===null&&S.ev&&S.ev.onset!==null)s=S.t}});f.push(s===null?'-':s.toFixed(0));t+=S.t;ev+=S.done.filter(d=>d.id).length;if(S.hit)c++}console.log(env,id,'first',f.join(' '),'every',(t/ev).toFixed(0),'crash',c)}
