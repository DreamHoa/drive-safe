import bpy,sys,bmesh,numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
for name in sys.argv[-1].split(','):
    o=[o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name==name][0]
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); seen=set()
    print(o.name,name,len(bm.verts))
    for v in bm.verts:
        if v.index in seen: continue
        st=[v];seen.add(v.index);c=[]
        while st:
            a=st.pop();c.append(a.co[:])
            for e in a.link_edges:
                b=e.other_vert(a)
                if b.index not in seen: seen.add(b.index);st.append(b)
        c=np.array(c); print('  ',len(c),c.min(0).round(3),c.max(0).round(3))
