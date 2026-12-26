// where is time lost: node slow.mjs env look speed n
import '/home/claude/drive-safe/site/js/sim.js';
import { MORE } from '/home/claude/drive-safe/site/js/events-more.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { leader } from '/home/claude/drive-safe/site/js/sim.js';
const [env='hwy',look='day',speed=116,n=6]=process.argv.slice(2);let D=0,T=0,ev=0;const why={},V=speed/3.6,used=process.env.CORE?Object.fromEntries(MORE.map(d=>[d.id,1e6])):{};let cr=0,byEv={};
for(let i=1;i<=+n;i++){const {S}=drive({env,look,seed:i*13+2,speed:+speed,time:200,head:2,r:1.2,looks:true,wander:5,used:{...used},each(S){const lost=(1-S.ego.v/V)/60;if(lost<0.002)return;const E=S.ev,f=leader(S);
 const last=S.done.at(-1);const k=E&&E.onset!==null?'live':f&&f.head<3.5&&f.gap<140||f&&f.gap<9?`lead ${f.a.role}${f.a.script?'*':''} ${f.a.u<1?'still':f.a.u<f.a.v0*.6?'slow':f.a.u<f.a.v0-3?'held':'free'}`:'accel';why[k]=(why[k]||0)+lost;const id=E?.id??(last?'after '+last.id:'-');byEv[id]=(byEv[id]||0)+lost;}});D+=S.dist;T+=S.t;ev+=S.done.length;if(S.hit)cr++;}
const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>`${k}: ${(v/T*100).toFixed(1)}%`).join(', ');
console.log(env,look,'avg',(D/T*3.6).toFixed(0),'per',(T/ev).toFixed(0),'crash',cr,'\n lost',top(why),'\n ev',top(byEv));
