const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:640,height:360}}); p.setDefaultTimeout(600000);
 let bad=0; p.on('pageerror',e=>{bad++;console.log('PAGE ERROR',e.message)}); p.on('console',m=>/error|warn/i.test(m.type())&&!/GPU stall|swiftshader/i.test(m.text())&&(bad++,console.log(m.type(),m.text().slice(0,500))));
 await p.goto('http://localhost:8141/test/mirrors.html'); await p.waitForFunction('window.ready');
 for(const [c,e,s,side] of [['cn','rural',2050,'R'],['cn','rural',2050,'L'],['ph','rural',670,'R'],['cn','city',2285,'L'],['ph','city',2000,'R'],['cn','hwy',10560,'R'],['ph','hwy',2130,'R'],['cn','rural',2050,'R'],['ph','rural',670,'R'],['cn','rural',2050,'R']]){
  const r=await p.evaluate(async o=>{const r=await shot(o);return [r.calls.join(' '),W.r.info.memory.geometries,W.r.info.memory.textures,W.r.info.programs.length]},{country:c,env:e,s,side,frames:3,cars:[['sedan',0,30]]}); console.log(c,e,side,'calls',r[0],'geo',r[1],'tex',r[2],'prog',r[3]); }
 console.log('problems',bad); await b.close(); })();
