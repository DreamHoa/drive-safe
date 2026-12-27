import numpy as np, os
from PIL import Image
P='/tmp/claude-0/s/030704002320/scratchpad/world/phv/'; O='/tmp/claude-0/s/030704002320/scratchpad/world/wt/site/img/'
for n,o,az in [('kloofendal_48d_partly_cloudy_puresky','sky_day',214.2),('kloofendal_overcast_puresky','sky_overcast',209.4),('overcast_soil_puresky','sky_rain',168),('kloppenheim_06_puresky','sky_dusk',220.25)]:
    a=np.nan_to_num(np.load(P+n+'.npy').astype(np.float32),posinf=60000); H,W,_=a.shape; a=a[:H//2]; a=np.roll(a,W//2-int(az/360*W),1)
    L=(a@np.array([.2126,.7152,.0722],np.float32))[...,None]; h=H//2; ring=L[int(h*(1-35/90)):int(h*(1-4/90))].mean(); a=a/ring; L=L/ring
    M=4.0; a=a*np.minimum(1,np.where(L>2.2,2.2+(M-2.2)*(1-np.exp(-(L-2.2)/3)),L)/np.maximum(L,1e-6)) # soft shoulder, the sun itself is drawn by the shader
    chans=[np.asarray(Image.fromarray(a[...,c]).resize((3072,768),Image.LANCZOS)) for c in range(3)]; b=np.stack(chans,-1).clip(0,M); hor=b[-int(768*7/90):].mean((0,1)); print(o,'ring',ring,'hor/ring',hor.round(3),'top',b[:300].mean((0,1)).round(2))
    f=O+o+'.webp'; Image.fromarray((np.sqrt(b/M)*255+np.random.rand(*b.shape)-.5).round().clip(0,255).astype('uint8')).save(f,quality=84,method=6); print(os.path.getsize(f)//1024,'KB')
