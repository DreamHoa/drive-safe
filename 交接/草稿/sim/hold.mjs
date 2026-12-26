import { createDrive, step, leader, laneFree, gapBehind, gapTo, KMH, EGO } from '/home/claude/drive-safe/site/js/sim.js';
import { add } from '/home/claude/drive-safe/site/js/traffic.js';
const steer=(S,x)=>Math.max(-1,Math.min(1,((x-S.ego.x)*.9-S.ego.v*Math.sin(S.ego.psi)*1.5)*.22));
const look=process.argv[2]||'rain',tr=+process.argv[3]||0;let c=0,k=0;
for(let i=0;i<48;i++){const seed=i*29+3;if(tr&&seed!==tr)continue;const S=createDrive({env:'hwy',look,seed,only:'rush'}),V=(look==='rain'?88:105)*KMH;let n=0,log=[],last=0;
 while(S.t<70&&!S.hit&&S.done.length===0){const E=S.ev,f=leader(S),a=E&&S.actors.find(q=>q.id===E.a),on=E&&E.onset!==null;if(on)n=1;
  if(on)for(const l of[-3.75,3.75])for(const ds of[-9,7]){const id=`${l}${ds}`;S.wall??={};let w=S.actors.find(q=>q.id===S.wall[id]);if(!w&&!S.actors.some(q=>Math.abs(q.x-l)<2.2&&Math.abs(q.s-S.ego.s-ds)<9)){w=add(S,{kind:'sedan',x:l,lane:l,s:S.ego.s+ds,u:S.ego.v,v0:S.ego.v,role:'traffic',script:1,force:0});S.wall[id]=w.id}if(w)w.u=S.ego.v}
  const slow=f&&f.gap<S.ego.v*1.5+Math.max(0,f.rel)*4,b=slow?Math.min(.45,Math.max(0,f.rel)*.05+(f.gap<S.ego.v*.8?.1:0)):0;step(S,{thr:slow?0:S.ego.v<V?.5:.1,brk:b,steer:steer(S,0),analog:true},1/60);
  if(S.t-last>.2&&on){last=S.t;log.push(`${(S.t-E.onset).toFixed(1)} v${(S.ego.v*3.6).toFixed(0)} b${b.toFixed(2)} ${E.do} slow${E.slow} act${E.act} g${a?gapBehind(S,a).toFixed(0):''} u${a?(a.u*3.6).toFixed(0):''} F${a?.force} room${(E.room||0).toFixed(1)} lead ${f?f.gap.toFixed(0)+' '+(f.a.u*3.6).toFixed(0):''}`)}}
 k+=n;if(S.hit){c++;console.log('seed',seed,JSON.stringify(S.hit),S.ev?.do??'');if(tr)console.log(log.slice(-40).join('\n'))}}
console.log(c,k);
