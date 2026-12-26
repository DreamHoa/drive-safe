// last seconds before a crash in a long drive: node lc.mjs env seed speed [secs] [time]
import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { leader, chaser, gapTo, gapBehind } from '/home/claude/drive-safe/site/js/sim.js';
const [env,seed,speed,secs=4,time=170]=process.argv.slice(2);const rows=[];let l=-1;
const {S}=drive({env,seed:+seed,speed:+speed,head:2,r:1.1,looks:true,wander:5,time:+time,each(S,M){if(S.t-l<.2)return;l=S.t;const e=S.ego,E=S.ev;rows.push([S.t,()=>0,`${S.t.toFixed(1)} v${(e.v*3.6).toFixed(0)} x${e.x.toFixed(1)}>${M.lane} p${e.p.toFixed(2)} ${E?E.id+(E.onset!==null?'+'+(S.t-E.onset).toFixed(1):'?'):''} | `+S.actors.filter(a=>a.solid&&!a.hidden&&!['walker','parked'].includes(a.role)&&Math.abs(a.s-e.s)<45&&Math.abs(a.x-e.x)<6).sort((a,b)=>b.s-a.s).map(a=>`${a.id}${a.kind[0]}(${(a.s-e.s).toFixed(0)},${a.x.toFixed(1)} v${(a.u*3.6).toFixed(0)}${a.lat?'>'+a.lat.x1.toFixed(1):''}${a.pace>0?'P':''})`).join(' ')])}});
console.log(rows.filter(r=>r[0]>S.t-secs-1).map(r=>r[2]).join('\n'));console.log(JSON.stringify(S.hit),JSON.stringify(S.done.at(-1)));
