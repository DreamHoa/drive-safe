import bpy,sys,numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[-1])
for o in bpy.data.objects:
    if o.type!='MESH': continue
    c=np.array([(o.matrix_world@v.co)[:] for v in o.data.vertices]); print(o.name, c.min(0).round(2), c.max(0).round(2))
