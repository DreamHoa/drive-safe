# Flattens a normal map: takes out slow tilts (they make dark bars across the road in the headlamps). flat.py in.jpg out.webp
import sys, os, numpy as np
from PIL import Image
a=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float); n=a[...,:2]/127.5-1; H,W,_=n.shape
f=np.hypot(np.fft.fftfreq(H)[:,None]*H,np.fft.fftfreq(W)[None]*W); k=1-np.exp(-(f/14)**2)
for c in (0,1): n[...,c]=np.fft.ifft2(np.fft.fft2(n[...,c])*k).real
z=np.sqrt(np.clip(1-(n**2).sum(-1,keepdims=True),.05,1)); o=((np.concatenate([n,z],-1)+1)*127.5).round().clip(0,255).astype('uint8')
Image.fromarray(o).save(sys.argv[2],quality=84,method=6); b=np.array(Image.open(sys.argv[2]).convert('RGB')).astype(float); print(os.path.getsize(sys.argv[2])//1024,'KB',b.mean((0,1)),'rows',b[...,:2].mean(1).std(0))
