// what becomes of those who come up from behind: node ot.mjs [n]
import { createDrive, step, leader, KMH, gapBehind } from '/home/claude/drive-safe/site/js/sim.js';
const N=+(process.argv[2]||10);let q=0,p=0,qa=0,pa=0,T=0,qt=0,beside=0,at={},vs=[];
for(let i=0;i<N;i++){const S=createDrive({env:'hwy',look:'day',seed:i*41+9});S.next=1e9;const V=(110+(i%5)*5)*KMH,seen={},near={};
while(S.t<60){const f=leader(S),slow=f&&f.gap<S.ego.v*1.2+Math.max(0,f.rel)*3;step(S,{thr:slow||S.ego.v>V?0:.6,brk:slow?Math.min(.5,Math.max(0,f.rel)*.06+(f.gap<S.ego.v*.7?.12:0)):0,steer:0,analog:true},1/60);vs.push(S.ego.v);
for(const a of S.actors){if(a.quick===undefined||a.role!=='traffic')continue;if(!seen[a.id]){seen[a.id]=1;a.quick?q++:p++}
 const g=gapBehind(S,a);if(!near[a.id]&&g<120&&(!a.quick||a.u>145*KMH)&&g>0){near[a.id]=1;a.quick?qa++:pa++}}
}T+=S.t}
console.log('per min: quick spawned',(q/T*60).toFixed(1),'near fast',(qa/T*60).toFixed(1),'| passers',(p/T*60).toFixed(1),'near',(pa/T*60).toFixed(1),'| avg v',(vs.reduce((a,b)=>a+b)/vs.length*3.6).toFixed(0));
