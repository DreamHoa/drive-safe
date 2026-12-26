import bpy,sys,numpy as np
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=sys.argv[-1])
for o in bpy.data.objects:
    if o.name in('head','tail') or o.name.startswith('head') or o.name.startswith('tail'):
        c=np.array([(o.matrix_world@v.co)[:] for v in o.data.vertices]); c=c[c[:,0]>.3]; print(o.name,'min',c.min(0).round(3),'max',c.max(0).round(3),'mean',c.mean(0).round(3))
dg=bpy.context.evaluated_depsgraph_get(); s=bpy.context.scene
for x in (.55,.6,.65,.7,.75):
    for z in (.7,.73,.76,.8,.85,.9): 
        r=[s.ray_cast(dg,Vector((x,sg*4,z)),Vector((0,-sg,0)))[1].y for sg in(1,-1)]; print(x,z,[round(q,3) for q in r],end=' | ')
    print()
