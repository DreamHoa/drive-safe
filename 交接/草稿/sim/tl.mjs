// timeline: node tl.mjs env seed secs speed look only
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { leader, chaser } from '/home/claude/drive-safe/site/js/sim.js';
const [env='hwy',seed=1,time=120,speed=116,look='day',only='',every=2]=process.argv.slice(2);
import { MORE } from '/home/claude/drive-safe/site/js/events-more.js';
const used=Object.fromEntries(MORE.map(d=>[d.id,1e6]));
let pe=null,on=null,last=-9,dn=0;
const {S}=drive({env,look,seed:+seed,speed:+speed,time:+time,head:2,r:1.2,looks:true,wander:5,used:process.env.CORE?used:{},only:only||null,each(S){
 const id=S.ev?.id??null,o=S.ev?S.ev.onset!==null:null; if(id!==pe||o!==on){console.log(S.t.toFixed(1),id?(o?'ONSET ':'arm ')+id+(S.ev.fake?' (fake)':''):'-- end', S.done.length>dn?JSON.stringify({how:S.done.at(-1).how,mg:S.done.at(-1).minGap}):'');dn=S.done.length;pe=id;on=o;}
 if(S.t-last>+every){last=S.t;const f=leader(S),c=chaser(S);console.log('   t',S.t.toFixed(0),'v',(S.ego.v*3.6).toFixed(0),'x',S.ego.x.toFixed(1),f?`lead ${f.a.kind}/${f.a.role} g${f.gap.toFixed(0)} v${(f.a.u*3.6).toFixed(0)}/${((f.a.v0||0)*3.6).toFixed(0)}`:'-',c?`chase g${c.gap.toFixed(0)} v${(c.a.u*3.6).toFixed(0)}`:'-','n',S.actors.filter(a=>a.role==='traffic').length)}
}});
console.log('avg',(S.dist/S.t*3.6).toFixed(0),S.hit);
