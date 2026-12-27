# Painted sides of the jeepneys and the clothes of the people in them.   python art.py <fonts> <work folder with folk_*.png> <site/img/ph>
# Layout of a jeepney picture (2048 x 1024): upper half = side (6.9 m x 1.92 m), below: back, front, top (512 each), then spare.
import sys, os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F, W, O = [a + '/' for a in sys.argv[1:4]]; font = lambda n, s: ImageFont.truetype(F + n + '.ttf', s); K = 2 # drawn at double size
def fit(d, box, text, name, fill, edge=None, ew=0): # text filling a box
    x0, y0, x1, y1 = box; s = 200; f = font(name, s); b = f.getbbox(text, stroke_width=ew); s = max(8, int(min(s * (x1 - x0) / (b[2] - b[0]), s * (y1 - y0) / (b[3] - b[1])))); f = font(name, s); b = f.getbbox(text, stroke_width=ew); d.text(((x0 + x1 - b[0] - b[2]) / 2, (y0 + y1 - b[1] - b[3]) / 2), text, font=f, fill=fill, stroke_width=ew, stroke_fill=edge)
def ribbon(d, pts, w, c): # tapering painted stripe along a curve
    L = []; Rr = []; n = len(pts)
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; h = w * math.sin(math.pi * min(1, (i + .5) / n * 1.02)) ** .6 / 2; L.append((x - dy / l * h, y + dx / l * h)); Rr.append((x + dy / l * h, y - dx / l * h))
    d.polygon(L + Rr[::-1], fill=c)
