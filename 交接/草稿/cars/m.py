import bpy,numpy as np,sys
sys.path.insert(0,'/home/user/drive-safe/build');from carlib import *
bpy.ops.wm.open_mainfile(filepath='w/ev0.blend')
b=bvh([o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name=='Material.018'])
for z in np.arange(.56,.16,-.02):
    r=''
    for x in np.arange(0,.98,.02):
        h=b.ray_cast(Vector((x,4,z)),Vector((0,-1,0)));r+= '.' if h[0] is None or h[0].y<1.7 else '#'
    print(round(z,2),r)
