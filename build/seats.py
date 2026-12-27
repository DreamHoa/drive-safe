# Seats, dashboard and steering wheel of the saloon by lazercar (CC BY), thinned out; every car borrows them.  seats.py -- <s90.glb> <out.pkl>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *; import pickle
src, out = argv(); ps = [xform(p, T4(0, -.02, 0) @ R4(math.pi, 'Y')) for p in load(src)]; W = dict(seatF=('Driver Seat', 2600), seatR=('Rear Seats', 3400), dash=('Dashboard_', 2200), wheel=('SteeringWheel_', 900), column=('SteeringColumn', 200), mirror=('RearviewMirror_', 160)); R = {}
for k, (n, t) in W.items():
    q = join([p for p in ps if p['name'].startswith(n)]); me = tobm(q); o = D.objects.new('d', me); bpy.context.scene.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = t / len(me.polygons); bpy.ops.object.modifier_apply(modifier='d'); d = o.data.copy(); D.objects.remove(o); R[k] = frommesh(d, dict(seatF='seat', seatR='seat').get(k, 'int'), k, 45); print(k, tri(R[k]), *[v.round(2) for v in bb(R[k])])
pickle.dump(R, open(out, 'wb'))