def star(d, x, y, r, c, a0=-math.pi / 2, n=5, k=.42): d.polygon([(x + math.cos(a0 + i * math.pi / n) * r * (1 if i % 2 == 0 else k), y + math.sin(a0 + i * math.pi / n) * r * (1 if i % 2 == 0 else k)) for i in range(2 * n)], fill=c)
def scene(im, x, y, w, h, k): # airbrushed oval: sunset, mountain, sea, palms
    q = Image.new('RGB', (w, h)); d = ImageDraw.Draw(q); top, low = [((40, 60, 140), (250, 150, 70)), ((20, 90, 160), (255, 220, 150)), ((110, 40, 110), (255, 170, 60))][k]
    for j in range(h): t = min(1, j / (h * .62)); d.line((0, j, w, j), fill=tuple(int(a + (b - a) * t) for a, b in zip(top, low)))
    d.ellipse((w * .58, h * .32, w * .58 + h * .26, h * .58), fill=(255, 238, 170)); d.polygon([(w * .02, h * .62), (w * .30, h * .20), (w * .36, h * .24), (w * .62, h * .62)], fill=(62, 58, 104)); d.polygon([(w * .27, h * .25), (w * .30, h * .20), (w * .36, h * .24), (w * .38, h * .30), (w * .33, h * .28)], fill=(200, 190, 200)); d.rectangle((0, h * .62, w, h), fill=(24, 96, 132)); [d.line((R.uniform(0, w), j, R.uniform(0, w), j), fill=(250, 190, 110), width=2) for j in range(int(h * .64), int(h * .9), 7)]; d.polygon([(0, h), (0, h * .80), (w * .4, h * .88), (w, h * .84), (w, h)], fill=(26, 70, 34))
    for px, ph in ((.80, .72), (.90, .55), (.12, .5)):
        x0, y0, x1, y1 = w * px, h * .9, w * px + h * .06, h * (.9 - ph); d.line((x0, y0, x1, y1), fill=(30, 22, 18), width=max(3, h // 45)); [d.line([(x1, y1), (x1 + math.cos(a) * h * .11, y1 + math.sin(a) * h * .07 - h * .02), (x1 + math.cos(a) * h * .19, y1 + math.sin(a) * h * .10 + h * .05)], fill=(18, 58, 26), width=max(3, h // 40)) for a in [i * .7 for i in range(9)]]
    m = Image.new('L', (w, h)); ImageDraw.Draw(m).ellipse((2, 2, w - 3, h - 3), fill=255); im.paste(q, (x, y), m); ImageDraw.Draw(im).ellipse((x, y, x + w, y + h), outline=(240, 236, 225), width=6)
LIV = [dict(base=(188, 191, 194), c=[(176, 26, 30), (24, 60, 140), (226, 172, 30)], name='Reyna ng Daan', route='SAN ISIDRO - POBLACION', via='via HIWAY  PALENGKE', back='GOD BLESS OUR TRIP', sub='JLM', ink=(24, 40, 110)),
       dict(base=(168, 22, 28), c=[(238, 188, 34), (245, 243, 236), (20, 92, 60)], name='Biyahe ni Juan', route='STA. CRUZ - PLAZA', via='via MABINI  SCHOOL', back='SALAMAT PO', sub='R&R', ink=(250, 220, 80)),
       dict(base=(22, 84, 148), c=[(240, 240, 236), (232, 132, 26), (236, 206, 48)], name='Tatlong Bituin', route='BAGONG BAYAN - TERMINAL', via='via RIZAL AVE', back='INGAT KA', sub='MJ', ink=(255, 255, 255))]
def jeep(i, L):
    im = Image.new('RGB', (2048 * K, 1024 * K), L['base']); d = ImageDraw.Draw(im); px = 2048 * K / 6.9; py = 512 * K / 1.92; X = lambda z: (z + 3.45) * px; Y = lambda y: (2.12 - y) * py; c = L['c']
    # side: sweeping stripes from the nose to the tail, name, picture, scallops, route board
    for k, (y0, amp, w) in enumerate(((.64, .06, .22), (.80, .09, .15), (.56, .03, .08), (1.08, -.02, .05))): ribbon(d, [(X(-3.0 + 6.1 * t), Y(y0 + amp * math.sin(t * 5.2 + k * .5) + .14 * max(0, t - .62) * (1 if k < 2 else -1))) for t in np.linspace(0, 1, 70)], w * py + 14, (245, 243, 236) if c[k % 3] != (245, 243, 236) else (30, 30, 34)); ribbon(d, [(X(-3.0 + 6.1 * t), Y(y0 + amp * math.sin(t * 5.2 + k * .5) + .14 * max(0, t - .62) * (1 if k < 2 else -1))) for t in np.linspace(0, 1, 70)], w * py, c[k % 3])
    fit(d, (X(-1.18), Y(1.13), X(.02), Y(.95)), L['name'], 'Lobster-Regular' if os.path.exists(F + 'Lobster-Regular.ttf') else SCRIPT, L['ink'], (250, 248, 240) if i != 2 else (20, 40, 90), 6); scene(im, int(X(.18)), int(Y(1.12)), int(.92 * px), int(.50 * py), i); d = ImageDraw.Draw(im)
    [star(d, X(2.52 + .17 * q), Y(1.03), .05 * py, c[q % 3]) for q in range(3)]; fit(d, (X(2.50), Y(.92), X(3.02), Y(.72)), L['sub'], BOLD, L['ink'], (250, 248, 240) if i != 2 else (20, 40, 90), 5); [star(d, X(-2.75 + .30 * q), Y(1.10), .035 * py, c[q % 3]) for q in range(5)]
    d.rectangle((0, Y(1.93), X(3.45), Y(1.69)), fill=c[0] if i else (30, 62, 140)); [d.polygon([(X(-1.52 + q * .12), Y(1.715)), (X(-1.46 + q * .12), Y(1.75)), (X(-1.40 + q * .12), Y(1.715))], fill=c[2] if i else (240, 200, 60)) for q in range(39)]
    ink = (28, 28, 30) if i and .3 * c[0][0] + .6 * c[0][1] + .1 * c[0][2] > 150 else (250, 246, 230); fit(d, (X(-1.35), Y(1.885), X(.75), Y(1.765)), L['route'], BOLD, ink); fit(d, (X(1.0), Y(1.88), X(2.9), Y(1.77)), L['via'], BOLD, (150, 20, 24) if i == 1 else (250, 214, 60) if i == 0 else (24, 50, 110))
    # back
    U = 512 * K / 1.9; x0 = 0; y0 = 512 * K; Xb = lambda x: x0 + (x + .95) * U; Yb = lambda y: y0 + (2.12 - y) * py; ph = lambda a, b: a * (1 - b)
    for s in (-1, 1): [ribbon(d, [(Xb(s * (.34 + .56 * t)), Yb(.60 + .14 * k + .12 * math.sin(t * 3 + k))) for t in np.linspace(0, 1, 30)], .12 * py, c[k % 3]) for k in range(3)]; fit(d, (Xb(s * .52 - .14), Yb(.92), Xb(s * .52 + .14), Yb(.80)), L['sub'] if s < 0 else ['12', '27', '08'][i], BOLD, L['ink'], (250, 248, 240) if i != 2 else (20, 40, 90), 4)
    d.rectangle((Xb(-.95), Yb(2.12), Xb(.95), Yb(1.70)), fill=c[0] if i else (30, 62, 140)); fit(d, (Xb(-.72), Yb(1.985), Xb(.72), Yb(1.86)), L['back'], BOLD, ink, None); fit(d, (Xb(-.60), Yb(1.835), Xb(.60), Yb(1.755)), L['route'], BOLD, (150, 20, 24) if i == 1 else (250, 214, 60) if i == 0 else (24, 50, 110)); [star(d, Xb(q), Yb(1.92), .045 * py, c[2]) for q in (-.82, .82)]
    # front (seen from ahead)
    x0 = 512 * K; d.rectangle((x0, y0, x0 + 512 * K, y0 + 512 * K), fill=L['base']); d.rectangle((Xb(-.95), Yb(2.12), Xb(.95), Yb(1.70)), fill=(238, 196, 40) if i != 1 else (245, 243, 236)); fit(d, (Xb(-.72), Yb(2.0), Xb(.72), Yb(1.86)), L['route'], BOLD, (150, 20, 24)); fit(d, (Xb(-.55), Yb(1.835), Xb(.55), Yb(1.755)), L['via'], BOLD, (24, 50, 120))
    # top: plain with two long stripes
    x0 = 1024 * K; [d.rectangle((Xb(q - .03), y0, Xb(q + .03), y0 + 512 * K), fill=c[0]) for q in (-.42, .42)]; d.rectangle((Xb(-.95), y0, Xb(-.62), y0 + 512 * K), fill=L['base'])
    im = im.resize((2048, 1024), Image.LANCZOS); a = np.asarray(im).astype(np.float32) # sun-bleached, a little rust and running dirt
    n = lambda s, seed: np.asarray(Image.fromarray((np.random.default_rng(seed).random((max(2, 1024 // s[1]), max(2, 2048 // s[0]))) * 255).astype(np.uint8)).resize((2048, 1024), Image.BICUBIC)).astype(np.float32) / 255
    g = (n((90, 90), 1 + i) * .5 + n((22, 22), 2) * .3 + n((6, 6), 3) * .2)[..., None]; st = (n((5, 160), 4 + i) * n((60, 60), 5))[..., None]; a = a * (.90 + .16 * g); a = a * (1 - .30 * np.clip(st - .42, 0, 1) * 2) + np.array([92, 80, 64]) * .18 * np.clip(st - .42, 0, 1) * 2; r = (np.clip(n((14, 14), 7 + i) * n((70, 70), 8) - .66, 0, 1) * 5).clip(0, .55)[..., None]; a = a * (1 - r) + np.array([112, 62, 34]) * r
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(O + 'jeep%d.webp' % i, quality=80, method=6); print('jeep%d' % i, os.path.getsize(O + 'jeep%d.webp' % i) >> 10, 'KB')
R = random.Random(2); names = sorted(os.listdir(F)); pickf = lambda *k: next(n[:-4] for w in k for n in names if w in n.lower()); SCRIPT, BOLD = pickf('lobster', 'pacifico', 'yellowtail', 'oleo'), pickf('anton', 'bebas', 'oswald', 'archivo', 'black')
print(SCRIPT, BOLD)
[jeep(i, L) for i, L in enumerate(LIV)]
# ---- clothes: 8 people, each 512 x 256: body 256, head 128, hair 128 below the head; spare 128 x 256 at the right
VAR = [('m1', (.0, .02, .80)), ('m1', (.985, .72, .62)), ('m1', (.38, .45, .55)), ('m4', None), ('f1', None), ('f1', (.13, .62, .95)), ('f2', (.52, .35, .55)), ('m1', (.62, .25, .22))]
import colorsys
hsv = lambda a: np.asarray(Image.fromarray(a.astype(np.uint8)).convert('HSV')).astype(np.float32) / 255
def clothes(who, tint):
    ims = [Image.open(W + f'folk_{who}_{k}.png').convert('RGBA') for k in range(3 if who != 'm4' else 2)]; out = []
    for k, im in enumerate(ims):
        a = np.asarray(im).astype(np.float32); c = a[..., :3]; h = hsv(c); H, S, V = h[..., 0], h[..., 1], h[..., 2]; yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]] / a.shape[0]; skin = ((H < .10) & (S > .22) & (S < .72) & (V > .42))
        if k == 0 and tint: # the shirt or jacket
            m = {'m1': (H > .5) & (H < .68) & (S > .1) & (V > .38), 'f1': (yy < .72) & ((H < .05) | (H > .9)) & (V > .4) & ~((yy < .28) & ((xx < .30) | (xx > .70))), 'f2': (yy < .52) & (S < .45) & (V < .66) & ~((yy < .29) & ((xx < .28) | (xx > .72)))}[who]; skin &= ~m; lum = V / np.median(V[m]); rgb = np.array(colorsys.hsv_to_rgb(*tint)) * 255; c = np.where(m[..., None], (rgb * lum[..., None]).clip(0, 255), c)
        if k == 0 and who == 'f1' and not tint: skin &= (yy < .28) & ((xx < .30) | (xx > .70))
        c = np.where(skin[..., None], c * np.array([.80, .70, .64]), c)
        if k: dark = (V < .50) & (S > .1) | (k == 2); c = np.where(dark[..., None], c * .38 + 4, c)
        out.append(Image.fromarray(np.concatenate([c, a[..., 3:]], 2).clip(0, 255).astype(np.uint8), 'RGBA'))
    return out
A = Image.new('RGBA', (1024, 1024), (60, 52, 46, 0))
for i, (who, tint) in enumerate(VAR):
    x, y = (i % 2) * 512, (i // 2) * 256; q = clothes(who, tint); A.paste(q[0].resize((256, 256), Image.LANCZOS), (x, y)); A.paste(q[1].resize((128, 128), Image.LANCZOS), (x + 256, y)); len(q) > 2 and A.paste(q[2].resize((128, 128), Image.LANCZOS), (x + 256, y + 128))
a = np.array(A); solid = a[..., 3] > 0; body = np.zeros(solid.shape, bool)
for i in range(8): x, y = (i % 2) * 512, (i // 2) * 256; body[y:y + 256, x:x + 256] = 1; body[y:y + 128, x + 256:x + 384] = 1
a[..., 3] = np.where(body, 255, a[..., 3]); Image.fromarray(a).save(O + 'folk.webp', quality=80, method=6, exact=True); Image.fromarray(a).convert('RGB').save(W + 'folk.jpg'); print('folk', os.path.getsize(O + 'folk.webp') >> 10, 'KB')
