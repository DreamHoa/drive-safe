import bpy,os,glob,sys
R=os.path.abspath('../vendor/rocketbox/Assets')+'/'; O='raw/'; os.makedirs(O,exist_ok=True)
def reset(f): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f)
def tidy():
    for o in list(bpy.data.objects):
        if o.type=='EMPTY': bpy.data.objects.remove(o)
def model(name,d,ratio):
    f=[x for x in glob.glob(R+d+'/Export/*.fbx') if 'facial' not in x][0]; reset(f); tidy(); tex=glob.glob(R+d+'/Textures/*_color.tga')
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    for m in bpy.data.materials:
        t=[x for x in tex if m.name.split('.')[0].lower() in os.path.basename(x).lower()] or [tex[0]]
        m.use_nodes=True; n=m.node_tree.nodes; n.clear(); b=n.new('ShaderNodeBsdfPrincipled'); o=n.new('ShaderNodeOutputMaterial'); i=n.new('ShaderNodeTexImage'); im=bpy.data.images.load(t[0]); s=512 if 'head' in t[0] or 'opac' in t[0] else 1024
        if im.size[0]>s: im.scale(s,s)
        i.image=im; m.node_tree.links.new(i.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85; m.node_tree.links.new(b.outputs[0],o.inputs[0])
        if 'opac' in t[0]: m.node_tree.links.new(i.outputs['Alpha'],b.inputs['Alpha']); m.blend_method='CLIP'
    for o in bpy.data.objects:
        if o.type=='MESH' and ratio<1:
            md=o.modifiers.new('d','DECIMATE'); md.ratio=ratio; bpy.context.view_layer.objects.active=o
            while o.modifiers[0]!=md: bpy.ops.object.modifier_move_up(modifier='d')
            bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(O+name+'.glb'),export_animations=False,export_yup=True,export_image_format='WEBP',export_image_quality=82)
A='Avatars/'
for n,d,r in [('m1',A+'Adults/Male_Adult_08',.5),('m2',A+'Adults/Male_Adult_03',.5),('m3',A+'Professions/Business_Male_01',.5),('m4',A+'Professions/Construction_Male_01',.45),('f1',A+'Adults/Female_Adult_05',.45),('f2',A+'Adults/Female_Adult_09',.45),('k1',A+'Children/Male_Child_01',.5),('k2',A+'Children/Female_Child_01',.5),('cow',"Animals/Cow_Brown_01",1),('cow2',"Animals/Cow_Black_01",1),('dog',"Animals/Dog_GermanShepard_01",1)]: model(n,d,r)
X='Animations/all_animations_max_motextr_'
for n,f in [('walk',X+'xy/m_walk_neutral_01.max.fbx'),('fwalk',X+'xy/f_walk_neutral_01.max.fbx'),('run',X+'xy/m_run_fast_01.max.fbx'),('frun',X+'xy/f_run_neutral_01.max.fbx'),('idle',X+'static/m_idle_neutral_01.max.fbx'),('sit',X+'static/m_sit_chair_idle_neutral_01.max.fbx')]:
    reset(R+f); tidy()
    for a in list(bpy.data.actions):
        if not a.name.startswith('Bip01|'): bpy.data.actions.remove(a)
        else: a.name=n
    if n in('idle','sit'): bpy.context.scene.frame_end=min(40,bpy.context.scene.frame_end)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(O+'a_'+n+'.glb'),export_animations=True,export_yup=True,export_animation_mode='ACTIONS',export_frame_range=(n in('idle','sit')))
