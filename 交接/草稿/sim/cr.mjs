// node cr.mjs env id look n [trace seed]
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { leader, chaser, gapTo, gapBehind } from '/home/claude/drive-safe/site/js/sim.js';
const [env,id,look='day',n=20,tr='',all='']=process.argv.slice(2), SP={hwy:108,city:50,rural:62}, k=look==='rain'?.8:look==='night'?.85:1;
const go=(i,each)=>drive({env,only:id,look,seed:i*31+5,speed:SP[env]*k,head:2,r:1.2,looks:true,wander:6,time:45,straight:i%2===0,each});
if(tr){const rows=[];let last=-1;const {S}=go(+tr,(S,M)=>{if(S.t-last<0.1)return;last=S.t;const e=S.ego,E=S.ev,f=leader(S),c=chaser(S);
 rows.push(`${S.t.toFixed(1)} v${(e.v*3.6).toFixed(0)} x${e.x.toFixed(2)}>${M.lane} p${e.p.toFixed(2)} st${S.inp.steer.toFixed(2)} | ${E?E.id+(E.onset!==null?' +'+(S.t-E.onset).toFixed(1):' wait')+' '+[...new Set([E.a,E.b,...E.haz])].map(q=>S.actors.find(a=>a.id===q)).filter(Boolean).map(a=>`[${a.kind} g${gapTo(S,a).toFixed(0)} x${a.x.toFixed(1)} u${(a.u*3.6).toFixed(0)} F${a.force??''}]`).join(''):''} | ${f?`L ${f.a.kind} g${f.gap.toFixed(0)} u${(f.a.u*3.6).toFixed(0)}`:''} | ${c?`C ${c.a.kind} g${c.gap.toFixed(1)} u${(c.a.u*3.6).toFixed(0)}`:''}`)});
 console.log((all?rows:rows.slice(-75)).join('\n'));console.log(S.hit);}
else{let ev=0,bad=0,t=0;for(let i=1;i<=+n;i++){const {S}=go(i);t+=S.t;ev+=S.done.filter(d=>d.id).length;if(S.hit){bad++;const h=S.hit,d=S.done.at(-1);console.log('seed',i,i%2?'':'straight','t',S.t.toFixed(0),d.id??'-',h.kind,'v',(h.v*3.6).toFixed(0),'rel',(h.speed*3.6).toFixed(0),h.rear?'REAR':'',h.side?'side':'',h.lane?'LANE':'','gap0',d.gap0?.toFixed(0),'v0',(d.v0*3.6).toFixed(0),'brk',d.brake?.toFixed(1),'st',d.steer?.toFixed(1),'early',d.early)}}console.log(env,id,look,'crash',bad,'events',ev,'per',(t/ev).toFixed(0)+'s');}
