// what stands around at a moment: node st.mjs env seed speed t...
import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
const [env,seed,speed,...ts]=process.argv.slice(2);const q=ts.map(Number);let k=0;
drive({env,seed:+seed,speed:+speed,head:2,r:1.1,looks:true,wander:5,time:Math.max(...q)+.1,each(S,M){if(k<q.length&&S.t>=q[k]){k++;console.log('t',S.t.toFixed(1),'v',(S.ego.v*3.6).toFixed(0),'x',S.ego.x.toFixed(1),'lane',M.lane,'brk',S.inp.brk.toFixed(2),'ev',S.ev?.id,S.ev?.onset,'last',S.done.at(-1)?.id);for(const a of S.actors.filter(a=>Math.abs(a.s-S.ego.s)<70&&!['walker','parked'].includes(a.role)).sort((a,b)=>b.s-a.s))console.log('   ',a.id,a.kind,a.role,'ds',(a.s-S.ego.s).toFixed(1),'x',a.x.toFixed(1),'v',(a.u*3.6).toFixed(0),'F',a.force,'scr',a.script,'plan',a.plan,'beg',a.beg,'yl',a.yield,a.hidden?'hidden':'',a.solid?'':'soft',a.lat?'lat>'+a.lat.x1:'',a.leave?'leave'+a.leave.toFixed(0):'')}}});
