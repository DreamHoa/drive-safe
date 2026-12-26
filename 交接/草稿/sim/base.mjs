import '/home/claude/drive-safe/site/js/sim.js';
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { dirOf } from '/home/claude/drive-safe/site/js/traffic.js';
const [env='hwy',sp=116,ev='']=process.argv.slice(2);
let D=0,T=0,q=0,qn=0,hb=0,cr=[];for(let i=1;i<=8;i++){const {S}=drive({env,look:'day',seed:i*7+1,speed:+sp,time:180,head:2,r:1.2,looks:true,wander:5,each(S){if(!ev)S.next=1e9;for(const a of S.actors)if(a.role==='traffic'&&dirOf(a)>0){q+=a.u/a.v0;qn++;if(a.a<-3)hb++;}}});D+=S.dist;T+=S.t;if(S.hit)cr.push(i+':'+S.done.at(-1).id+' '+S.hit.kind+(S.hit.rear?' rear':'')+(S.hit.side?' side':'')+' v'+(S.hit.v*3.6).toFixed(0)+' rel'+(S.hit.speed*3.6).toFixed(0)+'@'+S.hit.t.toFixed(0));}
console.log(env,'avg',(D/T*3.6).toFixed(0),'npc u/v0',(q/qn).toFixed(2),'hard brake share',(hb/qn*100).toFixed(2)+'%',cr.join(' | '));
