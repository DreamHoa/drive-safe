import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { gapTo } from '/home/claude/drive-safe/site/js/traffic.js';
for(const seed of [54,266,319,425]){let l=0;const o=[];drive({env:'rural',only:'cargo',seed,speed:62,head:2,r:1.2,looks:true,wander:6,time:55,each(S){if(S.t-l<4)return;l=S.t;const T=S.actors.filter(a=>a.role==='traffic'&&a.x>-2&&a.s>S.ego.s-1&&a.s<S.ego.s+280).sort((a,b)=>a.s-b.s).slice(0,3);o.push(`${S.t.toFixed(0)} v${(S.ego.v*3.6).toFixed(0)} ${S.ev?(S.ev.onset!==null?'ON':'arm')+(S.ev.fake?'f':''):''} `+T.map(a=>`(${a.kind} ${gapTo(S,a).toFixed(0)} v${(a.u*3.6).toFixed(0)}/${(a.v0*3.6).toFixed(0)})`).join(''))}});console.log('==',seed,'\n'+o.join('\n'))}
