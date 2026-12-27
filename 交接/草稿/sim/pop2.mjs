const {drive}=await import('/home/claude/drive-safe/test/driver.mjs');const {sight}=await import('/home/claude/drive-safe/site/js/road.js');
const [,,env='rural',speed='68',a='1',b='5',country='cn']=process.argv;let tot=0,vis=0;
for(let i=+a;i<=+b;i++){const seen=new Set();let first=true,k=0;drive({env,country,seed:i*19+4,speed:+speed,head:2,r:1.1,looks:true,wander:5,time:170,each:S=>{if(k++%3)return;const e=S.ego;for(const a of S.actors){if(a.role==='traffic'&&!a.hidden&&a.solid&&!first&&a.s>e.s&&a.s-e.s<120&&!seen.has(a.id)){tot++;const v=sight(S,a.s-a.l/2,a.x);if(v)vis++;console.log(env,i,S.t.toFixed(1),a.kind,'d',(a.s-e.s).toFixed(0),'ev',S.ev?.id,v?'VISIBLE':'hidden by bend');}seen.add(a.id);}first=false}})}
console.log(env,country,'new within 120 m',tot,'in view',vis);
