from PIL import Image, ImageFilter; import numpy as np
S='/home/user/drive-safe/site/img/'; O='/tmp/claude-0/s/030704002320/scratchpad/world/wt/site/img/'; P='/tmp/claude-0/s/030704002320/scratchpad/world/phv/'
import os
def out(im,n,q=86):
    f=O+n+'.webp'
    if os.path.lexists(f): os.remove(f)
    im.save(f,quality=q,method=6); print(n,os.path.getsize(f)//1024,'KB')
a=np.array(Image.open(P+'asphalt_pit_lane_diff.jpg').convert('RGB')).astype(float); old=np.array(Image.open(S+'asphalt.webp').convert('RGB')).astype(float); print('old mean',old.mean((0,1)),old.std(),'new',a.mean((0,1)),a.std())
L=a@[.3,.59,.11]; lo=np.array(Image.fromarray(L.astype('uint8')).resize((8,8),Image.BOX).resize((1024,1024),Image.BICUBIC)).astype(float); L=L-lo*.8; L=(L-L.mean())/L.std()
b=92+L*15; rgb=np.stack([b*1.0,b*.995,b*.975],-1); out(Image.fromarray(rgb.clip(0,255).astype('uint8')),'asphalt',80)
out(Image.open(P+'asphalt_pit_lane_nor_gl.jpg').convert('RGB'),'asphalt_n',82)
g=np.array(Image.open(S+'grass.webp').convert('RGB')).astype(float); L=g@[.3,.59,.11]; red=(g[...,0]-g[...,1]); t=((L-L.mean())/L.std()); 
base=np.array([74,88,38.]); k=(1+t*.32)[...,None]; dry=np.clip(red/60,0,1)[...,None]; c=base*k*(1-dry)+np.array([112,102,62.])*k*dry
out(Image.fromarray(c.clip(0,255).astype('uint8')),'grass',82); print(c.mean((0,1)))
