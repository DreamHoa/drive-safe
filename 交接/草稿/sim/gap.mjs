// what happens in the time without a danger: node gap.mjs dir env A B
const [,,dir,env,A,B]=process.argv;const {drive}=await import(dir+'/test/driver.mjs');const speed={hwy:116,city:54,rural:68}[env];
let idle=0,armed=0,liveT=0,T=0,slow={};for(let i=+A;i<=+B;i++){let last='-';drive({env,seed:i*19+4,speed,head:2,r:1.1,looks:true,wander:5,time:170,each:(S)=>{T+=1/60;if(!S.ev)idle+=1/60;else if(S.ev.onset===null)armed+=1/60;else liveT+=1/60;if(S.ev)last=S.ev.id;if(S.ego.v<3)slow[last]=(slow[last]||0)+1/60;}});}
console.log(dir.slice(-8),'idle',(idle/T).toFixed(2),'armed',(armed/T).toFixed(2),'live',(liveT/T).toFixed(2),'standing',JSON.stringify(Object.fromEntries(Object.entries(slow).map(([k,v])=>[k,Math.round(v)]).sort((a,b)=>b[1]-a[1]))));
