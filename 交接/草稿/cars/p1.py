import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
ps=load(sys.argv[1])
for p in ps:
    if p['mat'].startswith('rubber'):
        print(p['name'],p['mat'],tri(p),bb(p)); L=islands(p)
        for k in np.unique(L):
            q=sub(p,L==k)
            if tri(q)>300: 
                c=(bb(q)[0]+bb(q)[1])/2;c=q['P'].mean(0);u,s,v=np.linalg.svd(q['P']-c,full_matrices=False);d=(q['P']-c)@v[2];print('   isl',tri(q),c.round(2),'axis',v[2].round(3),'R',np.linalg.norm((q['P']-c)-d[:,None]*v[2],axis=1).max().round(2),'w',np.ptp(d).round(2))
