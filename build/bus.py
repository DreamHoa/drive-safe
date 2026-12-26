import bpy,math
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,r=.4,m=0,e=0):
    k=bpy.data.materials.new(n); k.use_nodes=True; b=k.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m; return k
P=mat('paint',(.86,.88,.87),.3); G=mat('stripe',(.02,.27,.15),.3); GL=mat('glassd',(.012,.016,.02),.06); T=mat('trim',(.03,.03,.033),.7); TY=mat('tyre',(.025,.025,.025),.9); RM=mat('rim',(.55,.56,.57),.35,.7); LED=mat('led',(.03,.02,.01),.5); L=11.5
def box(m,w,d,h,x,y,z,bv=0,seg=3,rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(rx,0,0)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if bv: q=o.modifiers.new('b','BEVEL'); q.width=bv; q.segments=seg; bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth_by_angle(angle=.6); return o
# y+ = front
box(P,2.5,L,2.62,0,0,1.72,.16,4); box(G,2.52,L-.5,.62,0,0,.78,.05); box(G,2.515,L-.9,.1,0,0,1.32); box(T,2.4,L-.3,.3,0,0,.38,.04); box(P,1.9,2.6,.26,0,1.5,3.12,.08); box(P,1.9,2.2,.22,0,-2.8,3.1,.08)
for s in (-1,1):
    n=6
    for i in range(n):
        y=-L/2+.75+i*1.72; 
        if s==1 and i in(2,5): continue
        box(GL,.03,1.62,1.12,s*1.245,y+.81,2.12,.012,2)
    if s==1:
        for y in (.0+-.95,4.55):
            box(T,.03,1.32,2.2,1.246,y,1.58,.01)
            for q in(-1,1): box(GL,.035,.58,1.95,1.25,y+q*.32,1.62,.02,2)
    for y in(L/2-2.6,-L/2+3.1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.61,depth=.34,location=(s*1.1,y,.52),rotation=(0,math.pi/2,0)); bpy.context.object.data.materials.append(T)
        bpy.ops.mesh.primitive_torus_add(major_radius=.37,minor_radius=.135,major_segments=40,minor_segments=12,location=(s*1.13,y,.5),rotation=(0,math.pi/2,0)); o=bpy.context.object; o.data.materials.append(TY); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.3,depth=.2,location=(s*1.13,y,.5),rotation=(0,math.pi/2,0)); bpy.context.object.data.materials.append(RM); bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.1,depth=.28,location=(s*1.13,y,.5),rotation=(0,math.pi/2,0)); bpy.context.object.data.materials.append(RM)
    box(T,.12,.2,.5,s*1.42,L/2+.12,2.35,.03); box(T,.25,.05,.05,s*1.3,L/2+.05,2.68)
box(GL,2.3,.05,1.5,0,L/2-.0,2.02,.02,2); box(LED,1.9,.06,.26,0,L/2+.005,2.86); box(T,2.2,.08,.34,0,L/2+.0,.5,.03); box(GL,2.0,.05,.95,0,-L/2+.0,2.2,.02,2); box(LED,1.3,.06,.24,0,-L/2-.012,2.55); box(T,1.7,.05,.55,0,-L/2-.005,1.05,.02)
for i in range(9): box(T,1.6,.03,.02,0,-L/2-.03,.84+i*.05)
box(T,2.3,.1,.26,0,-L/2-.01,.5,.03)
for m in ('paint','stripe','glassd','trim','tyre','rim','led'):
    os=[o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name==m]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os]; bpy.context.view_layer.objects.active=os[0]
    if len(os)>1: bpy.ops.object.join()
    bpy.context.object.name=m
def lamp(n,xyz,sz):
    os=[]
    for s in(-1,1):
        o=box(mat(n,(.5,.02,.02) if n=='tail' else (.8,.85,.9),.2),*sz,s*xyz[0],xyz[1],xyz[2],.02,2); os.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os]; bpy.context.view_layer.objects.active=os[0]; bpy.ops.object.join(); bpy.context.object.name=n
lamp('tail',(1.05,-L/2-.01,1.05),(.2,.06,.5)); lamp('head',(.93,L/2+.0,.88),(.42,.07,.22))
bpy.ops.export_scene.gltf(filepath=__import__('os').path.abspath('raw/bus.glb'),export_yup=True)
print('tris',sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
