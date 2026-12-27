# sheet.py out.png cols width file...
import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); a=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
a=[i.resize((w,i.height*w//i.width),Image.LANCZOS) for i in a]; h=max(i.height for i in a); r=-(-len(a)//c)
s=Image.new('RGB',(w*c,h*r)); [s.paste(x,((i%c)*w,(i//c)*h)) for i,x in enumerate(a)]; s.save(o)
