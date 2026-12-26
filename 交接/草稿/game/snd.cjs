const { chromium } = require('playwright'), http=require('http'),fs=require('fs'),path=require('path');
const root='/home/user/drive-safe/site';
const srv=http.createServer((q,r)=>{const p=q.url.split('?')[0];if(p=='/')return r.writeHead(200,{'Content-Type':'text/html'}),r.end('<!DOCTYPE html>x');fs.readFile(path.join(root,p),(e,d)=>{r.writeHead(e?404:200,{'Content-Type':'text/javascript'});r.end(d)})}).listen(8177);
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('con',m.text()));await p.goto('http://localhost:8177/');
const res=await p.evaluate(async()=>{
 const {Sound}=await import('/js/sound.js'),T=await import('/js/traffic.js'),M=await import('/js/sim.js');
 async function scene(o){const R=22050,secs=o.secs,c=new OfflineAudioContext(2,R*secs,R),s=new Sound();s.start(c);
  const S=M.createDrive({env:o.env||'hwy',look:o.look||'day',seed:3});S.actors=[];S.frozen=1;S.next=1e9;S.ego.v=o.v??28;S.set=o.v??28;const car=(kind,x,ds,u,q={})=>T.add(S,{kind,x,lane:x,s:S.ego.s+ds,u,v0:u,T:1.2,role:'traffic',think:1e9,script:1,force:0,...q});o.setup?.(S,car);
  const log=[];let hit=false;for(let k=0;k<secs*30;k++){c.suspend(k/30).then(()=>{const i={thr:0,brk:0,steer:0,...(o.inp?.(S.t,S)||{})};for(let q=0;q<4;q++)M.step(S,i,1/120);if(S.hit&&!hit){hit=true;s.crash(Math.min(1,S.hit.speed/20))}s.update(S,{on:true,sd:o.sd??1,head:o.head?.(S.t)??0,horn:i.horn});if(k%15==0)log.push([+(k/30).toFixed(1),+(S.ego.v*3.6).toFixed(0),+S.ego.rpm.toFixed(0),S.ego.gear,s.heard[0]&&[+s.heard[0].pan.toFixed(2),+s.heard[0].gain.toFixed(2),+s.heard[0].rate.toFixed(2)]]);c.resume()});}
  const buf=await c.startRendering(),L=buf.getChannelData(0),Rr=buf.getChannelData(1);const db=(a,x,y)=>{let e=0,pk=0;for(let i=x;i<y;i++){e+=a[i]*a[i];pk=Math.max(pk,Math.abs(a[i]))}return +(10*Math.log10(e/(y-x)+1e-9)).toFixed(1)};
  const h=R/2,out=[];for(let i=0;i<secs*2;i++)out.push([i/2,db(L,i*h,i*h+h),db(Rr,i*h,i*h+h)]);let peak=0;for(const v of L)peak=Math.max(peak,Math.abs(v));
  // spectral centroid-ish: share per band by simple DFT over 1 s in the middle
  const n=4096,off=Math.floor(R*secs*0.5),bands=[0,60,120,250,500,1000,2000,4000,11000],E=new Array(8).fill(0);for(let k=1;k<n/2;k+=1){let a=0,q=0;for(let i=0;i<n;i+=1){const w=0.5-0.5*Math.cos(6.283*i/n),x=L[off+i]*w,t=6.28318*k*i/n;a+=x*Math.cos(t);q+=x*Math.sin(t)}const f=k*R/n;for(let j=0;j<8;j++)if(f>=bands[j]&&f<bands[j+1])E[j]+=a*a+q*q}const sum=E.reduce((x,y)=>x+y);
  const i16=new Int16Array(L.length*2);for(let i=0;i<L.length;i++){i16[2*i]=Math.max(-1,Math.min(1,L[i]))*32767;i16[2*i+1]=Math.max(-1,Math.min(1,Rr[i]))*32767}
  return{out,log,peak,bands:E.map((x,j)=>bands[j]+':'+(100*x/sum).toFixed(0)+'%').join(' '),nan:L.some(x=>x!==x)}}
 const r={};
 r.idle=await scene({secs:2,v:0,setup:(S)=>{S.set=null}});
 r.cruise110=await scene({secs:3,v:30.5});
 r.rain110=await scene({secs:3,v:30.5,look:'rain'});
 r.full=await scene({secs:8,v:8,setup:S=>{S.set=null},inp:()=>({thr:1,analog:true})});
 r.brake=await scene({secs:4,v:30,inp:t=>t>1?{brk:1,hard:true}:{}});
 r.swerve=await scene({secs:4,v:30,inp:t=>t>1?{steer:t%1.2>.6?1:-1,analog:true}:{}});
 r.passL=await scene({secs:6,v:28,setup:(S,car)=>car('sedan',-3.75,-60,48,{rush:1})});
 r.passL_leftTraffic=await scene({secs:6,v:28,sd:-1,setup:(S,car)=>car('sedan',-3.75,-60,48,{rush:1})});
 r.oncoming=await scene({secs:4,env:'rural',v:19,setup:(S,car)=>car('truck',-3.5,90,19,{h:Math.PI,big:true})});
 r.truckbeside=await scene({secs:3,v:24,setup:(S,car)=>car('truck',3.75,2,24,{big:true})});
 r.hornRear=await scene({secs:4,v:28,setup:(S,car)=>car('sedan',0,-15,28),inp:(t,S)=>{S.actors[0].horn=t>1&&t<2;return{}}});
 r.own=await scene({secs:3,v:28,inp:t=>({horn:t>1})});
 r.crash=await scene({secs:4,v:28,setup:(S,car)=>car('sedan',0,40,5)});
 return r});
for(const k in res){const q=res[k];console.log('\n'+k,'peak',q.peak.toFixed(2),q.nan?'NAN':'',q.bands);console.log(' L/R dB',q.out.map(o=>o[1]+'/'+o[2]).join('  '));console.log(' ',q.log.map(l=>l.map(x=>Array.isArray(x)?'['+x+']':x).join(',')).join('  '))}
await b.close();srv.close()})()
