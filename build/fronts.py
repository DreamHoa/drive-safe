"""House fronts drawn in code (no Blender): 4 rooms x 4 floors = 14.4 x 12 m each, like the ones from facade.py.
   python3 build/fronts.py site/img     ->  f_new, f_tile, f_office, f_farm (.webp, alpha 0 = glass) and *_n (what is lit at night)
f_new: flats built after 2010 (glazed balconies, louvres for the air conditioners). f_tile: white-tiled block of the nineties. f_office: curtain wall.
f_farm: village house, two rooms x two floors repeated."""
import sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]; W, H, M = 2048, 1706, 142.2  # pixels, pixels per metre; saved at half size
rng = np.random.default_rng(5)
def noise(cx, cy, w=W, h=H): # smooth, tiles both ways
    g = rng.random((cy, cx)).astype(np.float32); g = np.pad(g, ((2, 2), (2, 2)), 'wrap'); im = Image.fromarray((g * 255).astype(np.uint8)); s = im.resize((int(w * (cx + 4) / cx), int(h * (cy + 4) / cy)), Image.BICUBIC); a = np.asarray(s).astype(np.float32) / 255; ox, oy = int(w * 2 / cx), int(h * 2 / cy); return a[oy:oy + h, ox:ox + w]
class Front:
    def __init__(s, base): s.c = np.ones((H, W, 3), np.float32) * np.array(base, np.float32) / 255; s.g = np.zeros((H, W), np.float32); s.n = np.zeros((H, W, 3), np.float32)
    def b(s, x, y, w, h): return max(0, round(x * M)), max(0, round(y * M)), min(W, round((x + w) * M)), min(H, round((y + h) * M))
    def rect(s, x, y, w, h, c, glass=0):
        x0, y0, x1, y1 = s.b(x, y, w, h)
        if x1 > x0 and y1 > y0: s.c[y0:y1, x0:x1] = np.array(c, np.float32) / 255; s.g[y0:y1, x0:x1] = glass
    def shade(s, x, y, w, h, k, blur=.08): # soft shadow
        m = Image.new('L', (W, H)); m.paste(255, s.b(x, y, w, h)); a = np.asarray(m.filter(ImageFilter.GaussianBlur(blur * M))).astype(np.float32) / 255; s.c *= (1 - k * a)[..., None]
    def glow(s, x, y, w, h, c): x0, y0, x1, y1 = s.b(x, y, w, h); s.n[y0:y1, x0:x1] = np.array(c, np.float32) / 255
    def pane(s, x, y, w, h, tone, lit=None): # glass with a curtain or a dark room behind it
        x0, y0, x1, y1 = s.b(x, y, w, h); hh, ww = y1 - y0, x1 - x0
        if hh <= 0 or ww <= 0: return
        t = np.linspace(1.18, .82, hh)[:, None, None]; s.c[y0:y1, x0:x1] = np.array(tone, np.float32) / 255 * t; s.g[y0:y1, x0:x1] = 1
        if lit is not None: s.n[y0:y1, x0:x1] = np.array(lit, np.float32) / 255 * np.linspace(1.05, .7, hh)[:, None, None]
    def streaks(s, k, sill=None): # rain runs down the wall
        v = noise(180, 3) * .7 + noise(40, 4) * .3; s.c *= (1 - k * np.clip((v - .48) * 2.4, 0, 1) * (1 - s.g))[..., None]
    def done(s, name, k=.05):
        s.c *= (1 + k * (noise(9, 8) - .5) * 2 * (1 - s.g) + .018 * (noise(400, 330) - .5) * 2)[..., None]; a = np.clip(s.c, 0, 1) * 255
        im = Image.fromarray(np.dstack([a, 255 * (1 - s.g)]).astype(np.uint8), 'RGBA'); sz = (W // 2, H // 2); im = Image.merge('RGBA', [c.resize(sz, Image.LANCZOS) for c in im.split()]); im.save(f'{OUT}/{name}.webp', quality=84, exact=True, method=6)
        Image.fromarray((np.clip(s.n, 0, 1) * 255).astype(np.uint8)).resize(sz, Image.LANCZOS).save(f'{OUT}/{name}_n.webp', quality=70, method=6); im.convert('RGB').save(f'/tmp/{name}.png')
WARM = [(255, 214, 150), (255, 232, 190), (235, 240, 255)]; ROOM = [(38, 44, 50), (46, 52, 57), (58, 62, 64), (32, 38, 46)]; CURT = [(150, 146, 138), (168, 160, 150), (120, 128, 134), (176, 172, 166), (132, 118, 108)]
def lit(p=.33): return random.choice(WARM) if random.random() < p else None
def window(F, x, y, w, h, frame, cols=2, fr=.05, top=0, curtain=.5, p=.33):
    F.shade(x - .05, y - .04, w + .14, h + .16, .28, .05); F.rect(x, y, w, h, frame); l = lit(p); cw = (w - fr) / cols; tone = random.choice(ROOM); cur = random.choice(CURT); dr = random.random() < curtain; side = random.randrange(cols)
    for i in range(cols):
        xx = x + fr + i * cw; ww = cw - fr
        if top: F.pane(xx, y + fr, ww, top - fr, tone, l)
        F.pane(xx, y + fr + top, ww, h - 2 * fr - top, [min(255, .62 * a + 12) for a in cur] if dr and (i == side or random.random() < .3) else tone, l)
    F.shade(x + fr, y + fr, w - 2 * fr, .16, .45, .04)

random.seed(3); F = Front((214, 205, 190)) # ---- flats after 2010
for f in range(4):
    y = f * 3
    for k in (0, 7.2):
        # glazed balcony over the whole living room: x .25-4.15
        F.shade(k + .15, y + .25, 4.2, 2.8, .3, .1); F.rect(k + .25, y + .32, 3.9, 2.68, (96, 98, 100)); l = lit(.4); cur = random.choice(CURT); t = random.choice(ROOM); n = 5; cw = 3.9 / n
        for i in range(n):
            c = [min(255, .6 * a + 10) for a in cur] if random.random() < .35 else t; F.pane(k + .25 + i * cw + .035, y + .38, cw - .07, 1.32, c, l); F.pane(k + .25 + i * cw + .035, y + 1.78, cw - .07, .98, [a * .8 + 16 for a in t], [q * .45 for q in l] if l else None)
        F.rect(k + .25, y + 1.70, 3.9, .07, (176, 178, 180)); F.rect(k + .15, y + 2.80, 4.1, .2, (232, 229, 222)); F.shade(k + .25, y + .32, 3.9, .22, .5, .05); F.shade(k + .15, y - .02, 4.1, .2, .22, .06)
        # louvre strip with the outdoor units, brown, runs through all floors
        F.rect(k + 4.45, y, .85, 3, (104, 82, 66)); F.shade(k + 4.42, y, .12, 3, .35, .03)
        for j in range(17): F.rect(k + 4.5, y + 1.55 + j * .075, .75, .04, (74, 62, 54)); F.rect(k + 4.5, y + 1.59 + j * .075, .75, .02, (128, 106, 90))
        window(F, k + 5.45, y + .75, 1.45, 1.65, (92, 94, 96), 2, .045, 0, .55, .3); F.rect(k + 5.38, y + 2.40, 1.6, .09, (236, 233, 226)); F.shade(k + 5.4, y + 2.5, 1.55, .18, .25, .05)
    F.rect(0, y + 2.965, 14.4, .035, (170, 162, 150))
F.streaks(.10); F.done('f_new')

random.seed(9); F = Front((224, 224, 218)); xx, yy = np.meshgrid(np.arange(W), np.arange(H)) # ---- white tiles
F.c *= (1 - .10 * (((yy % 14) < 2) | (((xx + (yy // 14 % 2) * 14) % 28) < 2)))[..., None]; F.c *= (1 + .05 * (np.kron(rng.random((H // 14 + 1, W // 28 + 1)), np.ones((14, 28)))[:H, :W] - .5))[..., None]
AWN = [(70, 112, 150), (86, 128, 100), (150, 152, 150), (120, 140, 160)]
for f in range(4):
    y = f * 3; F.rect(0, y + 2.86, 14.4, .14, (196, 192, 182)); F.shade(0, y + 3, 14.4, .12, .25, .05)
    for b in range(4):
        x = b * 3.6 + .75 + random.uniform(-.1, .1); w = 2.1 if b % 2 == 0 else 1.6; window(F, x, y + .72, w, 1.5, (186, 190, 192), 3 if w > 2 else 2, .045, .42, .6, .3); F.rect(x - .08, y + 2.22, w + .16, .08, (206, 203, 196)); F.shade(x, y + 2.32, w, .5, .20, .12)
        if random.random() < .5: # burglar bars
            for j in range(int(w / .13) + 1): F.rect(x - .06 + j * .13, y + .62, .018, 1.72, (150, 150, 148))
            for j in (0, .8, 1.68): F.rect(x - .08, y + .62 + j, w + .16, .025, (140, 140, 138))
        if random.random() < .6: a = random.choice(AWN); F.rect(x - .15, y + .42, w + .3, .26, a); F.shade(x - .15, y + .68, w + .3, .22, .4, .06)
        ax = x + w + .12 if random.random() < .6 else x - 1.0; F.shade(ax, y + 1.72, .86, .66, .4, .06); F.rect(ax, y + 1.62, .82, .56, (214, 213, 206)); d = Image.new('L', (W, H)); q = F.b(ax + .1, y + 1.67, .45, .45); ImageDraw.Draw(d).ellipse(q, fill=200); m = np.asarray(d)[..., None] / 255.; F.c = F.c * (1 - m) + np.array([.33, .34, .34]) * m
    F.rect(7.12, y, .11, 3, (188, 190, 188)); F.shade(7.23, y, .07, 3, .3, .02)
F.streaks(.15); F.done('f_tile', .06)

random.seed(4); F = Front((84, 92, 98)) # ---- curtain wall, 12 panes across
for f in range(4):
    y = f * 3; blinds = random.random()
    for i in range(12):
        x = i * 1.2; v = random.uniform(.86, 1.14); l = random.choice([(240, 244, 255), (255, 240, 214)]) if random.random() < .45 else None
        F.pane(x + .03, y + .06, 1.14, 2.12, [c * v for c in (52, 66, 74)], l)
        if random.random() < .3: h = random.uniform(.4, 1.5); F.pane(x + .05, y + .08, 1.10, h, [c * v for c in (112, 118, 118)], [c * .55 for c in l] if l else None)
        F.pane(x + .03, y + 2.24, 1.14, .72, [c * v for c in (66, 80, 86)])
        if random.random() < .07: F.rect(x + .1, y + 1.3, 1.0, .82, (38, 42, 46), 0); F.shade(x + .1, y + 2.12, 1., .1, .4, .03)
    F.rect(0, y + 2.18, 14.4, .06, (138, 144, 148)); F.rect(0, y + 2.96, 14.4, .06, (138, 144, 148)); F.shade(0, y + .02, 14.4, .1, .35, .03)
for i in range(13): F.rect(i * 1.2 - .03, 0, .06, 12, (128, 134, 138)); F.shade(i * 1.2 + .03, 0, .04, 12, .3, .015)
F.done('f_office', .03)

random.seed(12); F = Front((230, 226, 214)) # ---- village house: 7.2 m x 2 floors, twice each way
for f in range(4):
    for k in (0, 7.2):
        y = f * 3; up = f % 2 == 0; tone = (228, 223, 210) if k else (221, 214, 200); x0, y0, x1, y1 = F.b(k, y, 7.2, 3); F.c[y0:y1, x0:x1] = np.array(tone) / 255
        if up:
            F.shade(k + .3, y + .45, 3.3, 2.5, .35, .12); window(F, k + .5, y + .55, 2.9, 2.0, (170, 174, 176), 4, .05, .5, .6, .5); F.rect(k + .25, y + 2.05, 3.4, .06, (206, 208, 208)); F.rect(k + .25, y + 2.92, 3.4, .08, (240, 238, 230))
            for j in range(24): F.rect(k + .3 + j * .142, y + 2.1, .03, .82, (212, 214, 214))
            window(F, k + 4.6, y + .8, 1.7, 1.5, (170, 174, 176), 3, .045, .42, .6, .4); F.rect(k + 4.5, y + 2.3, 1.9, .08, (240, 238, 230))
        else:
            F.rect(k, y + 2.25, 7.2, .75, (150, 138, 126)); F.shade(k + .6, y + .4, 2.4, 2.6, .3, .1); F.rect(k + .75, y + .45, 2.1, 2.55, (84, 38, 32))
            for j in (0, 1): F.rect(k + .85 + j * 1.0, y + .65, .9, 2.25, (104, 46, 37)); F.rect(k + 1.0 + j * 1.0, y + .85, .6, .8, (90, 40, 33)); F.rect(k + 1.0 + j * 1.0, y + 1.85, .6, .8, (90, 40, 33))
            F.rect(k + .5, y + .5, .16, 2.1, (186, 40, 32)); F.rect(k + 2.95, y + .5, .16, 2.1, (186, 40, 32)); F.rect(k + .75, y + .2, 2.1, .2, (190, 44, 34)) # New Year's paper strips
            window(F, k + 4.4, y + .8, 2.0, 1.45, (170, 174, 176), 3, .045, .42, .7, .5); F.shade(k, y - .02, 3.8, .3, .45, .1)
F.streaks(.11); F.done('f_farm', .06)
