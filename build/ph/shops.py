# What one sees inside the open shops of the street houses: shelves, an eatery, a workshop, freezers, crates, rice sacks.
# Painted straight into the empty corners of city.webp; refit.js puts them behind the shop openings and onto boxes that stand there.
#   python shops.py <city.webp from atlas.py> <where to save it>        and the same with rural.webp, for the sari-sari window
# Alpha 20 marks "inside a shop": at night the lamps in there light it (surfaces.js).
import sys, random, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
K = 3 # drawn this much larger, then reduced
R = random.Random(11)
class Pic: # metres: x to the right, y up
    def __init__(s, w, h, W, H, back): s.w, s.h = w, h; s.im = Image.new('RGB', (W * K, H * K), back); s.d = ImageDraw.Draw(s.im); s.W, s.H = W, H
    def p(s, x, y): return x / s.w * s.W * K, (1 - y / s.h) * s.H * K
    def box(s, x0, y0, x1, y1, c, line=None):
        a, b = s.p(x0, y1), s.p(x1, y0); s.d.rectangle([a[0], a[1], max(a[0], b[0] - 1), max(a[1], b[1] - 1)], fill=c, outline=line)
    def oval(s, x0, y0, x1, y1, c, line=None, wd=0): a, b = s.p(x0, y1), s.p(x1, y0); s.d.ellipse([*a, *b], fill=c, outline=line, width=int(wd * s.W * K / s.w) if wd else 1)
    def line(s, pts, c, wd): s.d.line([s.p(*q) for q in pts], fill=c, width=max(1, int(wd * s.W * K / s.w)), joint='curve')
    def shade(s, x0, y0, x1, y1, f0, f1, side=0): # multiply, from f0 (bottom or left) to f1
        a, b = s.p(x0, y1), s.p(x1, y0); r = [int(max(0, a[0])), int(max(0, a[1])), int(min(s.im.width, b[0])), int(min(s.im.height, b[1]))]
        if r[2] <= r[0] or r[3] <= r[1]: return
        q = np.asarray(s.im.crop(r)).astype(np.float32); n = q.shape[1 if side else 0]; g = np.linspace(f0, f1, n) if side else np.linspace(f1, f0, n); q *= g[None, :, None] if side else g[:, None, None]; s.im.paste(Image.fromarray(q.clip(0, 255).astype(np.uint8)), (r[0], r[1])); s.d = ImageDraw.Draw(s.im)
    def done(s, gain=1, dirt=.05):
        q = np.asarray(s.im.resize((s.W, s.H), Image.LANCZOS)).astype(np.float32); n = np.asarray(Image.effect_noise((s.W // 6 + 2, s.H // 6 + 2), 60).resize((s.W, s.H), Image.BICUBIC)).astype(np.float32) / 128 - 1; return Image.fromarray((q * gain * (1 + n[..., None] * dirt)).clip(0, 255).astype(np.uint8))
def mul(c, f): return tuple(int(max(0, min(255, v * f))) for v in c)
def mix(a, b, t): return tuple(int(p + (q - p) * t) for p, q in zip(a, b))
# packets: ground colour, label colour. Shops here are full of white, red and yellow; violet and pure blue are rare
PACK = [((222, 218, 206), (170, 40, 36)), ((178, 38, 34), (232, 222, 200)), ((214, 170, 62), (150, 40, 30)), ((226, 222, 212), (40, 84, 140)), ((44, 104, 62), (226, 216, 170)), ((196, 96, 40), (240, 228, 200)), ((230, 226, 216), (60, 120, 70)), ((120, 76, 48), (226, 200, 140)), ((38, 72, 126), (226, 224, 216)), ((236, 230, 214), (214, 160, 50)), ((198, 60, 80), (240, 226, 220)), ((96, 60, 40), (214, 60, 40))]
def label(P, x0, y0, x1, y1, c, l):
    w, h = x1 - x0, y1 - y0; P.box(x0 + w * .08, y0 + h * .32, x1 - w * .08, y0 + h * .72, l)
    for i in range(2): P.box(x0 + w * .2, y0 + h * (.40 + i * .14), x1 - w * R.uniform(.2, .4), y0 + h * (.46 + i * .14), mix(c, l, .25))
def goods(P, x0, x1, y, hmax, kinds='bcpt'): # one row standing on a shelf at height y
    x = x0 + .01
    while x < x1 - .05:
        k = R.choice(kinds); c, l = R.choice(PACK); f = R.uniform(.82, 1.05); c, l = mul(c, f), mul(l, f); n = R.randint(2, 6)
        if k == 'b': w, h = R.uniform(.07, .15), hmax * R.uniform(.62, .98)
        elif k == 'c': w, h = R.uniform(.065, .08), R.uniform(.09, .12)
        elif k == 'p': w, h = R.uniform(.09, .14), hmax * R.uniform(.55, .85)
        else: w, h = R.uniform(.055, .075), hmax * R.uniform(.75, 1)
        for i in range(n):
            a, b = x, x + w
            if b > x1: break
            if k == 'c':
                for j in range(int(hmax / h)):
                    q = y + j * h
                    if j and R.random() < .25: break
                    P.box(a, q, b, q + h * .97, (150, 150, 148)); P.box(a, q + h * .08, b, q + h * .88, c); P.box(a, q + h * .3, b, q + h * .62, l); P.shade(a, q, a + w * .35, q + h, .62, 1.05, 1); P.shade(b - w * .35, q, b, q + h, 1.0, .6, 1)
            elif k == 't': # bottle
                g = R.choice([(92, 52, 24), (60, 78, 40), c, (176, 150, 90)]) if i == 0 else g; P.box(a + w * .06, y, b - w * .06, y + h * .68, g); P.d.polygon([P.p(a + w * .06, y + h * .68), P.p(b - w * .06, y + h * .68), P.p(a + w * .66, y + h * .85), P.p(a + w * .34, y + h * .85)], fill=g); P.box(a + w * .36, y + h * .84, a + w * .64, y + h * .95, g); P.box(a + w * .32, y + h * .93, a + w * .68, y + h, l); P.box(a + w * .06, y + h * .2, b - w * .06, y + h * .52, l if l != g else (230, 226, 214)); P.shade(a, y, a + w * .3, y + h * .68, .6, 1.1, 1); P.shade(b - w * .3, y, b, y + h * .68, 1, .6, 1)
            else: P.box(a, y, b - .004, y + h, c); label(P, a, y, b, y + h, c, l); P.shade(a, y, b, y + h, .8, 1.06); P.box(b - .008, y, b, y + h, mul(c, .45))
            x += w
        x += R.uniform(0, .03)
def strips(P, x0, x1, y1, lo, hi, p=.8): # sachets in long perforated strips, the sign of every sari-sari store
    x = x0
    while x < x1 - .06:
        w = R.uniform(.055, .08); c, l = R.choice(PACK); f = R.uniform(.9, 1.1)
        if R.random() < p:
            for q in range(R.randint(1, 3)):
                if x + w > x1: break
                n = R.randint(lo, hi); h = R.uniform(.07, .09)
                for j in range(n): y = y1 - (j + 1) * h; P.box(x, y, x + w * .93, y + h * .94, mul(c, f)); P.box(x + w * .12, y + h * .25, x + w * .8, y + h * .62, mul(l, f)); P.box(x, y, x + w * .93, y + h * .08, mul(c, .6))
                x += w
        x += R.uniform(.0, .04)
def shelves(P, x0, x1, ys, wood=(112, 88, 62), kinds='bcpt'):
    for i, y in enumerate(ys[:-1]):
        t = ys[i + 1] - y; P.box(x0, y, x1, y + t, (46, 40, 34)); goods(P, x0, x1, y, t - .07, kinds); P.shade(x0, y + t - .16, x1, y + t, 1, .35); P.box(x0, y - .035, x1, y, wood); P.shade(x0, y - .035, x1, y, .7, 1.1)
W, H = 3.0, 2.65
def store_a(): # crammed grocery
    P = Pic(W, H, 512, 384, (70, 62, 52)); shelves(P, 0, W, [.12, .5, .86, 1.2, 1.52, 1.84, 2.16, 2.5]); [P.box(x - .02, 0, x + .02, H, (104, 82, 58)) for x in (.02, .98, 2.02, 2.98)]; strips(P, .05, W, 2.62, 4, 11, .62); P.box(0, 0, W, .1, (60, 54, 48)); P.shade(0, 0, W, .5, .62, 1); P.shade(0, 2.3, W, H, 1, .7); return P.done(.94)
def store_b(): # smaller shop: white wall, neat shelves, posters, glass counter
    P = Pic(W, H, 512, 384, (168, 172, 160)); P.box(0, 0, W, 1.3, (120, 146, 132)); P.shade(0, 1.3, W, H, 1.05, .72); shelves(P, .1, 1.95, [1.12, 1.45, 1.78, 2.1], (190, 186, 176), 'bcb'); c = (232, 226, 206)
    for a, b, q, r, k, l in ((2.12, 1.55, 2.5, 2.1, 1, (180, 52, 40)), (2.58, 1.3, 2.92, 1.9, 0, (44, 92, 150)), (2.1, 1.12, 2.45, 1.48, 4, (212, 164, 58))): P.box(a, b, q, r, mul(l, .95)); P.box(a + .03, b + .05, q - .03, b + (r - b) * .5, c); P.box(a + .06, b + (r - b) * .62, q - .08, b + (r - b) * .72, c)
    P.box(.05, 0, 2.95, .98, (150, 152, 150)); P.box(.09, .3, 2.91, .93, (38, 44, 46)); goods(P, .1, 2.9, .32, .22, 'bc'); P.box(.09, .6, 2.91, .62, (170, 178, 176)); goods(P, .1, 2.9, .62, .2, 'bcp'); P.shade(.09, .3, 2.91, .93, .8, 1.1); P.box(.05, .93, 2.95, .99, (206, 208, 204)); [P.line([(x, .32), (x + .35, .92)], (118, 128, 128), .012) for x in (.4, 1.6, 2.3)]
    for i in range(7): x = .25 + i * .36 + R.uniform(-.05, .05); w, h = R.uniform(.1, .15), R.uniform(.16, .26); c = R.choice([(196, 150, 70), (170, 60, 50), (210, 204, 190), (120, 80, 50)]); P.box(x, .99, x + w, .99 + h, c); P.box(x, .99 + h, x + w, 1.02 + h, R.choice([(180, 40, 36), (40, 90, 60)])); P.shade(x, .99, x + w * .4, .99 + h, .7, 1.1, 1)
    strips(P, .12, 1.95, 2.6, 2, 6, .6); P.shade(0, 0, W, .4, .6, 1); return P.done(.92)
def eatery(): # carinderia: green dado, menu tarpaulin with dishes, calendar, shelf with pots, fan
    P = Pic(W, H, 512, 384, (196, 182, 142)); P.box(0, 0, W, 1.15, (92, 128, 104)); P.box(0, 1.13, W, 1.17, (70, 92, 78)); P.shade(0, 1.2, W, H, 1.05, .66)
    P.box(.3, 1.72, 1.95, 2.42, (186, 44, 34)); P.box(.33, 2.24, 1.92, 2.39, (226, 186, 70)); P.box(.42, 2.28, 1.55, 2.35, (130, 26, 24))
    for i in range(5):
        for j in range(2): x, y = .38 + i * .31, 1.76 + j * .235; P.box(x, y, x + .27, y + .2, (222, 214, 196)); P.oval(x + .03, y + .04, x + .24, y + .18, (240, 236, 226)); P.oval(x + .06, y + .07, x + .21, y + .155, R.choice([(120, 58, 26), (170, 92, 34), (98, 110, 44), (190, 60, 34), (150, 104, 60)])); P.box(x + .03, y + .01, x + .2, y + .03, (120, 40, 34))
    P.box(2.15, 1.6, 2.5, 2.1, (236, 232, 222)); P.box(2.15, 1.86, 2.5, 2.1, (70, 116, 150)); [P.box(2.18 + i * .045, 1.63 + j * .04, 2.205 + i * .045, 1.655 + j * .04, (150, 60, 50) if i == 0 else (90, 88, 84)) for i in range(7) for j in range(5)]
    P.box(.1, 1.36, 2.0, 1.4, (118, 92, 64)); [(P.box(x, 1.4, x + w, 1.4 + h, c), P.shade(x, 1.4, x + w * .3, 1.4 + h, .6, 1.1, 1), P.box(x - .02, 1.4 + h, x + w + .02, 1.42 + h, mul(c, .8))) for x, w, h, c in ((.2, .28, .2, (156, 160, 160)), (.6, .22, .16, (170, 172, 170)), (.95, .3, .22, (120, 122, 122)), (1.4, .1, .24, (180, 50, 40)), (1.55, .1, .22, (204, 160, 60)), (1.72, .14, .16, (210, 206, 196)))]
    P.line([(2.78, 0), (2.78, 1.35)], (60, 62, 64), .03); P.oval(2.58, 1.3, 2.98, 1.7, (80, 86, 88), (190, 194, 194), .015); P.oval(2.72, 1.44, 2.84, 1.56, (60, 90, 120)); [P.oval(2.58 + q, 1.3 + q, 2.98 - q, 1.7 - q, None, (150, 156, 156), .006) for q in (.05, .1)]
    for x in (.2, 1.25): # monobloc chairs and a table with oil cloth
        c = R.choice([(166, 44, 38), (52, 100, 150)]); P.box(x, .0, x + .9, .72, (52, 62, 54)); P.box(x - .05, .68, x + .95, .75, (196, 88, 74)); P.box(x - .05, .5, x + .95, .69, (178, 74, 62)); [P.box(x - .05 + i * .1, .5, x - .0 + i * .1, .72, (222, 206, 190)) for i in range(10)]; [P.line([(q, 0), (q, .5)], (110, 112, 110), .025) for q in (x + .05, x + .85)]; P.box(x + .25, .0, x + .62, .4, mul(c, .8)); P.box(x + .25, .4, x + .62, .46, c); P.box(x + .32, .75, x + .38, .93, (150, 40, 34)); P.box(x + .42, .75, x + .48, .9, (70, 40, 24)); P.box(x + .54, .75, x + .66, .86, (226, 224, 216))
    P.shade(0, 0, W, .4, .55, 1); return P.done(.88)
def work(): # hardware and vulcanizing: board with tools, hoses, paint tins, tyres, pipes
    P = Pic(W, H, 512, 384, (128, 116, 98)); P.shade(0, 0, W, H, 1, .7); P.box(.08, 1.25, 1.5, 2.45, (116, 90, 62)); [P.line([(.08, y), (1.5, y)], (90, 70, 48), .008) for y in (1.55, 1.85, 2.15)]
    for i in range(22):
        x, y = .16 + (i % 8) * .165, 2.36 - (i // 8) * .4; h = R.uniform(.16, .32); c = R.choice([(150, 152, 150), (96, 98, 100), (170, 60, 40), (200, 156, 50), (60, 90, 130)]); k = i % 4
        if k == 0: P.line([(x, y), (x, y - h)], c, .02); P.box(x - .04, y - .05, x + .04, y, (90, 92, 94))
        elif k == 1: P.line([(x, y), (x, y - h)], (150, 152, 152), .015); P.oval(x - .035, y - .07, x + .035, y, (110, 112, 114))
        elif k == 2: P.box(x - .02, y - h * .5, x + .02, y, c); P.line([(x, y - h * .5), (x, y - h)], (140, 142, 142), .012)
        else: P.oval(x - .07, y - .15, x + .07, y - .01, None, c, .016)
    for i, (x, y, c) in enumerate(((1.75, 2.1, (40, 110, 76)), (2.1, 2.18, (190, 150, 50)), (2.45, 2.08, (36, 38, 42)), (2.8, 2.16, (60, 96, 150)))): [P.oval(x - q, y - q, x + q, y + q, None, mul(c, 1.1 - (n % 2) * .35), .02) for n, q in enumerate((.2, .18, .16, .14, .12))]
    shelves(P, 1.62, 2.96, [.92, 1.2, 1.48, 1.78], (112, 90, 64), 'cbc'); [P.line([(x, 0), (x + .05, 2.2)], c, .035) for x, c in ((1.53, (196, 196, 190)), (1.58, (190, 120, 50)), (1.48, (150, 152, 152)))]
    for x, n in ((.32, 5), (.86, 4), (2.05, 3), (2.6, 4)): # stacks of tyres, seen from the front
        for j in range(n): y = j * .19; P.d.rounded_rectangle([*P.p(x - .29, y + .19), *P.p(x + .29, y + .005)], radius=int(.07 * P.W * K / W), fill=(34, 33, 33)); [P.box(x - .27 + q * .06, y + .05, x - .245 + q * .06, y + .14, (20, 20, 20)) for q in range(9)]; P.shade(x - .29, y, x, y + .19, .5, 1.25, 1); P.shade(x, y, x + .29, y + .19, 1.25, .5, 1)
    P.shade(0, 0, W, .5, .7, 1); return P.done(.95)
def fridge(): # upright drinks cooler, .65 x 1.95
    w, h = .65, 1.95; P = Pic(w, h, 128, 384, (206, 206, 200)); P.box(0, 1.68, w, h, (176, 34, 30)); P.box(.08, 1.76, .57, 1.86, (236, 230, 220)); P.box(.03, .22, w - .03, 1.66, (60, 64, 66)); P.box(.05, .24, w - .05, 1.64, (150, 164, 164))
    for i in range(5): y = .26 + i * .275; goods(P, .055, w - .055, y, .23, 'ttc'); P.box(.05, y - .02, w - .05, y, (200, 204, 204)); P.shade(.05, y + .18, w - .05, y + .255, 1, .6)
    P.d.polygon([P.p(.1, .24), P.p(.2, .24), P.p(.5, 1.64), P.p(.36, 1.64)], fill=None, outline=None); [P.line([(.12 + q, .26), (.36 + q, 1.62)], (196, 206, 206), .006) for q in (0, .03)]; P.box(.58, .7, .61, 1.2, (236, 236, 232)); [P.box(.06, .06 + i * .03, w - .06, .075 + i * .03, (70, 72, 74)) for i in range(4)]; return P.done(.97, .03)
def crates(): # drink cases stacked four high, 1.2 x 1.16
    P = Pic(1.2, 1.16, 200, 200, (40, 36, 32))
    for i in range(4):
        for j in range(3 if i < 3 else 2):
            c = [(170, 38, 32), (204, 158, 40), (170, 38, 32), (40, 98, 60)][(i + (j == 2)) % 4]; x, y = j * .4, i * .29; P.box(x + .004, y + .004, x + .394, y + .28, c); P.box(x + .02, y + .09, x + .378, y + .2, (34, 26, 22)); [(P.box(x + .03 + q * .058, y + .09, x + .072 + q * .058, y + .2, [(74, 40, 20), (44, 66, 40)][(i + j) % 2]), P.box(x + .037 + q * .058, y + .13, x + .044 + q * .058, y + .2, (150, 120, 84))) for q in range(6)]; P.box(x + .12, y + .02, x + .28, y + .07, mul(c, .6) if i % 2 else (222, 214, 200)); P.box(x + .02, y + .2, x + .378, y + .215, mul(c, .6)); [P.box(x + q - .012, y + .09, x + q + .012, y + .2, mul(c, .8)) for q in (.02, .2, .378)]; P.shade(x, y, x + .4, y + .29, .75, 1.08)
        if i < 3: pass
    return P.done(1, .05)
def sacks(): # open rice bins with price cards, full woven sacks stacked behind, 2.0 x 1.1
    P = Pic(2.0, 1.1, 184, 200, (64, 54, 44))
    for j in range(2):
        for i in range(4): x, y = i * .5 + (j % 2) * .06 - .03, .62 + j * .235; c = mul((206, 202, 188), R.uniform(.82, 1)); P.d.rounded_rectangle([*P.p(x, y + .23), *P.p(x + .49, y)], radius=int(.05 * P.W * K / 2), fill=c); P.box(x + .1, y + .05, x + .39, y + .18, [(170, 50, 40), (50, 92, 140), (54, 112, 66)][(i + j) % 3]); P.box(x + .15, y + .09, x + .34, y + .14, c); P.shade(x, y, x + .49, y + .23, .6, 1.05)
    for i in range(4):
        x = .015 + i * .495; r = [(236, 228, 206), (226, 214, 180), (240, 234, 220), (170, 128, 90)][i]; P.box(x, 0, x + .47, .56, (142, 112, 76)); [P.box(x, q, x + .47, q + .012, (96, 74, 50)) for q in (.18, .37)]; P.d.polygon([P.p(x + .01, .54), P.p(x + .12, .64), P.p(x + .235, .69), P.p(x + .35, .64), P.p(x + .46, .54)], fill=r); P.shade(x, .55, x + .235, .69, .82, 1.0, 1); P.box(x + .17, .58, x + .32, .8, (238, 234, 222)); P.box(x + .2, .69, x + .29, .76, (180, 40, 34)); P.box(x + .2, .63, x + .27, .66, (40, 40, 44)); P.shade(x, 0, x + .47, .5, .55, 1.0)
    return P.done(1, .06)
def counter(): # food display of an eatery: tiled front, glass case with trays and pots, 2.2 x 1.3
    w, h = 2.2, 1.3; P = Pic(w, h, 384, 184, (60, 54, 46)); P.box(0, 0, w, .78, (206, 202, 190))
    for i in range(15):
        for j in range(5): P.box(i * .15 + .004, j * .156 + .004, i * .15 + .146, j * .156 + .152, mul((212, 208, 196), R.uniform(.9, 1.04)) if (i + j) % 5 else (96, 134, 112))
    P.shade(0, 0, w, .78, .7, 1.0); P.box(0, .78, w, .83, (170, 172, 170)); P.box(.02, .83, w - .02, 1.27, (92, 92, 84))
    for i in range(6):
        x = .06 + i * .355; c = R.choice([(120, 56, 24), (166, 92, 34), (92, 104, 40), (186, 62, 32), (140, 98, 56), (196, 140, 60)]) if i else (120, 56, 24)
        if i % 3 == 2: P.box(x + .02, .84, x + .32, 1.06, (164, 168, 168)); P.shade(x + .02, .84, x + .12, 1.06, .6, 1.15, 1); P.shade(x + .22, .84, x + .32, 1.06, 1.1, .6, 1); P.box(x, 1.06, x + .34, 1.085, (188, 190, 190)); P.oval(x + .14, 1.08, x + .2, 1.13, (40, 40, 40))
        else: P.box(x, .84, x + .33, .93, (184, 188, 188)); P.oval(x + .01, .87, x + .32, 1.02, c); [P.oval((q := x + R.uniform(.04, .24)), (z := .92 + R.uniform(0, .04)), q + .05, z + .035, mul(c, R.uniform(.7, 1.5))) for _ in range(9)]
    P.box(0, 1.24, w, 1.3, (150, 152, 150)); [P.box(x - .012, .83, x + .012, 1.3, (176, 178, 176)) for x in (.012, w / 2, w - .012)]; [P.line([(x, .84), (x + .2, 1.24)], (160, 166, 160), .008) for x in (.3, .36, 1.5)]; return P.done(1, .04)
def freezer(c, l): # chest freezer 1.55 x .86
    w, h = 1.55, .86; P = Pic(w, h, 232, 128, (222, 224, 222)); P.box(0, .2, w, .62, c); P.d.polygon([P.p(0, .2), P.p(w, .2), P.p(w, .34), P.p(0, .27)], fill=l); P.oval(.12, .3, .5, .58, l); P.oval(.17, .34, .45, .54, c); P.box(.6, .42, 1.3, .52, l); P.box(.6, .36, 1.05, .39, l); P.box(0, .76, w, h, (120, 128, 132)); P.box(0, .74, w, .77, (240, 240, 238)); P.box(1.24, .05, 1.46, .16, (60, 62, 64)); P.box(0, 0, w, .03, (30, 30, 30)); P.shade(0, 0, w, h, .78, 1.04)
    for i in range(5): x = R.uniform(.05, 1.4); P.line([(x, R.uniform(.03, .2)), (x + R.uniform(.02, .08), R.uniform(.05, .2))], (150, 110, 80), .008)
    return P.done(1, .04)
def plain(): # side walls: light from the door side (left) fading inwards, scuffed below, some things on hooks
    P = Pic(1.5, 2.65, 100, 128, (176, 168, 148)); P.box(0, 0, 1.5, 1.1, (124, 136, 120)); P.shade(0, 0, 1.5, 2.65, 1.05, .6, 1); P.shade(0, 0, 1.5, .5, .6, 1); P.shade(0, 2.2, 1.5, 2.65, 1, .7); P.box(.0, 1.08, 1.5, 1.12, (104, 112, 100)); return P.done(.92, .04)
def cartons(): # cardboard boxes stacked up, .75 x 1.0
    P = Pic(.75, 1.0, 96, 128, (60, 48, 36))
    for x0, x1, y0, y1 in ((0, .42, 0, .3), (.43, .75, 0, .36), (0, .36, .31, .62), (.37, .75, .37, .66), (.03, .42, .63, .88), (.43, .72, .67, 1.0)):
        c = mul((176, 136, 90), R.uniform(.8, 1.08)); P.box(x0, y0, x1, y1, c); P.box(x0, (y0 + y1) / 2 + .05, x1, (y0 + y1) / 2 + .075, mul(c, 1.18)); l = R.choice([(170, 44, 36), (44, 84, 130), (50, 104, 66)]); P.box(x0 + .06, y0 + .05, x0 + .2, y0 + .12, l); P.box(x1 - .12, y0 + .04, x1 - .04, y0 + .1, mul(c, .6)); P.shade(x0, y0, x1, y1, .72, 1.06); P.box(x0, y1 - .008, x1, y1, mul(c, .55)); P.box(x1 - .008, y0, x1, y1, mul(c, .5))
    return P.done(1)
def window(): # the barred window of a sari-sari store, 3.5 x 1.3
    P = Pic(3.5, 1.3, 515, 191, (74, 64, 52)); shelves(P, 0, 3.5, [.08, .4, .72, 1.02], (118, 92, 64), 'bcpt'); strips(P, .04, 3.46, 1.28, 3, 8, .7); [(P.box(x, .08, x + .16, .34, c), P.box(x, .34, x + .16, .39, (170, 40, 36)), P.shade(x, .08, x + .05, .34, .7, 1.1, 1)) for x, c in ((.5, (206, 170, 90)), (.72, (190, 90, 70)), (1.9, (214, 206, 190)), (2.12, (150, 104, 60)))]; P.shade(0, .9, 3.5, 1.3, 1, .72); return P.done(.95)
def sachets(): # fourteen strips of sachets, .13 x .6 each, that hang in front of the window
    P = Pic(14 * .13, .6, 336, 128, (60, 50, 42))
    for i in range(14):
        c, l = R.choice(PACK[:10]); n = R.choice([6, 7, 8]); h = .6 / n; x = i * .13
        for j in range(n): y = j * h; P.box(x, y, x + .13, y + h, c); P.box(x + .015, y + h * .3, x + .11, y + h * .72, l); P.box(x + .03, y + h * .42, x + .08, y + h * .55, mix(c, l, .3)); P.box(x, y, x + .13, y + h * .09, mul(c, .55)); P.shade(x, y, x + .13, y + h, .85, 1.08)
    return P.done(1, .03)
RURAL = [(1597, 1571, window), (2880, 1088, sachets), (2880, 1280, crates, 128)] # 128: stands outside, no lamp of its own
CELLS = [(3584, 0, store_a), (3584, 384, store_b), (3584, 768, eatery), (3072, 2688, work), (3584, 2688, fridge), (3712, 2688, crates), (3912, 2688, sacks), (3712, 2888, counter), (3072, 3072, lambda: freezer((40, 92, 150), (232, 232, 226))), (3304, 3072, lambda: freezer((176, 40, 34), (236, 214, 110))), (3536, 3072, plain), (3636, 3072, cartons), (3744, 3080, lambda: Image.new('RGB', (40, 40), (158, 40, 34)), 128), (3792, 3080, lambda: Image.new('RGB', (40, 40), (44, 88, 146)), 128)]
if __name__ == '__main__':
    A = Image.open(sys.argv[1]).convert('RGBA')
    for x, y, f, *al in CELLS if A.height == 3200 else RURAL: q = f(); q.putalpha(al[0] if al else 20); A.paste(q, (x, y))
    A.save(sys.argv[2], quality=86, method=6, exact=True, alpha_quality=70); print(A.size)
    if len(sys.argv) > 3 and A.height != 3200: A.convert('RGB').crop((1530, 1060, 3330, 1920)).save(sys.argv[3] + '_r.png')
    elif len(sys.argv) > 3: Image.fromarray(np.asarray(A.convert('RGB'))[2688:, 3072:]).save(sys.argv[3] + '_b.png'); Image.fromarray(np.asarray(A.convert('RGB'))[:1152, 3584:]).save(sys.argv[3] + '_a.png')
