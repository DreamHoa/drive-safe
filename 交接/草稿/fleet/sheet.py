# sheet.py out.jpg key... : contact sheet from r/
import sys,json
from PIL import Image,ImageDraw
V={x['u'][:8]:x for x in json.load(open('veh.json'))};ks=sys.argv[2:]
W=Image.new('RGB',(3*480,285*len(ks)));d=ImageDraw.Draw(W)
for j,k in enumerate(ks):
    for i in range(3):
        try:W.paste(Image.open(f'r/{k}_{i}.png').convert('RGB').resize((480,285)),(i*480,j*285))
        except Exception:pass
    try:s=json.load(open(f'r/{k}.json'))
    except Exception:s={}
    d.text((5,j*285+4),f"{k} {V.get(k,{}).get('n','')[:36]} / {V.get(k,{}).get('a','')} {s.get('tri',0)//1000}k {s.get('size')} mats {s.get('mats')}",fill=(255,0,0))
W.save(sys.argv[1],quality=86)
