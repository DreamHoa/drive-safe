# Mid-size petrol saloon. Based on "Volvo S90 Recharge (Free)" by lazercar (CC BY); emblems, lettering, camera and most of
# the cabin detail are left out, lamps sorted for the game.   psedan.py -- <source.glb> <seats.pkl> <work dir> [look]
import sys, os, re, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
src, seats, work, *opt = argv(); LEN = 4.96; CAPY = .66
ps = load(src); mn = np.min([bb(p)[0] for p in ps], 0); mx = np.max([bb(p)[1] for p in ps], 0); c = (mn + mx) / 2; c[1] = mn[1]; s = LEN / (mx - mn)[2]; ps = [xform(p, R4(math.pi, 'Y') @ S4(s) @ T4(*-c)) for p in ps]
DROP = r'Emblem|Lettering|Logo|FrontCamera|null|\.001$|CenterConsole|Plane\.0|Shifter|Dashboard|Glovebox|Knobs|Vents|Seat|Speedo|Stalks|Steering|Pedal|Carpet|InfoT|CeilingC|PlasticTrim|Rearview|SunRoofFrame|Taillight glass_Glass_0|MIrror_Glass|MIrror_Plastic|Bumper Front_Plastic|Glass Runninglight_Glass h|Lightbulb|Misc Headlight|Emitters|Wheelhub|Exhaust System_tail|Door Rear_Plastic|Door Front_Plastic|Caliper .._(Plastic|Metal)'
MAT = [('Glass Runninglight', 'DRL'), ('Reflector Highbeam|Reflector Headlight', 'HEAD'), ('MainReflectors|Reflector TrunkTail', 'TAIL'), ('Reflector 2 Taillight|Reflector 3 Tail|Reflector 2 Trunk', 'BRAKE'), ('Turn signal|Side Diffuser|Turnsignal_turnsignal', 'IND'), ('Glass Headlight_Black|Emblem', 'gloss'), ('Taillight glass', 'coverl'), ('Glass headl|Glass_headl|heaxagon', 'cover'), ('Diffuser|Translucent|ReverseLight', 'refl'), ('Headlight|Runninglight|Reflector', 'lampin'), ('Taillight|Trunktail|TrunkTail', 'lampin'),
       ('Car Paint|Car_Paint', 'paint'), ('Windsheild Rear _Glass|RearDoorGlass|QuarterpanelGlass|SunRoof_', 'glassd'), ('Windsheild _Glass|FrontDoorGlass', 'glass'), ('MIrrorTurn|MirrorTurn', 'gloss'), ('Grille_Black Glossy', 'trim'), ('Black Glossy|Black_Glossy', 'gloss'), ('Tire', 'tyre'), ('Rim', 'rim'), ('Brake Disc', 'disc'), ('caliper|Caliper', 'caliper'), ('Foglight Reflector', 'redrefl'), ('Chrome', 'chrome'), ('Shell_Shell|Floor|RearShelf', 'int'), ('Underbody', 'under'), ('rubber|Plastic|Wiper|Leaf|Metal|Exhaust', 'trim'), ('Foglight', 'cover')]
body, wheel, lamp, ax = [], [], dict(tail=[], brake=[], ind=[], head=[], drl=[]), {}
for p in ps:
    m = re.match(r'Tire (..)_', p['name'])
    if m: a, b = bb(p); ax[m[1]] = [float((a[i] + b[i]) / 2) for i in range(3)]
wheels = [ax[k] for k in ('FL', 'FR', 'RL', 'RR')]; assert wheels[0][0] < 0 and wheels[0][2] < 0, wheels
for p in ps:
    n = p['name']
    if re.search(DROP, n): continue
    t = next((v for k, v in MAT if re.search(k, n)), None)
    if t is None: print('left out', n, p['mat']); continue
    if re.search(r'(Tire|Rim|Rim Bolts?|Brake Disc) (FL|FR|RL|RR)', n):
        if ' FL_' in n and t != 'tyre': wheel.append(dict(xform(p, T4(*[-v for v in wheels[0]])), mat=t))
        continue
    if t == 'redrefl': a = bb(p); t = 'refl' if a[1][2] < 0 else t
    if t.isupper(): lamp[t.lower()].append(dict(p, mat=t.lower())); continue
    body.append(dict(p, mat=t))
