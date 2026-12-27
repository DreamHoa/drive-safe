# Opens the real page and drives it with real key presses.
import asyncio
from playwright.async_api import async_playwright
D="(await import('./js/app/main.js')).debug"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720});errs=[]
        pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
        ev=lambda s:pg.evaluate("(async()=>{const d="+D+";"+s+"})()")
        await pg.goto('http://localhost:8123/site/index.html');await pg.wait_for_selector('#menu:not([hidden])',timeout=90000);await pg.wait_for_timeout(2500);await pg.screenshot(path='/tmp/p_menu.png')
        await pg.click('#go');await pg.set_viewport_size({'width':420,'height':236});v0=await ev("d.S.next=1e9;return d.S.ego.v*3.6")
        await pg.keyboard.down('ArrowUp');t0=await ev("return d.S.t")
        await pg.wait_for_timeout(5000);v1=await ev("return [d.S.ego.v*3.6,d.S.t]");await pg.keyboard.up('ArrowUp')
        await pg.keyboard.press('c');s=await ev("return d.S.set*3.6");await pg.keyboard.down('ArrowLeft');await pg.wait_for_timeout(250);await pg.keyboard.up('ArrowLeft');x=await ev("return d.S.ego.x")
        await pg.keyboard.down('Space');await pg.wait_for_timeout(9000);v2=await ev("return [d.S.ego.v*3.6,d.S.t,d.mode]");await pg.keyboard.up('Space');print('start',v0,'after gas',v1,'from t',t0,'cruise',s,'x after left tap',x,'after brake',v2)
        if v2[2]=='run':
            # scripted driver on the live page until some events and one crash have happened
            pass
        await pg.set_viewport_size({'width':1280,'height':720})
        r=await ev("""d.startTrip();const {leader}=await import('./js/drive/index.js');let n=0;while(!d.S.hit&&n++<60*400){const S=d.S,e=S.ego,f=leader(S),E=S.ev;let i={thr:e.v<35?1:0,brk:0,steer:0};if(f){const s=f.gap-Math.max(0,f.rel)**2/10;if(s<e.v*.7+1.5)i={thr:0,brk:s<e.v*.4?.4:0,steer:0}}if(E&&E.onset!==null){i={thr:0,brk:S.done.length<3&&S.t-E.onset>.6?1:0,steer:0}}d.advance(1/60,i);if(S.done.length==2&&!window.snapd){window.snapd=1;break}}return [d.S.t,d.S.done.length]""");await pg.wait_for_timeout(1200);await pg.screenshot(path='/tmp/p_run.png')
        r2=await ev("""const {leader}=await import('./js/drive/index.js');let n=0;while(d.S.state!=='done'&&n++<60*600){const S=d.S,e=S.ego,f=leader(S),E=S.ev;let i={thr:e.v<35?1:0,brk:0,steer:0};if(f){const s=f.gap-Math.max(0,f.rel)**2/10;if(s<e.v*.7+1.5)i={thr:0,brk:s<e.v*.4?.4:0,steer:0}}if(E&&E.onset!==null&&S.ego.v>15)i={thr:0,brk:S.t-E.onset>1.6?1:0,steer:0};d.advance(1/60,i)}return [d.S.t,d.S.hit]""");print(r,r2)
        await pg.wait_for_selector('#debrief:not([hidden])',timeout=60000);await pg.wait_for_timeout(1200);await pg.screenshot(path='/tmp/p_debrief.png');print((await pg.inner_text('#debrief')).replace('\n',' | '))
        await pg.click('#next');await pg.wait_for_timeout(800);print('mode after continue',await ev("return d.mode"));w0=await ev("d.S.next=1e9;const l=d.world.look;d.world.drift(l==='rain'?'day':'rain',1.5);return l");await pg.wait_for_timeout(9000);print('weather',w0,'->',await ev("return [d.world.look,d.world.P.rain,d.mode]"));await pg.keyboard.press('Escape');await pg.click('#quit');await pg.screenshot(path='/tmp/p_sum.png')
        await pg.click('#home');await pg.click('#cr');await pg.wait_for_timeout(300);await pg.screenshot(path='/tmp/p_cr.png');await pg.click('#cr-back');await pg.set_viewport_size({'width':390,'height':780});await pg.wait_for_timeout(800);await pg.screenshot(path='/tmp/p_mob.png');print('errors',errs);await b.close()
asyncio.run(main())
