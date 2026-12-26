import sys
from PIL import Image
a=Image.open('e2.png'); C=[(0,1,.38,.35),(1,1,.35,.3),(1,3,.6,.4),(1,4,.35,.35)]
o=Image.new('RGB',(1280,1000))
for i,(c,r,fx,fy) in enumerate([(1,0,.35,.36),(1,4,.3,.42),(1,3,.35,.4),(0,3,.35,.4)]):
    x=c*800+int(fx*800); y=r*500+int(fy*500); o.paste(a.crop((x,y,x+213,y+166)).resize((640,500),3),((i%2)*640,(i//2)*500))
o.save('crop.png')
