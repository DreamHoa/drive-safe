# bv/bin/python -I rn.py in.glb out.png [length_m] [clay] : two 3/4 views and a side, Cycles
import bpy,sys,math,json
from mathutils import Vector,Matrix
src,out=sys.argv[1:3];clay='clay' in sys.argv[3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
S=bpy.context.scene;ms=[o for o in S.objects if o.type=='MESH' and len(o.data.polygons)]
dg=bpy.context.evaluated_depsgraph_get();pts=[];inf=[]
for o in ms:
    c=[o.matrix_world@Vector(b) for b in o.bound_box];pts+=c
tri=sum(len(p.vertices)-2 for o in ms for p in o.data.polygons)
mn=Vector([min(p[i] for p in pts) for i in range(3)]);mx=Vector([max(p[i] for p in pts) for i in range(3)]);sz=mx-mn
lon=0 if sz.x>sz.y else 1;L=sz[lon];sc=4.7/L;ce=(mn+mx)/2;ce.z=mn.z
M=Matrix.Rotation(math.pi/2 if lon==0 else 0,4,'Z')@Matrix.Scale(sc,4)@Matrix.Translation(-ce)
for o in S.objects:
    if o.parent is None:o.matrix_world=M@o.matrix_world
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;nt=W.node_tree;bg=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');cr=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[2],cr.inputs[0])
e=cr.color_ramp.elements;e[0].position=0;e[0].color=(.12,.12,.11,1);e[1].position=.5;e[1].color=(.35,.7,1.5,1);x=e.new(.02);x.color=(.95,.97,1,1)
nt.links.new(cr.outputs[0],bg.inputs[0])
if not any(n.type=='OUTPUT_WORLD' for n in nt.nodes):
    ow=nt.nodes.new('ShaderNodeOutputWorld');nt.links.new(bg.outputs[0],ow.inputs[0])
bpy.ops.object.light_add(type='SUN',rotation=(.7,.3,.5));bpy.context.object.data.energy=2.5
bpy.ops.mesh.primitive_plane_add(size=60);g=bpy.context.object;m=bpy.data.materials.new('g');m.diffuse_color=(.2,.2,.2,1);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.13,.13,.13,1);g.data.materials.append(m)
if clay:
    cm=bpy.data.materials.new('c');cm.use_nodes=True;b=cm.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.35,.37,.4,1);b.inputs['Roughness'].default_value=.25
    S.view_layers[0].material_override=cm
S.render.engine='CYCLES';S.cycles.samples=20;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.render.threads_mode='FIXED';S.render.threads=2
S.render.resolution_x=640;S.render.resolution_y=380;S.view_settings.view_transform='AgX'
cd=bpy.data.cameras.new('c');cd.lens=50;cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam
H=sz.z*sc
for i,p in enumerate([(5.2,-6.2,1.9),(5.2,6.2,1.9),(9,0,1.1)]):
    cam.location=p;cam.rotation_euler=(Vector((0,0,H*.45))-Vector(p)).to_track_quat('-Z','Y').to_euler()
    S.render.filepath=f'{out}_{i}.png';bpy.ops.render.render(write_still=True)
json.dump(dict(tri=tri,size=[round(v*sc,2) for v in ((sz.y,sz.x,sz.z) if lon==0 else (sz.x,sz.y,sz.z))],raw=[round(v,3) for v in sz],objs=len(ms),mats=len({s.material.name for o in ms for s in o.material_slots if s.material}),matn=sorted({s.material.name for o in ms for s in o.material_slots if s.material})[:60]),open(out+'.json','w'))
