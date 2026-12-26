import bpy,sys,os
sys.path.insert(0,'/home/user/drive-safe/build');from carlib import *
reset(); bpy.ops.import_scene.gltf(filepath='obj/glb/5c17c582.glb')
P=flatten_import(Matrix.Rotation(-math.pi/2,4,'Z'),key=lambda o:(o.parent.name if o.parent else '')+'|'+o.name)
import numpy as np
A=np.vstack([co(o) for o in P.values()]);print('ALL',A.min(0),A.max(0))
for n,o in P.items(): c=co(o); print('P',n,o.data.materials[0].name,len(o.data.polygons),c.min(0).round(1),c.max(0).round(1))
for i in bpy.data.images: print('IMG',i.name,i.size[:]); i.filepath_raw=f'work/oldtex_{i.name.replace("/","_")}.png'; i.file_format='PNG'; i.save()
export('work/old0.glb'); bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/023068509043/scratchpad/cars/work/old0.blend')
