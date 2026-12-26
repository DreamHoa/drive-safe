import { gapTo, leader } from '/home/claude/drive-safe/site/js/sim.js';
import { laneFree,ahead } from '/home/claude/drive-safe/site/js/traffic.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
let l=0;drive({env:'hwy',seed:93,speed:116,head:2,r:1.2,looks:true,wander:5,time:118,each(S,M){if(S.t-l<2||S.t<80)return;l=S.t;const a=leader(S).a;const f=ahead(S,a,a.s,a.x,1);console.log(S.t.toFixed(0),a.id,a.kind,a.big,'think',a.think?.toFixed(1),'beg',a.beg,'plan',a.plan,'lat',!!a.lat,'scr',a.script,'F',a.force,'x',a.x.toFixed(1),'free0',laneFree(S,a,0,6,4),'f',f?.a?.kind,f?.g.toFixed(1),f?.v,S.actors.filter(b=>b.role==='static').map(b=>`${b.kind} ${(b.s-a.s).toFixed(0)} ${b.x}`).join())}});
