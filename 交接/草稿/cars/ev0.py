import bpy,sys
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='obj/glb/95f32d0d.glb')
k=4.86/8.29; M=Matrix.Translation((0,-.65*k,0))@Matrix.Rotation(-1.5707963,4,'Z')@Matrix.Scale(k,4)
ms=[o for o in bpy.data.objects if o.type=='MESH']
W={o:o.matrix_world.copy() for o in ms}
for o in ms: o.parent=None; o.data=o.data.copy(); o.data.transform(M@W[o]); o.matrix_world=Matrix()
for o in list(bpy.data.objects):
    if o.type!='MESH': bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/030704002320/scratchpad/cars/w/ev0.blend')
bpy.ops.export_scene.gltf(filepath='/tmp/claude-0/s/030704002320/scratchpad/cars/w/ev0.glb',export_yup=True)
