import sys,glob
from PIL import Image,ImageDraw
d=sys.argv[1]; fs=sorted(glob.glob(f'ref/{d}/*.jpg')); W,H,C=480,330,4; ims=[]
for f in fs:
    try: i=Image.open(f).convert('RGB'); i.thumbnail((W,H)); ims.append((f,i))
    except Exception as e: pass
R=-(-len(ims)//C); s=Image.new('RGB',(W*C,H*R))
for k,(f,i) in enumerate(ims): s.paste(i,(k%C*W,k//C*H)); ImageDraw.Draw(s).text((k%C*W+4,k//C*H+4),f[-6:-4],fill=(255,0,0))
s.convert('RGB').save(f'ref/{d}.jpg',quality=80)
