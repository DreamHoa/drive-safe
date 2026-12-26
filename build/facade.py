import bpy,math,random,sys,os
TEX=os.path.abspath('../vendor/crumple-zone/assets/tex')+'/'; OUT=os.path.abspath('raw/f')+'/'; os.makedirs(OUT,exist_ok=True); FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def start(seed):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(seed); global S,COL; S=bpy.context.scene; COL=S.collection
    S.render.engine='CYCLES'; S.cycles.samples=40; S.cycles.use_denoising=False; S.cycles.max_bounces=4; S.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; n=w.node_tree.nodes; bg=n.get('Background') or n.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.86,.93,1,1); bg.inputs[1].default_value=.95
    if not bg.outputs[0].links: 
        o=n.get('World Output') or n.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0],o.inputs[0])
M={}
def mat(name,c,r=.8,img=None,scale=3,emit=0,metal=0,bump=.25):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes.get('Principled BSDF') or t.nodes.new('ShaderNodeBsdfPrincipled'); o=t.nodes.get('Material Output') or t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(b.outputs[0],o.inputs[0])
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    if img:
        tc=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/scale,)*3; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(TEX+img,check_existing=True); i.projection='BOX'; i.projection_blend=.2
        mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs['Factor'].default_value=1; mx.inputs[7].default_value=(*c,1)
        t.links.new(tc.outputs['Object'],mp.inputs[0]); t.links.new(mp.outputs[0],i.inputs[0]); t.links.new(i.outputs[0],mx.inputs[6]); t.links.new(mx.outputs[2],b.inputs['Base Color'])
        bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; t.links.new(i.outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def box(x,y,z,w,d,h,m,bev=0): # x across, y toward viewer (-y), z up; centre based
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if bev: q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=2
    return o
def cam(W,H,px):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(W,H); o=bpy.data.objects.new('c',c); COL.objects.link(o); o.location=(W/2,-40,H/2); o.rotation_euler=(math.pi/2,0,0); S.camera=o; S.render.resolution_x=px; S.render.resolution_y=round(px*H/W); S.render.resolution_percentage=100
def sun(e=1.6):
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.angle=.3; o=bpy.data.objects.new('s',l); COL.objects.link(o); o.rotation_euler=(math.radians(48),0,math.radians(-28))
def render(name): S.render.image_settings.file_format='PNG'; S.render.filepath=OUT+name+'.png'; bpy.ops.render.render(write_still=True)
def lit(panes): # night pass: only the lit windows glow
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    n=S.world.node_tree.nodes['Background']; n.inputs[1].default_value=0; S.cycles.samples=24
    for i,(m,on) in enumerate(panes): b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value=on
def glassmat(i):
    k=random.uniform(.6,1.25); return mat('g%d'%i,(.05*k,.075*k,.09*k),.08)
def building(name,style):
    start({'tower':3,'brick':5,'old':8,'office':11}[style]); bays,fl=4,4; bw,fh=3.6,3.0; W,H=bays*bw,fl*fh; panes=[]
    wall={'tower':mat('w',(.86,.80,.70),.85,'concrete_wall_008.webp',4),'brick':mat('w',(.95,.86,.8),.9,'brick_wall_02.webp',2.4,bump=.5),'old':mat('w',(.72,.73,.70),.9,'concrete_wall_008.webp',5),'office':mat('w',(.55,.58,.6),.5,'concrete_wall_008.webp',6)}[style]
    trim=mat('t',(.82,.82,.80),.6); frame=mat('fr',(.75,.77,.78) if style!='office' else (.12,.13,.14),.4,metal=.4); dark=mat('d',(.05,.05,.055),.9); ac=mat('ac',(.80,.80,.77),.55); steel=mat('st',(.42,.44,.45),.4,metal=.7); slab=mat('sl',(.74,.72,.67),.85,'concrete_floor_02.webp',3)
    cur=[mat('c%d'%i,c,.95) for i,c in enumerate([(.62,.58,.5),(.45,.5,.55),(.7,.66,.6),(.5,.36,.3)])]
    if style=='office':
        for f in range(fl+1): box(W/2,.0,f*fh,W,.16,.55,mat('sp%d'%f,(.16,.2,.23),.25))
        for b in range(bays*3):
            for f in range(fl):
                g=glassmat(b*10+f); panes.append((g,random.choice([0,0,.9,1.2]))); box((b+.5)*bw/3,.12,(f+.5)*fh,bw/3,.02,fh,g)
                if random.random()>.7: box((b+.5)*bw/3,.2,(f+.86)*fh-random.uniform(0,.6),bw/3-.05,.01,random.uniform(.5,1.4),cur[2])
        for b in range(bays*3+1): box(b*bw/3,-.02,H/2,.06,.18,H,frame)
    else:
        depth=.24
        for b in range(bays):
            for f in range(fl):
                x0,z0=b*bw,f*fh; balc=style!='brick' and b%2==0; ww=2.5 if balc else 1.7; wh=2.1 if balc else 1.55; sill=.12 if balc else .92; cx=x0+bw/2
                box(x0+(bw-ww)/4,0,z0+fh/2,(bw-ww)/2,depth*2,fh,wall); box(x0+bw-(bw-ww)/4,0,z0+fh/2,(bw-ww)/2,depth*2,fh,wall); box(cx,0,z0+sill/2,ww,depth*2,sill,wall); top=fh-sill-wh; box(cx,0,z0+fh-top/2,ww,depth*2,top,wall)
                g=glassmat(b*10+f); on=random.choice([0,0,0,1.0,1.3,.7]); panes.append((g,on)); box(cx,.16,z0+sill+wh/2,ww,.02,wh,g); box(cx,1.2,z0+fh/2,bw,.05,fh,dark)
                if random.random()>.35: s=random.choice([-1,1]); cw=ww*random.uniform(.18,.42); box(cx+s*(ww-cw)/2,.14,z0+sill+wh/2,cw,.01,wh,random.choice(cur))
                n=4 if balc else 2
                for i in range(n+1): box(cx-ww/2+ww*i/n,.1,z0+sill+wh/2,.055,.07,wh,frame)
                for zz in (sill+.03,sill+wh-.03,sill+wh*.72): box(cx,.1,z0+zz,ww,.07,.055,frame)
                if balc:
                    box(cx,-.75,z0+.06,ww+.5,1.1,.14,slab,.02)
                    if style=='tower':
                        gg=mat('bg%d%d'%(b,f),(.35,.45,.48),.1); box(cx,-1.25,z0+.62,ww+.45,.02,.9,gg); box(cx,-1.27,z0+1.1,ww+.5,.06,.05,steel)
                        for i in range(5): box(cx-(ww+.45)/2+(ww+.45)*i/4,-1.27,z0+.6,.04,.05,1,steel)
                    else:
                        box(cx,-1.22,z0+.55,ww+.5,.1,.9,slab,.02)
                        for i in range(13): box(cx-(ww+.4)/2+(ww+.4)*i/12,-1.2,z0+1.85,.025,.025,1.7,steel)
                        for zz in (1.2,1.9,2.65): box(cx,-1.2,z0+zz,ww+.4,.025,.025,steel)
                    for i in range(random.randint(0,4)): box(cx-1+i*.5+random.uniform(-.1,.1),-.9,z0+1.75,.38,.05,random.uniform(.5,.9),random.choice(cur))
                else:
                    box(cx,-.27,z0+sill-.03,ww+.2,.16,.07,trim,.01)
                    if random.random()>.25:
                        ax=cx+random.choice([-.35,.3]); box(ax,-.5,z0+.42,.82,.3,.56,ac,.03); bpy.ops.mesh.primitive_cylinder_add(radius=.2,depth=.02,location=(ax-.14,-.66,z0+.42),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(dark); box(ax,-.5,z0+.12,.9,.36,.04,steel)
        for f in range(fl): box(W/2,-.27,f*fh,W,.08,.12,trim)
        for x in (.12,W-.25): bpy.ops.mesh.primitive_cylinder_add(radius=.055,depth=H,location=(x,-.32,H/2)); bpy.context.object.data.materials.append(trim)
    cam(W,H,1024); sun(1.5 if style!='office' else .8); render(name); lit(panes)
    for m,on in panes: b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(*random.choice([(1,.72,.38),(1,.84,.6),(.8,.9,1)]),1)
    render(name+'_n')
SH=[[('便民超市',(.62,.05,.04)),('兰州牛肉面',(.05,.3,.17)),('水果生鲜',(.07,.35,.1)),('大众药房',(.03,.32,.3))],[('五金建材',(.05,.16,.42)),('重庆火锅',(.55,.04,.04)),('房产中介',(.06,.3,.18)),('早餐包子',(.65,.22,.03))]]
def shops(k):
    start(20+k); W,H=20.0,4.0; pane=mat('p',(.03,.04,.045),.06); wall=mat('w',(.5,.48,.45),.85,'concrete_wall_008.webp',3); fr=mat('f',(.6,.62,.63),.35,metal=.7); dark=mat('d',(.09,.085,.08),.9); warm=mat('lw',(1,.82,.6),.5,emit=2.2); white=mat('wh',(.95,.95,.93),.5,emit=.35); signs=[]
    font=bpy.data.fonts.load(FONT)
    for i,(t,c) in enumerate(SH[k]):
        x=i*5; box(x+.12,0,H/2,.24,.5,H,wall); box(x+4.88,0,H/2,.24,.5,H,wall); s=mat('s%d'%i,c,.45,emit=.25); signs.append(s); box(x+2.5,-.28,3.35,4.7,.22,.95,s,.02); box(x+2.5,-.1,2.8,4.76,.3,.16,wall)
        cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.font=font; cu.size=.72; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.03; o=bpy.data.objects.new('t',cu); COL.objects.link(o); o.location=(x+2.5,-.42,3.35); o.rotation_euler=(math.pi/2,0,0); cu.materials.append(white)
        box(x+2.5,3,1.4,4.6,.1,2.8,mat('bk%d'%i,[(.5,.42,.33),(.42,.45,.45),(.55,.5,.42),(.6,.6,.58)][i],.9)); box(x+2.5,1.6,.02,4.6,3,.04,dark); box(x+2.5,1.6,2.76,4.6,3,.05,white)
        for q in range(3): box(x+.9+q*1.6,1.4,2.7,1.0,.2,.05,warm)
        for q in range(4):
            sx=x+.7+q*1.2; box(sx,2.4,.9,.95,.5,1.7,dark)
            for zz in range(4):
                for u in range(5): box(sx-.36+u*.18,2.1,.35+zz*.42,.13,.1,random.uniform(.16,.3),mat('x%d%d%d%d'%(i,q,zz,u),[random.uniform(.1,.8) for _ in range(3)],.6))
        for q in range(5): box(x+.24+q*1.13,-.02,1.37,.06,.08,2.74,fr)
        for zz in (.08,2.2,2.72): box(x+2.5,-.02,zz,4.52,.08,.07,fr)
        g=box(x+2.5,.02,1.4,4.5,.01,2.7,mat('gl%d'%i,(1,1,1),.02)); n=g.data.materials[0].node_tree; tr=n.nodes.new('ShaderNodeBsdfTransparent'); gl=n.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.03; mx=n.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.13; n.links.new(tr.outputs[0],mx.inputs[1]); n.links.new(gl.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],n.nodes['Material Output'].inputs[0])
        for q in range(2): box(x+1.7+q*.35,-.35,.0,.02,.02,.02,fr)
    S.cycles.samples=22; S.cycles.transparent_max_bounces=3; S.cycles.max_bounces=3; cam(W,H,2048); sun(1.4); render('shop%d'%k)
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    S.world.node_tree.nodes['Background'].inputs[1].default_value=0
    for s in signs: s.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1.2
    white.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1.4; warm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=5; render('shop%d_n'%k)
w=sys.argv[-1]
if w=='shops': shops(0); shops(1)
else: building(w,w)
