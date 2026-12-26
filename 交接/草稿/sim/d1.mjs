import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { gapTo } from '/home/claude/drive-safe/site/js/traffic.js';
let l=0;drive({env:'hwy',only:'truck_drift',seed:478,speed:108,head:2,r:1.2,looks:true,wander:6,time:36,each(S){if(S.t-l<.5||S.t<26)return;l=S.t;console.log(S.t.toFixed(1),'next',S.next.toFixed(1),S.ev?.id,'v',S.ego.v.toFixed(1),'x',S.ego.x.toFixed(1),S.actors.filter(a=>a.big&&a.s>S.ego.s&&a.s<S.ego.s+90).map(a=>`${gapTo(S,a).toFixed(0)} x${a.x.toFixed(1)} u${a.u.toFixed(1)} scr${a.script} lat${!!a.lat} ${a.role}`).join(' | '))}});
