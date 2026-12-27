import sys; sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
ps=load(sys.argv[-1]); 
mn = np.min([bb(p)[0] for p in ps], 0); mx = np.max([bb(p)[1] for p in ps], 0); c = (mn + mx) / 2; c[1] = mn[1]; s = 4.96 / (mx - mn)[2]; ps = [xform(p, R4(math.pi, 'Y') @ S4(s) @ T4(*-c)) for p in ps]
for p in ps:
    a,b=bb(p)
    if b[2]>2: print(p['name'],p['mat'],len(p['P']) if 'P' in p else '',a.round(2),b.round(2))
