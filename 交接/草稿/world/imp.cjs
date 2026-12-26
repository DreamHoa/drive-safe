const { chromium } = require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('http://localhost:8132/test/close.html');
for(const f of ['js/sim.js','js/world.js']) console.log(f,await p.evaluate(f=>import('/site/'+f).then(()=>'ok',e=>e.stack),f));await b.close()})();
