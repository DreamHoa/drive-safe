import asyncio
from playwright.async_api import async_playwright
from PIL import Image
J=["[['sedan',-4.4,9,{id:0,c:0x23282d}],['suv',-1.4,9,{c:0x7a1518}],['hatch',1.5,9],['mpv',4.4,9,{c:0x1f3a63}]],'overcast',-.4","[['taxi',-4,9],['sedan',-1.2,9,{id:1}],['sedan',1.6,9,{id:2,c:0x8d9297}],['suv',4.6,9]],'day',2.7","[['truck',-3.6,16],['flatbed',.6,16],['bus',5,17]],'overcast',-.35,{y:1.9}","[['person',-3,6,{u:1.3}],['person',-1.9,6,{u:3}],['person',-.8,6,{u:0}],['child',.2,6,{u:2.8}],['scooter',1.6,6],['tricycle',3.4,7]],'overcast',-.6,{y:1.4,p:-.09}","[['dog',-2.2,5,{u:4}],['cow',-.2,7,{u:1.2}],['tyre',2,5],['plank',3.3,6],['box',2.6,8]],'day',1.2,{y:1.3,p:-.13}","[['scooter',-1.5,4.5],['person',.4,4,{u:1.3}],['door',2,5,{open:1}]],'day',2.5,{y:1.3,p:-.06}"]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':900,'height':450});pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print('LOG',m.text[:500]) if m.type=='error' else None)
        await pg.goto('http://localhost:8123/test/close.html');await pg.wait_for_function('!!window.ready',timeout=90000);o=Image.new('RGB',(1800,1350))
        for i,a in enumerate(J): await pg.evaluate(f"show({a})");await pg.screenshot(path='/tmp/x.png');o.paste(Image.open('/tmp/x.png').convert('RGB'),(900*(i%2),450*(i//2)))
        o.save('/tmp/cl.png');await b.close()
asyncio.run(main())
