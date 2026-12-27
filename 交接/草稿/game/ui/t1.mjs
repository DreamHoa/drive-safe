import {boot,els,mem} from './dom.mjs';const d=await boot('/home/claude/drive-safe/site/js/game.js');console.log('mode',d.mode);
const M=await import('/home/claude/drive-safe/site/js/sim.js'),T=await import('/home/claude/drive-safe/site/js/traffic.js'),R=await import('/home/claude/drive-safe/site/js/road.js');
const run=(secs,i={},until)=>{for(let k=0;k<secs*60&&d.S.state!=='done';k++){d.advance(1/60,{thr:0,brk:0,steer:0,...(typeof i==='function'?i(d.S):i)});if(until&&until(d.S))break}};
const at=(env,look,s,v)=>{if(!d.trip)d.startTrip();d.go(env,look);const S=d.S;S.actors=[];S.frozen=1;S.next=1e9;S.ego.s=s;S.ego.v=v;S.ego.x=0;S.set=null;return S};
const said=()=>['d-h','d-sub','d-why','d-tip'].map(i=>els[i].textContent).join(' | ');
for(const look of ['day','rain'])for(const env of ['rural','city'])for(const f of [1,1.4,1.8]){let n=0,c=0,ex=new Map();for(const b of R.bends(env,'cn')){const S=at(env,look,b.s-60-(env==='city'?R.WRAP:0),0);if(look==='rain')S.mu=.62;const v=Math.sqrt(2.2*b.r)*f;S.ego.v=v;n++;run(14,S=>({thr:S.ego.v<v?0.7:0,analog:true,steer:0,brk:f===1.8&&S.t>3.5?0.6:0}));if(d.S.hit&&d.mode==='run'){d.crashed();c++;const q=said();ex.set(q.replace(/\d+/g,'#'),(ex.get(q.replace(/\d+/g,'#'))||[0,q]).map((x,i)=>i?q:x+1))}}
console.log('\n##',look,env,'x'+f,'crashes',c+'/'+n);for(const[a,q]of ex.values())console.log('  ',a,q)}
