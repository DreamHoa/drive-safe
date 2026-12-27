// node audit.mjs new|core|id,id country look seeds : things popping up or vanishing in view, or standing in each other
const R='/home/user/drive-safe/site/js/'; const { overlap }=await import(R+'drive/drive.js'); const { EVENTS, CORE, MORE }=await import(R+'dangers/index.js'); const { setCountry, ENVS }=await import(R+'sim/rules.js');
import { run, inSight, gapTo } from './sim.mjs';
const [,,which='new',country='ph',look='day',n='6']=process.argv; setCountry(country);
const L=which==='new'?MORE:which==='core'?CORE:EVENTS.filter(e=>which.split(',').includes(e.id));
const cor=(a,k=0.08)=>{const c=Math.cos(a.h+a.sway),q=Math.sin(a.h+a.sway),o=[];for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]]){const f=i*(a.l/2-k),r=j*(a.w/2-k);o.push([a.s+f*c-r*q,a.x+f*q+r*c]);}return o;};
const flat=new Set(['mud','pothole','patch','water','slip','stones','rubble','triangle','block','skid','pond','rock']);
for(const d of L) for(const env of d.env){ if(d.looks&&!d.looks.includes(look)) continue; if(d.fits&&!d.fits(ENVS[env])) continue; const C={}; const note=(k,m)=>{(C[k]??=[]).push(m)}; let ons=0;
 for(let seed=1;seed<=+n;seed++){ let known=null,S_,lastEv=null,ownIds=new Set(),pairs=new Set(),prev=new Map(),from=0; 
  run({id:d.id,env,look,country,seed,speed:country==='ph'?({city:35,rural:60,hwy:95})[env]:({city:55,rural:65,hwy:110})[env],wait:1.2,max:70},S=>{
   const now=new Map(S.actors.map(a=>[a.id,a])); const E=S.ev; if(E!==lastEv){ lastEv=E; }
   if(E){ if(E.onset!==null&&E.onset===S.t) ons++; for(const k of ['a','b','p','d','c']) if(typeof E[k]==='number'&&now.has(E[k])) ownIds.add(E[k]); (E.haz||[]).forEach(h=>ownIds.add(h)); (E.ids||[]).forEach(h=>ownIds.add(h)); }
   if(known){ for(const a of S.actors){ const g=gapTo(S,a); if(!known.has(a.id)){ if(E) ownIds.add(a.id); if(!a.hidden&&g>-4&&g<(look==='night'?70:120)&&inSight(S,a)) note('冒出 '+a.kind+'/'+a.role,`#${seed}@${S.t.toFixed(1)} ${g.toFixed(0)}m x${a.x.toFixed(1)}`); }
      else { const p=prev.get(a.id); if(p&&g<120&&g>-10&&Math.hypot(a.s-p.s,a.x-p.x)>Math.abs(a.u)/60+0.3&&Math.abs(a.s-p.s)<1000) note('跳动 '+a.kind,`#${seed}@${S.t.toFixed(1)} ${g.toFixed(0)}m`);} }
     for(const [id,p] of prev) if(!now.has(id)){ const g=p.g; if(!p.hidden&&g>-3&&g<110&&p.vis) note('消失 '+p.kind+'/'+p.role,`#${seed}@${S.t.toFixed(1)} ${g.toFixed(0)}m`); } }
   const l=S.actors.filter(a=>!a.hidden&&!flat.has(a.kind)&&a.y<1&&Math.abs(gapTo(S,a))<90);
   if(Math.round(S.t*60)%6===0) for(const a of l) if(ownIds.has(a.id)) for(const b of l) if(a!==b&&Math.abs(a.s-b.s)<12&&Math.abs(a.x-b.x)<5){ const k=[a.id,b.id].sort()+''; if(pairs.has(k)) continue; if(overlap(cor(a),cor(b))){ pairs.add(k); note('重叠 '+a.kind+'/'+a.role+' × '+b.kind+'/'+b.role,`#${seed}@${S.t.toFixed(1)} ${gapTo(S,a).toFixed(0)}m${E&&E.onset!==null?'!+'+(S.t-E.onset).toFixed(1):''} [${[a,b].map(q=>`x${q.x.toFixed(1)} h${q.h.toFixed(1)} u${q.u.toFixed(0)}${q.script?' scr':''}${q.fx?' '+q.fx:''}`).join(' | ')} ds${(b.s-a.s).toFixed(1)}]`);} }
   known=now; prev=new Map(S.actors.map(a=>[a.id,{s:a.s,x:a.x,kind:a.kind,role:a.role,hidden:a.hidden,g:gapTo(S,a),vis:gapTo(S,a)<115&&gapTo(S,a)>-5&&inSight(S,a)}])); return false; }); }
 console.log(`${d.id} ${env}`, Object.keys(C).length?'':'ok'); for(const k in C) console.log('   ',k,C[k].length,C[k].slice(0,4).join(', ')); }
