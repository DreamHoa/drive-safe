import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
import pickle
ps=pickle.load(open(sys.argv[1],'rb'))
for nm in ('Plane.046','Plane.043','Plane.044_B','Plane.045_B','Plane.063','Plane.065','Plane.075'):
    p=join([q for q in ps if q['name'].startswith(nm)]);print(nm)
    for x in np.arange(0,.9,.06):
        m=np.abs(p['P'][:,0]-x)<.012
        if m.sum(): q=p['P'][m];i=q[:,2].argmax() if q[:,2].mean()>0 else q[:,2].argmin();print('  x %.2f y %.3f..%.3f z %.3f..%.3f'%(x,q[:,1].min(),q[:,1].max(),q[:,2].min(),q[:,2].max()),'outermost y %.3f'%q[i,1])
