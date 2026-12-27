# Dusk and rain skies (Poly Haven, CC0): belfast_sunset_puresky, mud_road_puresky. Same storage as sky2.py: square root of brightness / 4, sun in the middle.
import numpy as np, os, sys
from PIL import Image
P='/tmp/claude-0/s/030704002320/scratchpad/world/phv/'; O='/home/user/drive-safe/site/img/'; M=4.0; W0,H0=3072,768
def get(n,az):
    a=np.nan_to_num(np.load(P+n+'.npy').astype(np.float32),posinf=60000); H,W,_=a.shape; a=np.roll(a[:H//2],W//2-int(az/360*W),1); return np.stack([np.asarray(Image.fromarray(a[...,c]).resize((W0,H0),Image.LANCZOS)) for c in range(3)],-1)
def put(b,o,q=86):
    f=O+o+'.webp'; Image.fromarray((np.sqrt(b.clip(0,M)/M)*255+np.random.rand(*b.shape)-.5).round().clip(0,255).astype('uint8')).save(f,quality=q,method=6); print(o,os.path.getsize(f)//1024,'KB','hor',b[-60:-8].mean((0,1)).round(3),'hor sun side',b[-60:-8,W0//2-300:W0//2+300].mean((0,1)).round(3),'top',b[:300].mean((0,1)).round(3))
lum=np.array([.2126,.7152,.0722],np.float32)
def dusk():
    a=get('belfast_sunset_puresky',217.6); el=(np.arange(H0)[::-1]+.5)/H0*90
    src=np.where(el<30,np.maximum(el-3.4*(1-el/30),.9+el*.12),el) # the band of light stands clear of the trees
    y=((90-src)/90*H0-.5).clip(0,H0-1); i=np.floor(y).astype(int).clip(0,H0-2); f=(y-i)[:,None,None]; a=a[i]*(1-f)+a[i+1]*f
    L=(a@lum)[...,None]; a=a/1.0; k=2.0; S=np.where(L>k,k+(M*.92-k)*(1-np.exp(-(L-k)/6)),L)/np.maximum(L,1e-6); a=a*S
    e=el[:,None,None]; x=(np.arange(W0)/W0-.5)*360; near=np.exp(-(x/75.)**2)[None,:,None]
    pink=np.array([1.13,.95,.92],np.float32); L=(a@lum)[...,None]; w=np.clip(1-e/60,0,1); a=a*(1-w)+a*pink*w # evening red reaches up into the clouds
    a=a+near*np.exp(-(e/13.)**1.3)*np.array([.42,.15,.03],np.float32); sun=near*np.exp(-(e/11.)); a[...,1:2]*=1-.16*sun; a[...,2:3]*=1-.05*sun
    put(a,'sky_dusk')
def rain():
    from PIL import ImageFilter
    a=get('mud_road_puresky',250); L=np.log(a@lum+1e-3); H=ImageFilter
    def blur(l,s): q=np.pad(l,((s*2,s*2),(s*2,s*2)),mode='reflect'); q[:, :s*2]=np.pad(l,((s*2,s*2),(0,0)),mode='reflect')[:,-s*2:]; q[:,-s*2:]=np.pad(l,((s*2,s*2),(0,0)),mode='reflect')[:,:s*2]; lo,hi=q.min(),q.max(); im=Image.fromarray(((q-lo)/(hi-lo)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(s)); return (np.asarray(im).astype(np.float32)/255*(hi-lo)+lo)[s*2:-s*2,s*2:-s*2]
    d=L-blur(L,150); el=(np.arange(H0)[::-1]+.5)/H0*90; fade=np.clip(el/14,0,1)[:,None]**.8
    b=np.exp(d*1.0*fade)*(1.06-.20*np.clip(el/50,0,1)[:,None]); put(np.repeat(b[...,None],3,2),'sky_rain')
{'dusk':dusk,'rain':rain}[sys.argv[1]]()
