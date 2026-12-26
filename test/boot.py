import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':640,'height':360});pg.on('console',lambda m:print('LOG',m.type,m.text[:600]) if 'ReadPixels' not in m.text else None);pg.on('pageerror',lambda e:print('ERR',e));pg.on('requestfailed',lambda r:print('REQ',r.url))
        await pg.goto('http://localhost:8123/site/index.html')
        for i in range(12):
            await pg.wait_for_timeout(3000);m=await pg.evaluate("document.body.dataset.mode+' '+document.getElementById('l-bar').style.width+' '+document.getElementById('l-msg').textContent");print(m)
            if m.startswith('menu'):break
        await b.close()
asyncio.run(main())
