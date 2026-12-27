import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
import pickle
ps=load(sys.argv[1]); R=[]
for p in ps:
    if p['mat'].startswith('rubber'):
        L=islands(p)
        for k in np.unique(L): R.append(sub(p,L==k)['P'].mean(0))
R=np.array(R);R=R[np.argsort(R[:,2])];re=R[:2][np.argsort(R[:2,0])];fr=R[2:][np.argsort(R[2:,0])];print(re,fr)
f=(fr.mean(0)-re.mean(0));wb=np.linalg.norm(f);f/=wb;r=re[0]-re[1];r-=f*(r@f);r/=np.linalg.norm(r);u=np.cross(r,f);print('wb',wb,'up',u)
B=np.stack([r,u,-f]);s=2.90/wb;c=(re.mean(0)+fr.mean(0))/2;M=np.eye(4);M[:3,:3]=B*s;M[:3,3]=-B@c*s+np.array([0,.3667,0])
out=[xform(p,M) for p in ps if p['mat']!='Ground']
pickle.dump(out,open(sys.argv[2],'wb'))
for p in sorted(out,key=lambda p:p['mat']):a,b=bb(p);print(f"{p['name'][:42]:42} {p['mat'][:26]:26} {tri(p):6} x {a[0]:5.2f} {b[0]:5.2f} y {a[1]:5.2f} {b[1]:5.2f} z {a[2]:5.2f} {b[2]:5.2f}")
