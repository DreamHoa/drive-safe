// node st.mjs dir env from to [min]: long standstills in the traffic test
const [,,dir,env,A,B,min=20,country='cn',ss='']=process.argv;
const {sight}=await import(dir+'/site/js/sim/road.js');const {drive}=await import(dir+'/test/driver.mjs');
const speed=(country==='ph'?{hwy:95,city:45,rural:58}:{hwy:116,city:54,rural:68})[env];let TT=0,DD=0,N=0,W=0;
for(let i=+A;i<=+B;i++){const still={};let evs=[],last=null;const rep={};
 const {S}=drive({env,country,seed:ss?+ss:i*19+4,speed,head:2,r:1.1,looks:true,wander:5,time:170,each:(S)=>{const id=S.ev?.id;if(id!==last){evs.push(S.t.toFixed(0)+':'+(id??'-'));last=id;}
  if(Math.round(S.t*60)%15)return;
  for(const a of S.actors){if(a.role!=='traffic'||!a.solid||a.hidden)continue;if(a.u<0.3){still[a.id]??=S.t;const d=S.t-still[a.id];if(d>min&&(!rep[a.id]||d>rep[a.id].d))rep[a.id]={d,from:still[a.id].toFixed(0),kind:a.kind,rel:(a.s-S.ego.s).toFixed(0),x:a.x.toFixed(1),h:a.h.toFixed(1),lane:a.lane,script:a.script,force:a.force,fx:a.fx,heed:a.heed,blind:a.blind,by:a.by,ev:S.ev?.id,ego:S.ego.v.toFixed(1)};}else delete still[a.id];}}});
 TT+=S.t;DD+=S.dist;const n=S.done.filter(d=>d.id).length;N+=n;console.log(i,'v',(S.dist/S.t*3.6).toFixed(0),'n',n,'t',S.t.toFixed(0),S.hit?'HIT':'',evs.join(' '));for(const k in rep){W=Math.max(W,rep[k].d);console.log('   ',k,JSON.stringify(rep[k]));}}
console.log('avg',(DD/TT*3.6).toFixed(1),'every',(TT/N).toFixed(1),'worst',W.toFixed(0));
