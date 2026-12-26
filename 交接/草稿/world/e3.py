from ed import W
w=W('/home/user/drive-safe/site/js/cabin.js')
w.rep("rear = box(0.33, 0.13, 0.004, DX, 0.87, 0.018)","rear = box(0.3, 0.1, 0.004, DX, 0.875, 0.018)")
w.rep("if(p.y>.79&&p.y<.86&&p.z<.06){","if(p.y>.79&&p.y<.86&&p.z<.06&&abs(p.x)<.86){")
w.rep("18, 1).scale(w, 1, d);","18, 1), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * (w + d) * 4.5, t.getY(i) * v.length() * 3); g.scale(w, 1, d);")
w.rep("const k = Math.round(j * (zs.length - 1)); return [s * (0.885 + dx), wy[k] + dy, zs[k]]; }); };","const k = Math.round(j * (zs.length - 1)); return [s * (0.885 + dx), wy[k] + dy, zs[k]]; }), t = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < t.count; i++) t.setXY(i, (p.getX(i) * s - p.getY(i)) * 3, p.getZ(i) * 3); return g; };") if "const k = Math.round(j * (zs.length - 1)); return" in w.s else None
w.save()
