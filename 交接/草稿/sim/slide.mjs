import { createDrive, step, KMH } from '/home/claude/drive-safe/site/js/sim.js';
const blank=(look,v)=>{const S=createDrive({env:'hwy',look,seed:3});S.actors=[];S.frozen=1;S.next=1e9;S.ego.v=v*KMH;S.ego.x=0;return S};
// key left held until 1.6m over then released / countered
for(const [look,v,brk,analog,ctr] of [['day',100,0,0,0],['rain',100,0,0,0],['rain',80,1,0,0],['rain',80,1,1,1],['day',120,1,1,1],['rain',130,0,1,1],['rain',120,0,0,2],['day',130,0,0,2]]){
 const S=blank(look,v);let mb=0,mx=0,sk=0,t=0;const e=S.ego;let tr='';
 while(t<5&&!S.hit&&e.v>1){let st=e.x>-1.7&&t<2?-1:0; if(ctr===1&&st===0)st=Math.max(-1,Math.min(1,((-3.75-e.x)*1.2-e.v*Math.sin(e.psi)*1.5)*.22)); if(ctr===2)st=t<.7?-1:t<1.7?1:t<2.4?-1:0; step(S,{thr:0,brk,steer:st,analog:!!analog,hard:true},1/60);t+=1/60;const b=Math.abs(Math.atan(e.vy/Math.max(e.v,3)));mb=Math.max(mb,b);mx=Math.min(mx,e.x);sk=Math.max(sk,e.skid);if(Math.round(t*60)%30===0)tr+=` ${e.x.toFixed(1)}/${e.psi.toFixed(2)}`}
 console.log(look,v,'brk',brk,'an',analog,'ctr',ctr,'maxslide',(mb*57.3).toFixed(1)+'°','minx',mx.toFixed(1),'skid',sk.toFixed(2),'hit',S.hit?.kind,tr);}
