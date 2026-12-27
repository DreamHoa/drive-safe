import numpy as np, os
from PIL import Image, ImageFilter
S='/home/user/drive-safe/site/img/'; B='/tmp/claude-0/s/030704002320/scratchpad/world/'; O=B+'wt/site/img/'; v=[]
def save(im,n,**k):
    f=O+n+'.webp'; os.path.lexists(f) and os.remove(f); im.save(f,method=6,**k); print(n,im.size,os.path.getsize(f)//1024,'KB')
for n in ['tower','brick','old','office']:
    a=np.array(Image.open(S+f'f_{n}.webp').convert('RGB')).astype(float); L=a.mean(-1); 
    if n=='office': m=(L<152)&(a[...,2]-a[...,0]>8)
    else: m=(a[...,2]-a[...,0]>2)&(L<152)
    m=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(.8)); q=np.asarray(m)[...,None]/255.
    a=a*(1-q*.35) # real panes are darker than the wall; the street they mirror is added when drawing
    im=Image.fromarray(a.astype('uint8')); im.putalpha(Image.eval(m,lambda t:255-int(t*.94))); save(im,'f_'+n,quality=84,alpha_quality=70); v.append(m.convert('RGB')); v.append(im.convert('RGB'))
save(Image.open(B+'shops_d.png'),'shop',quality=80,alpha_quality=60); save(Image.open(B+'shops_n.png'),'shop_n',quality=74)
o=Image.new('RGB',(2048,1706)); [o.paste(x.resize((512,853)),((i%4)*512,(i//4)*853)) for i,x in enumerate(v)]; o.save(B+'fac.png')
