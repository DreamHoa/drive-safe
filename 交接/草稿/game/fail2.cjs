const { chromium } = require('playwright'), http=require('http'), fs=require('fs'), path=require('path'); const root='/home/user/drive-safe/site', out=process.argv[2];
const TYPE = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', json: 'application/json', txt: 'text/plain' };
(async()=>{ fs.mkdirSync(out,{recursive:true}); const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':TYPE[f.split('.').pop()]||'application/octet-stream'});r.end(d);});}); await new Promise(r=>s.listen(8251,r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const cases={ 'main丢失':['**/js/app/main.js'], '车辆清单丢失':['**/models/fleet.json'], '界面脚本丢失':['**/js/app/startup.js'] };
for (const [n,urls] of Object.entries(cases)) for (const [vn,vp] of [['电脑',{width:1280,height:720}],['手机横',{width:844,height:390}],['手机竖',{width:390,height:780}]]) { if (vn!=='电脑' && !/main|界面/.test(n)) continue;
 const c=await b.newContext({viewport:vp}), p=await c.newPage(); const errs=[]; p.on('console',m=>m.type()==='error'&&errs.push(m.text().slice(0,120))); for (const u of urls) await p.route(u,q=>q.abort('internetdisconnected'));
 if (n==='没有3D') await p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a);};});
 await p.goto('http://localhost:8251/index.html').catch(e=>errs.push(String(e))); for(let i=0;i<240;i++){ await p.waitForTimeout(250); if(await p.evaluate(`!document.getElementById('l-retry').hidden || !document.getElementById('menu').hidden`)) break; }
 await p.waitForTimeout(300); await p.screenshot({path:path.join(out,n+'-'+vn+'.png')});
 console.log(n,vn,await p.evaluate(`JSON.stringify({menu:!document.getElementById('menu').hidden,msg:document.getElementById('l-msg').textContent,detail:document.getElementById('l-detail').textContent,retry:!document.getElementById('l-retry').hidden,track:document.getElementById('l-track').hidden, box:(r=>[r.left,r.top,r.right,r.bottom].map(Math.round))(document.getElementById('l-retry').getBoundingClientRect())})`)); if (n==='main丢失'&&vn==='电脑') { await p.unroute(urls[0]); await p.click('#l-retry'); await p.waitForSelector('#menu:not([hidden])',{timeout:120000}); console.log('点重新加载后正常进入'); }
 await c.close(); }
await b.close(); s.close(); })();
