import bpy,sys,numpy as np
bpy.ops.wm.open_mainfile(filepath='w/ev0.blend')
o=[o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name=='Material.018'][0]
c=np.array([v.co for v in o.data.vertices]); n=np.array([v.normal for v in o.data.vertices])
s=(c[:,0]>.6)&(c[:,2]>.6)&(c[:,2]<.95)&(c[:,1]>-1.4)&(c[:,1]<.7)&(n[:,0]>-.5)
p=c[s]
# residual from local plane-ish poly
A=lambda q:np.stack([q[:,1]**i*q[:,2]**j for i in range(6) for j in range(5) if i+j<7],1)
k=np.ones(len(p),bool)
for _ in range(8):
    f=np.linalg.lstsq(A(p[k]),p[k][:,0],rcond=None)[0]; r=p[:,0]-A(p)@f; k=abs(r)<max(.004,1.5*np.std(r[k]))
b=r<-.005; print(np.std(r[k]),b.sum())
import collections
h=collections.Counter((round(y/.05)*.05,round(z/.04)*.04) for y,z in p[b][:,1:])
for a in sorted(h): print([round(v,2) for v in a],h[a])
for m in('Material.069','Material.070'):
    o=[o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name==m][0];print(m,np.array([v.co for v in o.data.vertices]).mean(0))
