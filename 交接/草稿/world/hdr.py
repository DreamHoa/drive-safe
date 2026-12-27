import numpy as np
def load(f):
    b=open(f,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); d=b[i:j].split(); H,W=int(d[1]),int(d[3]); p=j+1; out=np.zeros((H,W,4),np.uint8); a=np.frombuffer(b,np.uint8)
    for y in range(H):
        assert a[p]==2 and a[p+1]==2; p+=4
        for c in range(4):
            x=0
            while x<W:
                n=b[p]; p+=1
                if n>128: out[y,x:x+n-128,c]=b[p]; p+=1; x+=n-128
                else: out[y,x:x+n,c]=a[p:p+n]; p+=n; x+=n
    e=out[...,3:].astype(np.int32); return np.where(e>0,out[...,:3]*np.ldexp(1.0,e-136),0).astype(np.float32)
