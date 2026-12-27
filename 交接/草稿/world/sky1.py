import sys; sys.path.insert(0,'/tmp/claude-0/s/030704002320/scratchpad/world')
from hdr import load; import numpy as np
P='/tmp/claude-0/s/030704002320/scratchpad/world/phv/'
for n in ['kloofendal_48d_partly_cloudy_puresky','kloofendal_overcast_puresky','overcast_soil_puresky','kloppenheim_06_puresky']:
    a=load(P+n+'.hdr'); np.save(P+n+'.npy',a.astype(np.float16)); H,W,_=a.shape; L=a@np.array([.2126,.7152,.0722],np.float32); y,x=np.unravel_index(L[:H//2].argmax(),(H//2,W)); f=lambda e0,e1:a[int((90-e1)/180*H):int((90-e0)/180*H)].mean((0,1)).round(3)
    print(n,a.shape,'sun el',90-y/H*180,'az',x/W*360,'max',L.max(),'hor',f(2,8),'mid',f(10,30),'high',f(40,80),'pct',np.percentile(L[:H//2],[50,90,99,99.9]).round(2))
