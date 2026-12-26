import '/home/claude/drive-safe/site/js/sim.js';
import { MORE } from '/home/claude/drive-safe/site/js/events-more.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
const used0=Object.fromEntries(MORE.map(d=>[d.id,1e6]));
for(let i=1;i<=8;i++){const used={...used0};let st=0,w=0,wa=0;const {S}=drive({env:'hwy',look:'day',seed:i*13+2,speed:116,time:200,head:2,r:1.2,looks:true,wander:5,used,each(S){if(S.ego.v<3){st+=1/60;if(st>w){w=st;wa=S.t}}else st=0;}});console.log(i,i*13+2,'avg',(S.dist/S.t*3.6).toFixed(0),'T',S.t.toFixed(0),'longest stop',w.toFixed(0),'until',wa.toFixed(0),S.hit?.kind)}
