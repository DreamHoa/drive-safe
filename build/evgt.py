# New-energy fastback saloon. Body by gbarzu ("Audi e-Tron GT - made with Blender", CC BY); lamps, nose, interior fittings are ours.
#   evgt.py -- <source.glb> <seats.pkl> <work dir> [look]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *; import pickle, re
src, seats, work, *opt = argv()
ps = load(src); C = []
for p in ps:  # the source stands on a slope with its front wheels turned: put the four tyre centres level
    if p['mat'].startswith('rubber'): L = islands(p); C += [sub(p, L == k)['P'].mean(0) for k in np.unique(L)]
C = np.array(C); C = C[np.argsort(C[:, 2])]; re_, fr = C[:2][np.argsort(C[:2, 0])], C[2:]; f = fr.mean(0) - re_.mean(0); wb = np.linalg.norm(f); f /= wb; r = re_[0] - re_[1]; r -= f * (r @ f); r /= np.linalg.norm(r); B = np.stack([r, np.cross(r, f), -f]); s = 2.90 / wb; M = np.eye(4); M[:3, :3] = B * s; M[:3, 3] = -B @ ((re_.mean(0) + fr.mean(0)) / 2) * s + [0, .3667, 0]; ps = [xform(p, M) for p in ps]
R = .3667; hub = B @ (re_ - (re_.mean(0) + fr.mean(0)) / 2).T * s; tx = float(np.abs(hub[0]).mean()); wheels = [[-tx, R, -1.45], [tx, R, -1.45], [-tx, R, 1.45], [tx, R, 1.45]]
# parts that came from somewhere else, badges and plates are left out
DROP = r'Material2|RLights|others_|Body_plastic|Ground|Cylinder(\.00[1-4])?_(Gray|Interior|Body)|NumberPlate|FrontGril\.00[89]|Cylinder\.005|Cylinder\.006|Cylinder\.008|rubber\.00[12]|silver\.002|Material\.001|BrakeCaliper|Cube(\.00[12])?_(CarB|Gloss|Carbon)|FrontGril\.007'
MAT = [('BodyMainPat', 'paint'), ('Plane.026', 'paint'), ('Plane.073', 'gloss'), ('BodyMain', 'paint'), ('TintedWindows', 'glassd'), ('Windows', 'glass'), ('HeadlightsGlass', 'cover'), ('Binnana|Cube.004', 'gloss'), ('Carbon', 'trim'), ('CarBottom|Plane.074', 'under'), ('ObgonOyna', 'refl'), ('LedLights', 'drl'), ('WhiterMetal|HeadlightMetal|ColorHead', 'refl'), ('GrayMetal', 'silver'), ('InteriorBlack', 'int')]
body, wheel, lamp = [], [], dict(tail=[], brake=[], ind=[], head=[], drl=[])
for p in ps:
    n = p['name'] + '|' + p['mat']
    if re.search(r'Cylinder\.007|rubber\.003|silver\.003', n):
        q = sub(p, cen(p)[:, 0] < 0); q = xform(q, T4(tx, -R, -1.45)); q['mat'] = 'tyre' if 'rubber' in n else 'disc' if 'silver' in n else 'rim' if 'EtalL' in n else 'rimdark'; wheel.append(q); continue
    if re.search(DROP, n): continue
    m = next((v for k, v in MAT if re.search(k, n)), None); assert m, n
    if m == 'drl' and 'Plane' in n: lamp['drl'].append(dict(p, mat='drl')); continue
    if m == 'drl': m = 'refl'
    body.append(dict(p, mat=m))
