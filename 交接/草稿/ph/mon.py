import sys
from PIL import Image
o=sys.argv[1]; fs=sys.argv[3:]; c=int(sys.argv[2]); ims=[Image.open(f).convert('RGB') for f in fs]; w,h=ims[0].size; k=1920/c/w; w2,h2=int(w*k),int(h*k)
s=Image.new('RGB',(w2*c,h2*(-(-len(ims)//c))))
for i,m in enumerate(ims): s.paste(m.resize((w2,h2),Image.LANCZOS),(i%c*w2,i//c*h2))
s.save(o,quality=88)
