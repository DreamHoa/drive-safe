# vw.py in.glb out.png "exclude-regex" "x,y,z,lens,tx,ty,tz|..." [W H samples] [clay] : length normalised to 4.7, y = length axis
import bpy,sys,math,json,re
from mathutils import Vector,Matrix
src,out,ex,cams=sys.argv[1:5];W,H,SM=[int(v) for v in (sys.argv[5:8] or (640,380,8))];clay='clay' in sys.argv;flip='flip' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src);S=bpy.context.scene
ms=[]
for o in list(S.objects):
    if o.type!='MESH':continue
    ns=o.name+'|'+'|'.join(s.material.name for s in o.material_slots if s.material)
    if not len(o.data.polygons) or (ex and re.search(ex,ns,re.I)):bpy.data.objects.remove(o);continue
    ms.append(o)
bpy.context.view_layer.update()
if 'list' in sys.argv:
    for o in ms:
        c=[o.matrix_world@Vector(b) for b in o.bound_box];print('OBJ',o.name[:40],[s.material.name[:24] for s in o.material_slots if s.material],sum(len(p.vertices)-2 for p in o.data.polygons),[round(min(p[i] for p in c),2) for i in range(3)],[round(max(p[i] for p in c),2) for i in range(3)])
    sys.exit()
pts=[o.matrix_world@Vector(b) for o in ms for b in o.bound_box];mn=Vector([min(p[i] for p in pts) for i in range(3)]);mx=Vector([max(p[i] for p in pts) for i in range(3)]);sz=mx-mn
lon=0 if sz.x>sz.y else 1;sc=4.7/sz[lon];ce=(mn+mx)/2;ce.z=mn.z;M=Matrix.Rotation((math.pi/2 if lon==0 else 0)+(math.pi if flip else 0),4,'Z')@Matrix.Scale(sc,4)@Matrix.Translation(-ce)
for o in list(S.objects):
    if o.parent is None:o.matrix_world=M@o.matrix_world
W_=bpy.data.worlds.new('w');S.world=W_;W_.use_nodes=True;nt=W_.node_tree
for n in list(nt.nodes):nt.nodes.remove(n)
bg=nt.nodes.new('ShaderNodeBackground');ow=nt.nodes.new('ShaderNodeOutputWorld');tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');cr=nt.nodes.new('ShaderNodeValToRGB');L=nt.links.new
L(tc.outputs['Generated'],sp.inputs[0]);L(sp.outputs[2],cr.inputs[0]);L(cr.outputs[0],bg.inputs[0]);L(bg.outputs[0],ow.inputs[0])
e=cr.color_ramp.elements;e[0].position=0;e[0].color=(.10,.11,.10,1);e[1].position=.6;e[1].color=(.35,.6,1.1,1);x=e.new(.07);x.color=(.12,.13,.12,1);x=e.new(.09);x.color=(.95,.97,1,1)
bpy.ops.object.light_add(type='SUN',rotation=(.7,.3,.5));bpy.context.object.data.energy=2.5
bpy.ops.mesh.primitive_plane_add(size=80);g=bpy.context.object;m=bpy.data.materials.new('g');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.1,.1,.1,1);g.data.materials.append(m)
if clay:
    cm=bpy.data.materials.new('c');cm.use_nodes=True;b=cm.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.35,.37,.4,1);b.inputs['Roughness'].default_value=.2;S.view_layers[0].material_override=cm
S.render.engine='CYCLES';S.cycles.samples=SM;S.cycles.use_denoising=True;S.cycles.max_bounces=4;S.render.threads_mode='FIXED';S.render.threads=2;S.render.resolution_x=W;S.render.resolution_y=H;S.view_settings.view_transform='AgX';S.render.use_persistent_data=True
cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam
for i,c in enumerate(cams.split('|')):
    x,y,z,l,a,b,d=map(float,c.split(','));cd.lens=l;cam.location=(x,y,z);cam.rotation_euler=(Vector((a,b,d))-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler();S.render.filepath=f'{out}_{i}.png';bpy.ops.render.render(write_still=True)
print('SIZE',[round(v*sc,2) for v in sz],'raw',[round(v,3) for v in sz])