get = lambda n: [p for p in body if p['name'].startswith(n)]
# tail lamp: smoked cover, one light line across the car, brake blades and indicators in the outer units
cov = get('Plane.043') + get('Plane.046'); cov = [outer(p, (0, .8, 1.5)) for p in cov]; t = bvh(cov); body = [p for p in body if not (p['name'].startswith(('Plane.043', 'Plane.046')))]; body += [inset(join(cov), .016, 'lampin')] + [dict(p, mat='coverr') for p in cov]
xs = np.linspace(-.835, .835, 140); up = lambda x: .826 + .036 * np.clip((abs(x) - .42) / .4, 0, 1) ** 1.3
lamp['tail'].append(ribbon(t, xs, up, .013, .006, 'tail'))
o = np.linspace(.50, .832, 34)
for k, h in ((.030, .009), (.050, .009)): lamp['brake'] += both(ribbon(t, o, lambda x: up(x) - k, h, .006, 'brake'))
lamp['ind'] += both(ribbon(t, np.linspace(.60, .80, 20), lambda x: .748 + .01 * (x - .6), .010, .006, 'ind'))
lamp['brake'].append(xform(box((.30, .012, .012), (0, 0, 0), 'brake', .002), T4(0, 1.232, 1.345)))
nose = [p for p in body if p['mat'] == 'paint']; t = bvh(nose)
body += both(ribbon(bvh(nose + [p for p in body if p['mat'] == 'trim']), np.linspace(.60, .80, 16), .435, .026, -.002, 'redrefl'))
# nose: closed, a thin light line between the lamps
xs = np.linspace(-.60, .60, 80); yy = lambda x: .668 + .010 * (abs(x) / .6) ** 2
body.append(ribbon(t, xs, yy, .030, -.0015, 'gloss', -1)); lamp['drl'].append(ribbon(t, xs, yy, .009, -.004, 'drl', -1))
for x, y, z in ((.665, .668, -2.165), (.765, .688, -2.065)): lamp['head'] += both(ball((x, y, z), (.030, .020, .012), 'head', 14)); body += both(box((.085, .055, .02), (x, y, z + .02), 'refl', .008))
for q in both(ribbon(bvh(get('Plane.075')), np.linspace(.60, .86, 24), lambda x: .628 + .05 * (x - .6), .008, .012, 'ind', -1)): lamp['ind'].append(q)
# inside
S = pickle.load(open(seats, 'rb')); d = (0, -.075, .10); st = [xform(S['seatF'], T4(*d)), xform(S['seatF'], T4(*d) @ S4(-1, 1, 1)), xform(S['seatR'], T4(0, -.15, .02)), xform(S['dash'], T4(0, -.10, .12)), xform(S['wheel'], T4(0, -.09, .12)), xform(S['column'], T4(0, -.09, .12)), xform(S['mirror'], T4(0, -.07, .12))]
body += st + driver(-.40, .40, -.06, .36) + [box((1.5, .02, 2.4), (0, .28, 0), 'int'), box((1.3, .02, .75), (0, .90, 1.62), 'int')]
for x, y, z in wheels: body.append(xform(caliper(), T4(x, y, z) @ S4(1 if x < 0 else -1, 1, 1)))
sheet = body + [xform(q, T4(*w) @ R4(math.pi if w[0] > 0 else 0, 'Y')) for w in wheels for q in wheel] + sum(lamp.values(), [])
if 'look' in opt: look([p for p in sheet], work + '/look_evgt', '1.9,1.4,6.5,70,.1,.72,2|0,1.25,9,85,0,.7,0|-2.6,1.2,-5,55,0,.6,-1.2|-7,1.1,.2,48,0,.65,0', 1000, 600, 16); sys.exit()
bake_ao(sheet); k = len(body)  # wheels are baked in place on the car; keep the rear left one
for q, w in zip(wheel, sheet[k + 2 * len(wheel):k + 3 * len(wheel)]): q['A'] = w['A']
Wd = 1.964; Ln = 4.99; sh = bake_shadow(sheet, Wd, Ln, work + '/evgt_shadow.png')
write(work + '/evgt_raw.glb', dict(body=body, wheel=wheel, **lamp))
json.dump(dict(meta=dict(l=Ln, w=Wd, h=1.38, nev=1, drlTail=1, wheels=[[round(v, 3) for v in w] for w in wheels], plate=[0, .70, 2.45], plateF=[0, .525, -2.45], tail=[.70, .84, 2.25], head=[.70, .675, -2.17]), shadow=sh,
    hi={'paint': 30000, 'glass': 1500, 'glassd': 1500, 'cover': 1200, 'coverr': 2200, 'lampin': 1600, 'trim': 9000, 'gloss': 5000, 'int': 6000, 'seat': 6000, 'w:rimdark': 3400, 'w:rim': 2400, 'w:tyre': 1500, 'w:disc': 500, '*': 1500},
    mid={'paint': 7000, 'glass': 400, 'glassd': 400, 'cover': 200, 'coverr': 500, 'lampin': 400, 'trim': 1800, 'gloss': 900, 'int': 700, 'seat': 700, 'w:rimdark': 350, 'w:rim': 350, 'w:tyre': 260, '*': 250},
    lo={'paint': 1150, 'glass': 100, 'glassd': 100, 'coverr': 80, 'trim': 260, 'gloss': 160, 'under': 80, 'int': 80, 'seat': 60, 'lampin': 60, 'w:rim': 40, 'w:rimdark': 40, 'w:tyre': 60}, lamps=dict(tail=600, brake=900, ind=500, head=600, drl=900)), open(work + '/evgt.json', 'w'))
