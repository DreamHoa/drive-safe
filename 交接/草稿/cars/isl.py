import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
import pickle,re
ps=pickle.load(open(sys.argv[1],'rb'))
for p in ps:
    if not re.search(sys.argv[2],p['name']+'|'+p['mat']): continue
    L=islands(weld(p) if 0 else p)
    print('##',p['name'],p['mat'],tri(p),len(np.unique(L)))
    for k in np.unique(L):
        q=sub(p,L==k);a,b=bb(q)
        if (b[0]+a[0])/2<-.02: continue
        print(f"  {k:4} t{tri(q):5} x {a[0]:5.2f} {b[0]:5.2f} y {a[1]:5.2f} {b[1]:5.2f} z {a[2]:5.2f} {b[2]:5.2f}")
