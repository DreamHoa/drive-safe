import asyncio,json,base64,io,os
from playwright.async_api import async_playwright
from PIL import Image
T=[('oak','Oak Medium',11,{'leaves':{'count':14}}),('ash','Ash Medium',5,{}),('aspen','Aspen Medium',3,{'leaves':{'type':'ash','tint':0xd6e0a8,'count':26,'size':5.5}}),('pine','Pine Medium',7,{}),('bush','Bush 1',4,{}),('bush2','Bush 2',9,{'leaves':{'type':'ash','tint':0xc9d8a4,'count':8}})]
async def main():
    os.makedirs('raw/t',exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page();pg.on('pageerror',lambda e:print('ERR',e));await pg.goto('http://localhost:8123/test/tree.html');await pg.wait_for_function('!!window.ready',timeout=60000);sheet=[]
        for n,pr,s,o in T:
            r=await pg.evaluate('([a,b,c,d])=>make(a,b,c,d)',[pr,s,o,768])
            print(n,[round(v,1) for v in r['size']],[(q['tri'],hex(q['color'] or 0),q['rep']) for q in r['parts']])
            json.dump(r,open(f'raw/t/{n}.json','w'));im=Image.open(io.BytesIO(base64.b64decode(r['imp'][0].split(',')[1])));bg=Image.new('RGB',im.size,(150,170,190));bg.paste(im,(0,0),im);sheet.append(bg.resize((330,int(330*im.size[1]/im.size[0]))))
        W=Image.new('RGB',(330*len(sheet),600));[W.paste(x,(330*i,0)) for i,x in enumerate(sheet)];W.save('/tmp/trees.png');await b.close()
asyncio.run(main())
