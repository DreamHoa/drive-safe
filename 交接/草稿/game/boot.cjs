const { chromium } = require('playwright'), http=require('http'), fs=require('fs'), path=require('path'); const root='/home/user/drive-safe/site';
const TYPE = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', json: 'application/json', txt: 'text/plain' };
(async()=>{ const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':TYPE[f.split('.').pop()]||'application/octet-stream'});r.end(d);});}); await new Promise(r=>s.listen(8270,r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for (const land of ['ph']) { const c=await b.newContext({viewport:{width:1280,height:720}}), p=await c.newPage(); p.setDefaultTimeout(400000); p.on('console',m=>console.log('  ',m.type(),m.text().slice(0,200)));
 await p.addInitScript(l=>{ localStorage.setItem('drive-safe-v3',JSON.stringify({guided:9,opt:{country:l,look:'rain',env:'rural'}})); const t0=performance.now(); let last=''; setInterval(()=>{ const m=document.getElementById('l-msg'); const v=(m?.textContent||'')+' '+(document.getElementById('l-bar')?.style.width||'')+' '+(document.getElementById('menu')?.hidden===false?'菜单':''); if(v!==last){last=v;(window.LG??=[]).push([Math.round(performance.now()),v]);} },50); },land);
 for (const n of ['第一次']) { const t=Date.now(); if(n==='第一次') await p.goto('http://localhost:8270/index.html'); else await p.reload(); await p.waitForSelector('#menu:not([hidden])'); console.log(land,n,((Date.now()-t)/1000).toFixed(1)+' 秒', JSON.stringify((await p.evaluate('LG')).filter((x,i,a)=>1))); }
 await c.close(); }
await b.close(); s.close(); })();
