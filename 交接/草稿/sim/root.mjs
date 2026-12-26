import '/home/claude/drive-safe/site/js/sim.js';
import { MORE } from '/home/claude/drive-safe/site/js/events-more.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { leader } from '/home/claude/drive-safe/site/js/sim.js';
import { ahead } from '/home/claude/drive-safe/site/js/traffic.js';
const [env='hwy',look='day',speed=116,n=6]=process.argv.slice(2);const used=Object.fromEntries(MORE.map(d=>[d.id,1e6]));const cnt={},ex={};let T=0;
for(let i=1;i<=+n;i++){let lt=0;drive({env,look,seed:i*13+2,speed:+speed,time:200,head:2,r:1.2,looks:true,wander:5,used,each(S){T++;if(S.t-lt<0.5)return;lt=S.t;if(S.ev?.onset!=null)return;const f=leader(S);if(!f||f.gap>100||f.a.u>f.a.v0*.6||f.a.role!=='traffic')return;let a=f.a,hops=0;
 for(;;){const q=ahead(S,a,a.s,a.x,1,true);if(q&&q.g-a.l/2<8+a.u*2.2&&q.a.role==='traffic'&&q.a.u<q.a.v0*.8&&hops<12){a=q.a;hops++;}else{const k=q&&q.g-a.l/2<8+a.u*2.2?'behind '+q.a.kind+'/'+q.a.role+(q.a.u<1?' still':''):'open';const kk=`${k} ${a.script?'script':''} ${a.force!==undefined?'F'+(a.force<0?'-':'0'):''} ${a.lat?'lat':''} ${a.a>0.5?'accel':a.a<-.5?'BRAKE':'steady'} after ${S.done.at(-1)?.id}`;cnt[kk]=(cnt[kk]||0)+1;ex[kk]??=`${i}@${S.t.toFixed(0)} u${(a.u*3.6).toFixed(0)}/${(a.v0*3.6).toFixed(0)} hops${hops} d${(a.s-S.ego.s).toFixed(0)}`;break;}}}});}
console.log(env,Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>v+' '+k+' ex '+ex[k]).join('\n'));
