from ed import W
w=W('/home/user/drive-safe/site/js/cabin.js')
a=w.s.index("return sheet(prof.length - 1"); b=w.s.index("; };",a)
old=w.s[a:b]; print(old)
new=old.replace("return sheet(","const g = sheet(",1)+"; const t = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < t.count; i++) t.setXY(i, (p.getX(i) * s - p.getY(i)) * 3, p.getZ(i) * 3); return g"
w.s=w.s[:a]+new+w.s[b:]
w.save()
