// node sp.mjs <dir> env speed from to [noev] : average over seeds i*19+4, as sim.test does
const [,,dir,env,speed,a,b,mode='',country='cn']=process.argv; const {drive}=await import(dir+'/test/driver.mjs');
let T=0,D=0,n=0,cr=0;const l=[];for(let i=+a;i<=+b;i++){const{S}=drive({env,country,seed:i*19+4,speed:+speed,head:2,r:1.1,looks:true,wander:5,time:170,each:S=>{if(mode==='noev')S.next=1e9}});T+=S.t;D+=S.dist;n+=S.done.filter(d=>d.id).length;if(S.hit)cr++;l.push(Math.round(S.dist/S.t*3.6)+(S.hit?'x':''));}
console.log(dir.split('/').pop(),env,mode,'mean',(D/T*3.6).toFixed(1),'T/n',(T/n).toFixed(0),'crash',cr,l.join(' '));
