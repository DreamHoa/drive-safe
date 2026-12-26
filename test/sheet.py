import asyncio,json,sys
from playwright.async_api import async_playwright
from PIL import Image
L=sys.argv[1].split('|')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':800,'height':450});pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print('LOG',m.text[:1500]) if m.type=='error' else None)
        await pg.goto('http://localhost:8123/test/view.html');await pg.wait_for_function('!!window.ready',timeout=90000);o=Image.new('RGB',(1600,450*((len(L)+1)//2)))
        for j,a in enumerate(L):
            print(a,await pg.evaluate(f"shot({a})"));await pg.screenshot(path='/tmp/x.png');o.paste(Image.open('/tmp/x.png').convert('RGB'),(800*(j%2),450*(j//2)))
        o.save('/tmp/g0.png');await b.close()
asyncio.run(main())
