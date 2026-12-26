import bpy,sys,numpy as np,bmesh
bpy.ops.wm.open_mainfile(filepath=sys.argv[-1])
o=next(o for o in bpy.data.objects if 'Bumper_Front_Inner' in o.name)
bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();seen=set()
for v in bm.verts:
    if v in seen: continue
    st=[v];g=[]
    while st:
        a=st.pop()
        if a in seen: continue
        seen.add(a);g.append(a.co[:]);st+=[e.other_vert(a) for e in a.link_edges]
    c=np.array(g);print(len(g),c.min(0).round(2),c.max(0).round(2))
