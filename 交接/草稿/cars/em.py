import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
import pickle
for f in ('tucson','q7'):
    for p in pickle.load(open(f'src/{f}.pkl','rb')):
        if 'wheel' in p['name']: continue
        L=islands(p)
        for k in np.unique(L):
            q=sub(p,L==k);a,b=bb(q)
            if max(-a[0],b[0])<.3 and a[1]>.4 and abs((a[2]+b[2])/2)>1.9: print(f,p['mat'],k,tri(q),a.round(3),b.round(3))
