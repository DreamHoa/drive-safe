const D=process.argv[2]||'/home/claude/drive-safe';const {drive}=await import(D+'/test/driver.mjs');const {overlap,gapBehind,leader}=await import(D+'/site/js/sim.js');
const [,,,env='city',n0='8',ev='']=process.argv;const N=+n0;let T=0,Dd=0,stops=0,edge=0,opp=0,rounds=0,clash={},fr=0,crash=[],hard=0,wait=[],kinds={},hold=0,ped=0,own=0;
const box=a=>{const C=Math.cos(a.h+a.sway),N=Math.sin(a.h+a.sway);return[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>[a.s+(i*a.l*C-j*a.w*N)/2.05,a.x+(i*a.l*N+j*a.w*C)/2.05])};
for(let i=1;i<=N;i++){const st=new Map(),rd=new Set(),seen=new Set(),out=new Map();const{S}=drive({env,country:'ph',seed:i*37+3,speed:env==='city'?32:54,head:2,r:1.1,looks:true,wander:5,time:170,each:S=>{if(!ev)S.next=1e9;const f=leader(S);if(f&&f.a.kerb&&S.ego.v<1)own+=1/60;
for(const a of S.actors){if(!seen.has(a.id)){seen.add(a.id);if(a.role==='traffic')kinds[a.kind]=(kinds[a.kind]||0)+1}
if(a.kerb?.on===1&&!st.has(a.id+'/'+a.kerb.at)){st.set(a.id+'/'+a.kerb.at,1);stops++;if(Math.abs(a.kerb.x-a.kerb.lane)<1)edge++;if(Math.cos(a.h)<0)opp++}
if(a.round&&!rd.has(a.id)){rd.add(a.id);rounds++}
if(a.kind!=='jeepney'&&a.a<-4&&S.actors.some(b=>b.kerb?.on===2&&b.kerb.out&&Math.abs(b.s-a.s)<30))hard++}
if(S.t*60%10<1){fr++;const v=S.actors.filter(a=>a.solid&&!a.hidden&&(a.role==='traffic'||a.role==='parked'));for(const a of v)if(a.kerb||a.round)for(const b of v)if(b!==a&&Math.abs(a.s-b.s)<9&&overlap(box(a),box(b)))clash[(a.round?'round ':'kerb'+a.kerb.on+' ')+b.role]=(clash[(a.round?'round ':'kerb'+a.kerb.on+' ')+b.role]||0)+1}}});T+=S.t;Dd+=S.dist;if(S.hit)crash.push(i+':'+S.hit.kind+(S.done.at(-1).id||'-')+(S.hit.rear?'rear':''))}
console.log(env,ev,'km/h',(Dd/T*3.6).toFixed(1),'min',(T/60).toFixed(1),'stops',stops,'in lane',edge,'oncoming',opp,'went round',rounds,'hard brakes near one moving off',hard,'player waited s',own.toFixed(0),'clash frames',JSON.stringify(clash),'/',fr,'crash',crash.join(' '),JSON.stringify(kinds));
