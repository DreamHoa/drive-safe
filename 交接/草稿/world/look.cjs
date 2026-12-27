// node look.cjs outdir scenes.json [names]
const { chromium } = require('/opt/node-tools/node_modules/playwright'), fs=require('fs'), path=require('path');
const out=process.argv[2], sc=JSON.parse(fs.readFileSync(process.argv[3])), only=process.argv[4]?.split(','), [W,H]=(process.env.WxH||'1600x900').split('x').map(Number);
(async()=>{ fs.mkdirSync(out,{recursive:true}); const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}), p=await b.newPage({viewport:{width:W,height:H}});
 p.setDefaultTimeout(400000);
 p.on('pageerror',e=>console.log('PAGE ERROR',e.message)); p.on('console',m=>/error|warn/i.test(m.type())&&!/GPU stall|swiftshader/i.test(m.text())&&console.log(m.type(),m.text().slice(0,600)));
 await p.goto((process.env.URL||'http://localhost:8141')+'/test/mirrors.html'); await p.waitForFunction('window.ready',null,{timeout:400000});
 for(const [n,o] of Object.entries(sc)){ if(only&&!only.includes(n))continue; const t0=Date.now(); await p.setViewportSize(o.big?{width:1600,height:900}:{width:960,height:540});
  const r=await p.evaluate(async q=>{ if(q.top||q.rep){q.frames=0;q.cars=[...(q.cars||[]),['sedan',q.ego?.x||0,0]];} const r=await shot(q);
   if(q.top){ const [back,up,ahead,side=0]=q.top,C=W.cam; W.carG.visible=false; const a=W.at(S.ego.s,0,0),t=W.at(S.ego.s+ahead,0,0); C.position.set(a.x+side,a.y+up,a.z+back); C.lookAt(t.x,t.y,t.z); W.render(); r.calls=[W.r.info.render.calls]; W.carG.visible=true; }
   if(q.rep){ const C=W.cam,e=S.ego,a=W.at(e.s-13.5,e.x*.7,6.4),t=W.at(e.s+4,e.x*.7,.6); W.mirrorOn=false; W.carG.visible=false; C.position.set(a.x,a.y,a.z); C.lookAt(t.x,t.y,t.z); W.sky.position.copy(C.position); W.render(); r.calls=[W.r.info.render.calls]; W.carG.visible=true; }
   r.url=document.getElementById('c').toDataURL('image/jpeg',.93); return r; },o);
  if(r.url.length>5000) fs.writeFileSync(path.join(out,n+'.jpg'),Buffer.from(r.url.split(',')[1],'base64'));
  console.log(n.padEnd(14),'calls',r.calls.join(' '),'avg',r.avg,'tris',r.tris,((Date.now()-t0)/1000|0)+'s','jpg',r.url.length>>10); }
 await b.close(); })();