# the source tyre has loose tread blocks that do not survive thinning: a smooth one with three grooves, already as light as it has to be instead
R, h = wheels[0][1], .112; pr = [(-h + .012, .272), (-h - .004, .300), (-h + .002, .330), (-h + .014, R - .008), (-h + .030, R)]
for g in (-.045, 0, .045): pr += [(g - .005, R), (g - .004, R - .007), (g + .004, R - .007), (g + .005, R)]
pr += [(-x, r) for x, r in pr[4::-1]]; wheel.append(orient(lathe(pr, 48, 'tyre', 40), (0, 0, 0)))
rear = bvh([p for p in body if p['mat'] == 'paint' and bb(p)[1][2] > 2]); body += both(ribbon(rear, np.linspace(.60, .80, 16), .36, .028, -.002, 'redrefl'))
lamp['brake'].append(xform(box((.34, .012, .014), (0, 0, 0), 'brake', .002), T4(0, 1.315, 1.24)))
# rear end. The hollow for the plate in the bumper gets a black insert, the plate moves up to the boot lid (in the bumper our own bonnet hides it at 5 m), wider shut line, black surround, bright strip, parking sensors
lid = next(p for p in body if 'Trunk_Car' in p['name']); back = dict(lid, mat='under', P=lid['P'].copy(), name='gap'); back['P'] = back['P'] * (1.004, 1, 1) - np.array((0, .002, .014), np.float32); back['P'][:, 1] -= np.clip((back['P'][:, 1] - .90) / .04, 0, 1) * .016; body.append(back)
P = lid['P'] = lid['P'].copy(); low = P[:, 2] > 2.15; P[:, 0] *= .9945; P[low, 1] = .80 + (P[low, 1] - .80) * .985
lb = bvh([lid]); bar = np.linspace(-.455, .455, 40); body += [ribbon(lb, bar, .842, .013, -.007, 'chrome'), ribbon(lb, bar, .834, .005, -.004, 'gap' if 0 else 'under'), ribbon(lb, np.linspace(-.236, .236, 24), .752, .160, -.009, 'trim', rows=2)]
bb2 = bvh([p for p in body if 'Bumper Rear' in p['name'] and p['mat'] == 'paint'])
top = lambda x: .535 - max(0, abs(x) - .285) * 1.9; low = lambda x: .385
body.append(ribbon(bb2, np.linspace(-.345, .345, 70), lambda x: (top(x) + low(x)) / 2, lambda x: top(x) - low(x), -.003, 'trim', rows=6))
for x in (-.62, -.44, .44, .62):
    h = bb2.ray_cast(Vector((x, .545, 4)), Vector((0, 0, -1)))
    if h[0]: body.append(ribbon(bb2, np.linspace(x - .011, x + .011, 9), .545, lambda v, x=x: 2 * math.sqrt(max(.011 ** 2 - (v - x) ** 2, 1e-7)), -.0015, 'under'))
# lamps: a light guide round each lens and a broad brake field behind it
ln = bvh([p for p in body if p['mat'] == 'coverl'])
def add(k, xs, y, h, off=.006):
    n = sum(ln.ray_cast(Vector((x, y, 4)), Vector((0, 0, -1)))[0] is not None for x in np.linspace(*xs, 24)); print('lamp', k, y, n)
    try: lamp[k].extend(both(ribbon(ln, np.linspace(*xs, 24), y, h, off, k)))
    except ValueError: print('no lens there')
add('tail', (.40, .84), .893, .008); add('tail', (.50, .82), .700, .008); add('brake', (.655, .80), .846, .022); add('brake', (.655, .80), .822, .010); add('brake', (.655, .80), .745, .012); add('brake', (.655, .80), .727, .012); add('brake', (.42, .60), .872, .014)
# plain round cap over the hole the emblem left in the grille
gr = bvh([p for p in body if bb(p)[0][2] < -2.2 and p['mat'] in ('trim', 'gloss')]); hz = [h.z for h in (gr.ray_cast(Vector((x, y, -4)), Vector((0, 0, 1)))[0] for x in np.linspace(.09, .16, 15) for y in (.60, .64, .68)) if h]; z0 = min(hz); print('grille front', z0)
cap = lathe([(-.02, .062), (.004, .062), (.008, .056), (.006, .050), (.010, .001)], 40, 'gloss', 30); body.append(orient(xform(cap, T4(0, CAPY, z0) @ R4(math.pi / 2, 'Y')), (0, CAPY, z0 + .1)))
S = pickle.load(open(seats, 'rb')); body += [S['seatF'], xform(S['seatF'], S4(-1, 1, 1)), S['seatR'], S['dash'], S['wheel'], S['column'], S['mirror']] + driver(-.40, .50, -.12, .30)
sheet = body + [xform(q, T4(*w) @ R4(math.pi if w[0] > 0 else 0, 'Y')) for w in wheels for q in wheel] + sum(lamp.values(), [])
if 'look' in opt: look(sheet, f'{work}/look_psedan', '1.9,1.4,6.6,70,.1,.72,2|0,1.25,9,85,0,.7,0|-2.6,1.2,-5.2,55,0,.6,-1.2|-7.2,1.1,.2,48,0,.65,0', 1000, 600, 10); sys.exit()
bake_ao(sheet); k = len(body)
for q, w in zip(wheel, sheet[k + 2 * len(wheel):k + 3 * len(wheel)]): q['A'] = w['A']
W, H = 1.88, 1.42; sh = bake_shadow(sheet, W, LEN, f'{work}/psedan_shadow.png'); write(f'{work}/psedan_raw.glb', dict(body=body, wheel=wheel, **lamp))
json.dump(dict(meta=dict(l=LEN, w=W, h=H, wheels=[[round(v, 3) for v in w] for w in wheels], glow=1, plate=[0, .752, 2.38], plateF=[0, .40, -2.45], tail=[.68, .84, 2.2], head=[.72, .72, -2.15]), shadow=sh,
    hi={'paint': 27000, 'glass': 1200, 'glassd': 1800, 'cover': 1600, 'coverl': 2400, 'lampin': 5000, 'refl': 1500, 'trim': 9000, 'gloss': 4000, 'chrome': 4500, 'int': 4000, 'seat': 5000, 'under': 700, 'w:rim': 4200, 'w:tyre': 2400, 'w:disc': 700, '*': 1200},
    mid={'paint': 7000, 'glass': 400, 'glassd': 400, 'cover': 200, 'coverl': 500, 'lampin': 500, 'trim': 1700, 'gloss': 500, 'chrome': 900, 'int': 500, 'seat': 600, 'under': 150, 'w:rim': 600, 'w:tyre': 260, '*': 200},
    lo={'paint': 2800, 'glass': 200, 'glassd': 260, 'coverl': 160, 'trim': 900, 'gloss': 200, 'chrome': 150, 'under': 60, 'int': 60, 'seat': 60, 'lampin': 80}, lamps=dict(tail=1500, brake=1500, ind=400, head=700, drl=500)), open(f'{work}/psedan.json', 'w'))
