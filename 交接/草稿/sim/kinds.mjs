// per kind: arms, live, fake, cancelled; mean speed from arm to 8 s after the end; node sp.mjs dir env A B country
const [,,dir,env,A,B,country='cn']=process.argv;const {drive}=await import(dir+'/test/driver.mjs');const speed=(country==='ph'?{hwy:95,city:45,rural:58}:{hwy:116,city:54,rural:68})[env];
const R={};let D=0,T=0,N=0,h=0;const fast={};for(let i=+A;i<=+B;i++){let E=null,o,s0,k='-';const tm={};const {S}=drive({env,country,seed:i*19+4,speed,head:2,r:1.1,looks:true,wander:5,time:170,each:(S)=>{
 if(S.ev!==E){if(E){const r=R[E.id];if(E.onset!==null)r.live++;else if(E.fake)r.fake++;else r.off++;k=E.id;}E=S.ev;if(E){R[E.id]??={arm:0,live:0,fake:0,off:0,t:0,d:0};R[E.id].arm++;k=E.id;}}
 const r=R[k]??={arm:0,live:0,fake:0,off:0,t:0,d:0};r.t+=1/60;r.d+=S.ego.v/60;}});D+=S.dist;T+=S.t;N+=S.done.filter(d=>d.id).length;if(S.hit)h++;}
for(const k of Object.keys(R).sort()){const r=R[k];console.log(k.padEnd(14),'arm',r.arm,'live',r.live,'fake',r.fake,'off',r.off,'time%',(r.t/T*100).toFixed(1),'v',(r.d/r.t*3.6).toFixed(0),'lost',((r.t-r.d/(48/3.6))/ (B-A+1)).toFixed(1));}
console.log('avg',(D/T*3.6).toFixed(1),'every',(T/N).toFixed(1),'hits',h);
