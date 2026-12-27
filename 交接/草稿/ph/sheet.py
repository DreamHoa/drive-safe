import sys
from PIL import Image
out,c,*f=sys.argv[1:];c=int(c);I=[Image.open(x).convert('RGB').resize((960,540)) for x in f];s=Image.new('RGB',(960*c,540*((len(I)+c-1)//c)))
for i,m in enumerate(I): s.paste(m,(i%c*960,i//c*540))
s.save(out,quality=88)
