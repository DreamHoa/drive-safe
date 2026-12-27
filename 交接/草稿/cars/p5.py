# list parts, normalised: length to given metres, forward -z.  p5.py src out.pkl length flip
import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
import pickle
ps=load(sys.argv[1]);L=float(sys.argv[3]);mn=np.min([bb(p)[0] for p in ps],0);mx=np.max([bb(p)[1] for p in ps],0);s=L/(mx-mn)[2];c=(mn+mx)/2;c[1]=mn[1]
M=R4(math.pi if sys.argv[4]=='1' else 0,'Y')@S4(s)@T4(*-c);ps=[xform(p,M) for p in ps];pickle.dump(ps,open(sys.argv[2],'wb'));print('size',(mx-mn)*s,'scale',s)
for p in sorted(ps,key=lambda p:p['mat']):a,b=bb(p);print(f"{p['name'][:42]:42} {p['mat'][:26]:26} {tri(p):6} x {a[0]:5.2f} {b[0]:5.2f} y {a[1]:5.2f} {b[1]:5.2f} z {a[2]:5.2f} {b[2]:5.2f}")
