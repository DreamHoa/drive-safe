import sys
from PIL import Image
n=sys.argv[1]; W,H=1920,1080
im=Image.open(f'a/{n}.png').convert('RGB'); L=n[0]=='L'
a=im.crop((0,700,330,950)).resize((990,750)); b=im.crop((1600,600,1920,860)).resize((923,750)); c=im.crop((1190,110,1730,310)).resize((1913,709)) if not L else im.crop((190,110,730,310)).resize((1913,709))
o=Image.new('RGB',(1913,1460)); o.paste(a,(0,0)); o.paste(b,(990,0)); o.paste(c,(0,751)); o.save(f'a/{n}_c.png')
