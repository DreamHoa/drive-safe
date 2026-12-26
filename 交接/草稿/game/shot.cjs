const { chromium } = require('playwright'), http=require('http'),fs=require('fs'),path=require('path');
const T={html:'text/html',js:'text/javascript',webp:'image/webp',json:'application/json'};
(async()=>{const root='/home/user/drive-safe/site';const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f.endsWith('/')?f+'index.html':f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(8133);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log('con',m.text().slice(0,300)));
console.time('load');await p.goto('http://localhost:8133/index.html');await p.waitForSelector('#menu:not([hidden])',{timeout:100000});console.timeEnd('load');
await p.waitForTimeout(1500);await p.screenshot({path:'0menu.png'});
await p.click('#go');await p.evaluate(async()=>{const {debug:d}=await import('./js/game.js');for(let i=0;i<120;i++)d.advance(1/60,{thr:1,brk:0,steer:0})});await p.waitForTimeout(3000);await p.screenshot({path:'0run.png'});
await b.close();srv.close()})();
