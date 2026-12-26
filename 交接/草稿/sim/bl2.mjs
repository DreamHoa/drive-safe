// what is in the target lane when somebody changes lane blindly: node bl.mjs [n]
import { createDrive, step, leader, KMH, EGO } from '/home/claude/drive-safe/site/js/sim.js';
const steer=(S,x)=>Math.max(-1,Math.min(1,((x-S.ego.x)*.9-S.ego.v*Math.sin(S.ego.psi)*1.5)*.22));
const N=+(process.argv[2]||160),W={};let k=0,c=0,by={L:[0,0],R:[0,0]},vs=0;
for(let i=0;k<N&&i<N*3;i++){const S=createDrive({env:'hwy',look:'day',seed:i*37+500}),V=(110+(i%5)*5)*KMH,wait=12+(i%7)*2;S.next=1e9;let x1=0,at=null,key;
 while(S.t<45&&!S.hit){const f=leader(S),slow=f&&f.gap<S.ego.v*1.2+Math.max(0,f.rel)*3;
  if(at===null&&S.t>wait){x1=[-3.75,3.75][i%2];at=S.t;k++;vs+=S.ego.v;let b=null;for(const a of S.actors)if(Math.abs(a.x-x1)<1.9&&a.role==='traffic'&&(!b||Math.abs(a.s-S.ego.s)<Math.abs(b.s-S.ego.s)))b=a;const d=b?b.s-S.ego.s:999;key=(x1<0?'L':'R')+(Math.abs(d)<(b.l+4.7)/2?' beside':d>0?(d<20?' <20 ahead':d<40?' <40 ahead':' free ahead'):(d>-20?' <20 behind':d>-40?' <40 behind':' free behind'));}
  step(S,{thr:slow||S.ego.v>V?0:.6,brk:slow?Math.min(.5,Math.max(0,f.rel)*.06+(f.gap<S.ego.v*.7?.12:0)):0,steer:steer(S,x1),analog:true},1/60);if(at!==null&&S.t>at+5)break;}
 if(at!==null){const h=S.hit?1:0;c+=h;(W[key]??=[0,0])[0]+=h;W[key][1]++;by[key[0]][0]+=h;by[key[0]][1]++}}
console.log('crash',c,'/',k,'v',(vs/k*3.6).toFixed(0),JSON.stringify(by),'\n',Object.entries(W).sort().map(([a,b])=>`${a} ${b[0]}/${b[1]}`).join('  '));
