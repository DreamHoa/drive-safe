# Paints the two sign atlases: shop boards, tarpaulins and billboards; road signs. All names are made up.
#   python signs.py <fonts folder> <site/img/ph>      fonts: Google Fonts (OFL)
import sys, json, random, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F, OUT = sys.argv[1] + '/', sys.argv[2] + '/'; R = random.Random(5); rects = {}
FN = dict(anton='Anton-Regular', pac='Pacifico-Regular', slab='AlfaSlabOne-Regular', lob='Lobster-Regular', arch='ArchivoBlack-Regular', bang='Bangers-Regular', road='Overpass', osw='Oswald', bev='Bevan-Regular', pay='PaytoneOne-Regular', rus='RussoOne-Regular')
def font(n, s):
    f = ImageFont.truetype(F + FN[n] + '.ttf', int(s))
    if n == 'road': f.set_variation_by_axes([800])
    if n == 'osw': f.set_variation_by_axes([600])
    return f
def text(d, t, box, fn, col, align='c', stroke=0, sc=None, k=1.0):
    x0, y0, x1, y1 = box; s = (y1 - y0) * 1.25 * k; f = font(fn, s)
    while True:
        b = d.textbbox((0, 0), t, font=f, stroke_width=stroke)
        if (b[2] - b[0] <= x1 - x0 and b[3] - b[1] <= y1 - y0) or s < 6: break
        s *= .94; f = font(fn, s)
    w, h = b[2] - b[0], b[3] - b[1]; x = x0 if align == 'l' else x1 - w if align == 'r' else (x0 + x1 - w) / 2; d.text((x - b[0], (y0 + y1 - h) / 2 - b[1]), t, font=f, fill=col, stroke_width=stroke, stroke_fill=sc)
def grad(w, h, a, b, ver=1):
    t = np.linspace(0, 1, h if ver else w)[:, None]; c = np.array(a) * (1 - t) + np.array(b) * t; c = c[:, None, :].repeat(w, 1) if ver else c[None].repeat(h, 0); return Image.fromarray(c.astype(np.uint8))
def noise(w, h, n, st=1): s = np.random.RandomState(R.randrange(9999)).rand(max(2, n // st), n); return np.asarray(Image.fromarray((s * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255
def wear(im, k=.5, rust=.3, fade=.12):
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w, _ = a.shape; g = a.mean(2, keepdims=True); a = a * (1 - fade) + (g * .5 + 105) * fade; n = noise(w, h, 9) * .6 + noise(w, h, 40) * .4; a *= (1 - .28 * k * np.clip((n - .35) * 2, 0, 1))[..., None]
    st = noise(w, h, max(12, w // 9), 14); y = np.linspace(1, 0, h)[:, None]; a *= (1 - .5 * k * np.clip((st - .55) * 2.6, 0, 1) * (.35 + .65 * y))[..., None]
    e = np.minimum(np.minimum(np.arange(w)[None], w - 1 - np.arange(w)[None]) * np.ones((h, 1)), np.minimum(np.arange(h)[:, None], h - 1 - np.arange(h)[:, None]) * np.ones((1, w))); r = np.clip(1 - e / 9 + (noise(w, h, 60) - .5) * 1.8, 0, 1) * (noise(w, h, 14) > .5) * rust; a = a * (1 - r[..., None]) + np.array([96, 52, 26]) * r[..., None]; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
C = lambda h: ((h >> 16) & 255, (h >> 8) & 255, h & 255)
class Atlas:
    def __init__(s, n, W, H): s.n, s.im, s.x, s.y, s.rh = n, Image.new('RGB', (W, H), (120, 120, 118)), 0, 0, 0; s.W, s.H = W, H; s.todo = []
    def add(s, name, im): s.todo.append((name, im))
    def finish(s): [s.place(*t) for t in sorted(s.todo, key=lambda t: (-t[1].size[1], -t[1].size[0]))]; print(s.n, 'filled to', s.y + s.rh, 'of', s.H)
    def place(s, name, im):
        w, h = im.size; p = 3
        if s.x + w + 2 * p > s.W: s.x = 0; s.y += s.rh; s.rh = 0
        assert s.y + h + 2 * p <= s.H, (name, s.y, h); big = Image.fromarray(np.pad(np.asarray(im), ((p, p), (p, p), (0, 0)), 'edge')); s.im.paste(big, (s.x, s.y)); x, y = s.x + p, s.y + p; rects[name] = [s.n, x / s.W, 1 - (y + h) / s.H, (x + w) / s.W, 1 - y / s.H, w / h]; s.x += w + 2 * p; s.rh = max(s.rh, h + 2 * p)
A = Atlas('shop', 2048, 2048)
def deco(im, kind, c2):
    d = ImageDraw.Draw(im); w, h = im.size
    if kind == 'bar': d.rectangle((0, h * .78, w, h), fill=c2)
    if kind == 'side': d.polygon(((0, 0), (h * 1.1, 0), (h * .8, h), (0, h)), fill=c2)
    if kind == 'box': d.rectangle((5, 5, w - 6, h - 6), outline=c2, width=5)
    if kind == 'sun':
        for i in range(24): a = i * math.pi / 12; d.polygon(((h * .7, h * .5), (h * .7 + 3 * w * math.cos(a), h * .5 + 3 * w * math.sin(a)), (h * .7 + 3 * w * math.cos(a + .13), h * .5 + 3 * w * math.sin(a + .13))), fill=c2)
    if kind == 'half': d.rectangle((0, 0, w * .34, h), fill=c2)
    return d
BIG = [('SAN ROQUE BAKERY', 'Hot Pan de Sal · Cakes · Ensaymada', 'lob', 0xb3221c, 0xffe9b0, 'bar', 0xe7b52c), ('JR & SONS HARDWARE', 'Cement · Plumbing · Paints · Electrical', 'anton', 0xf0c419, 0x1b2a6b, 'bar', 0x1b2a6b), ('BOTIKA SAN RAFAEL', 'Generics & Branded Medicines', 'arch', 0xf4f4ee, 0x0d7a43, 'side', 0x0d7a43), ('LUCKY STAR PAWNSHOP', 'Sangla · Remittance · Bills Payment', 'slab', 0x1d3f94, 0xffd93b, 'box', 0xffd93b), ('TAPSIHAN SA KANTO', 'Tapsilog · Lomi · Lugaw  OPEN 24 HRS', 'bang', 0xe35a1c, 0xffffff, 'sun', 0xf07d2a), ('3M\'s GEN. MERCHANDISE', 'Wholesale & Retail · Rice · Eggs · Feeds', 'osw', 0x1f7a4d, 0xffffff, 'bar', 0xf2c21a),
    ('E.R. MOTOR PARTS', 'Tires · Oil · Accessories · Vulcanizing', 'rus', 0x181a1e, 0xf3f3f3, 'half', 0xc62020), ('GOLDEN BOWL PANCIT HOUSE', 'Dine-in · Take-out · Party Trays', 'pay', 0x9f1c1c, 0xffcf3f, 'box', 0xffcf3f), ('MABUHAY DEPARTMENT STORE', 'Everything Below ₱199', 'slab', 0xf6f3ea, 0xc21f2b, 'bar', 0xc21f2b), ('SUPER MURA GROCERY', 'Bukas Araw-Araw', 'pay', 0xffd21f, 0xc81f22, 'side', 0xc81f22), ('DE LUNA COPY CENTER', 'Print · Xerox · ID Picture · Laminate', 'anton', 0x1b87b8, 0xffffff, 'bar', 0xffffff), ('ST. JUDE DENTAL CLINIC', '2nd Floor · Walk-in Welcome', 'osw', 0xeaf3f5, 0x20629a, 'half', 0x9ecbdc)]
BIG = [(a.replace("3M's", "JLM"), *r) for a, *r in BIG]
for i, (t, s, f, bg, fg, k, c2) in enumerate(BIG):
    w, h = 506, 104; im = grad(w, h, [min(255, c * 1.06) for c in C(bg)], [c * .9 for c in C(bg)]); d = deco(im, k, C(c2)); x0 = {'side': h * 1.15, 'half': w * .36}.get(k, 14); text(d, t, (x0, 6, w - 12, 72 if k != 'bar' else 74), f, C(fg)); lum = sum(C(c2)) > 380; text(d, s, (x0, 80, w - 14, 100), 'osw', (25, 25, 30) if k == 'bar' and lum else (245, 245, 240) if k == 'bar' else C(fg)); 
    if k == 'side': d.rectangle((26, 40, 74, 58), fill=(250, 250, 250)); d.rectangle((41, 25, 59, 73), fill=(250, 250, 250))
    if k == 'half': d.ellipse((50, 14, 124, 88), outline=(240, 240, 240), width=13)
    A.add('big%d' % i, wear(im, .55, .35))
SMALL = [('ALING NENA STORE', 'pac', 0xc8241f, 0xffffff), ('PISO WIFI · E-LOAD', 'arch', 0x2458b8, 0xffe14a), ('VULCANIZING', 'anton', 0xf2f2ec, 0xc01a1a), ('MARISSA\'S SALON', 'lob', 0xd8578c, 0xffffff), ('WATER REFILLING STATION', 'osw', 0x1f93cc, 0xffffff), ('LECHON MANOK', 'bang', 0xe9b417, 0xa81f14), ('UKAY-UKAY', 'pay', 0x7c3a96, 0xffe35c), ('CARINDERIA NI ATE BABY', 'pac', 0x2c7d46, 0xfff4cf), ('COMPUTER SHOP P15/HR', 'rus', 0x15171c, 0x5ee06a), ('LABADA LAUNDRY', 'pay', 0xeef4f6, 0x2f6fc0), ('RICE RETAILER P45', 'arch', 0xf4d03a, 0x1d5b2e), ('TAILORING & REPAIR', 'slab', 0xf1ead8, 0x4b2f22), ('BIGASAN / BIGAS', 'anton', 0x28663a, 0xf7e27a), ('ICE FOR SALE', 'bang', 0xf0f6fa, 0x2169b5), ('FRESH BUKO JUICE', 'lob', 0x51a13c, 0xffffff), ('MEDICAL SUPPLIES', 'osw', 0xffffff, 0xb01f28)]
for i, (t, f, bg, fg) in enumerate(SMALL):
    w, h = 335, 82; im = grad(w, h, C(bg), [c * .88 for c in C(bg)]); d = ImageDraw.Draw(im); 
    if i % 3 == 0: d.rectangle((3, 3, w - 4, h - 4), outline=C(fg), width=3)
    text(d, t, (12, 12, w - 12, h - 14), f, C(fg)); A.add('small%d' % i, wear(im, .6, .4))
for i, (t, bg, fg) in enumerate((('HOTEL', 0xb01e23, 0xffffff), ('OPTICAL', 0xf4f4ef, 0x1f4fa0), ('BILLIARDS', 0x0f5c3a, 0xffe05a), ('DENTIST', 0xe9f0f2, 0xb1232a))):
    w, h = 98, 420; im = Image.new('RGB', (w, h), C(bg)); d = ImageDraw.Draw(im); d.rectangle((4, 4, w - 5, h - 5), outline=C(fg), width=3); n = len(t); s = (h - 24) / n
    for j, c in enumerate(t): text(d, c, (18, 14 + j * s, w - 18, 10 + (j + 1) * s), 'arch', C(fg))
    A.add('blade%d' % i, wear(im, .5, .3))
def photo(w, h, a, b): # abstract soft shapes in place of a picture
    im = grad(w, h, C(a), C(b)); d = ImageDraw.Draw(im, 'RGBA')
    for q in range(7): x, y, r = R.randrange(w), R.randrange(h), R.randrange(h // 5, h // 2); d.ellipse((x - r, y - r, x + r, y + r), fill=(*C(R.choice([a, b, 0xffffff])), 46))
    return im.filter(ImageFilter.GaussianBlur(3))
def person(d, x, y, s, shirt): d.ellipse((x - s * .17, y - s * .55, x + s * .17, y - s * .12), fill=(176, 124, 92)); d.pieslice((x - s * .19, y - s * .6, x + s * .19, y - s * .1), 180, 360, fill=(28, 22, 20)); d.pieslice((x - s * .42, y - s * .14, x + s * .42, y + s * .75), 180, 360, fill=shirt)
def tarp(n, a, b, lines, who=0, w=330, h=206):
    im = photo(w, h, a, b); d = ImageDraw.Draw(im)
    if who: [person(d, w * (.14 + .72 * i / max(1, who - 1)) if who > 1 else w * .82, h * .72, h * .55, C(R.choice([0xffffff, 0x2b5fb0, 0xd8b52c]))) for i in range(who)]
    y = h * .06
    for t, k, f, c in lines: text(d, t, (12, y, w - 12 if who != 1 else w * .66, y + h * k), f, C(c), stroke=2, sc=(20, 25, 40) if sum(C(c)) > 400 else (250, 250, 245)); y += h * k + 5
    A.add('tarp%d' % n, wear(im, .45, 0, .2))
tarp(0, 0x1f7fc4, 0x8fd0ee, (('HAPPY FIESTA!', .26, 'bang', 0xffe53b), ('Brgy. San Isidro', .16, 'lob', 0xffffff), ('Mabuhay po kayo!', .13, 'osw', 0xffffff)), 3)
tarp(1, 0xf3f1ea, 0xd9d6ca, (('FOR RENT', .34, 'anton', 0xc01818), ('2nd Floor · 45 sqm', .16, 'osw', 0x1c1c20), ('Inquire inside', .18, 'pac', 0x1c3f8c)))
tarp(2, 0xf5cf24, 0xe39a14, (('LOAD NA DITO', .3, 'arch', 0xb61c1c), ('All Networks', .18, 'pay', 0x1b3f8a), ('Load · Bills · Games', .12, 'osw', 0x1c1c20)))
tarp(3, 0x9c1f27, 0xd9553a, (('PALUTO', .3, 'slab', 0xffe45c), ('Inihaw na Liempo', .18, 'lob', 0xffffff), ('₱99 with rice', .18, 'bang', 0xffffff)), 0)
tarp(4, 0x2f8b57, 0xbfe08a, (('CONGRATULATIONS!', .17, 'pay', 0xffffff), ('Batch 2026 Passers', .13, 'osw', 0xfff2a0)), 4)
tarp(5, 0x243c86, 0x5a88d0, (('ENROLL NOW!', .26, 'arch', 0xffe14a), ('Technical School', .15, 'osw', 0xffffff), ('Welding · Driving NC II', .12, 'osw', 0xffffff)), 1)
def board(n, a, b, head, sub, f, c, who=0, w=506, h=316):
    im = photo(w, h, a, b); d = ImageDraw.Draw(im)
    if who: person(d, w * .78, h * .72, h * .8, C(who))
    text(d, head, (22, h * .16, w * (.62 if who else .95), h * .55), f, C(c)); text(d, sub, (24, h * .64, w * (.58 if who else .9), h * .78), 'osw', C(c)); d.rectangle((0, h * .9, w, h), fill=C(c)); text(d, 'sample outdoor media · 0900-000-0000', (30, h * .915, w - 30, h * .985), 'osw', C(a)); A.add('board%d' % n, wear(im, .35, 0, .12))
board(0, 0x0d6f86, 0x3cc2b4, 'SARAP!', 'Bagong timpla, panalo sa lasa', 'pay', 0xffffff, 0xe8443a)
board(1, 0xf0b51c, 0xf7dd62, 'AD SPACE', 'AVAILABLE · 12 m x 18 m', 'anton', 0x9c1616)
board(2, 0x2a2350, 0x8a3f86, 'BAHAY MO, TUNAY NA IYO', 'House & lot near Metro Manila', 'osw', 0xfff0d2, 0xd8b04a)
board(3, 0xe9ece8, 0x9fc6de, 'Biyaheng Ligtas', 'Seatbelt muna bago alis', 'lob', 0x1f4f98)
for i, (bg, fg, t, s) in enumerate(((0x2a62a8, 0xf1efe6, 'LAPID PAINTS', 'Matibay · Mura'), (0xb5402c, 0xf4e6c6, 'KAPE BARAKO', 'Ang almusal ng bayan'))): im = Image.new('RGB', (506, 260), C(bg)); d = ImageDraw.Draw(im); d.rectangle((14, 14, 492, 246), outline=C(fg), width=6); text(d, t, (36, 40, 470, 150), 'slab', C(fg)); text(d, s, (60, 172, 446, 218), 'pac', C(fg)); A.add('mural%d' % i, wear(im, 1.1, 0, .35))
for i, (bg, fg, t) in enumerate(((0xf5f3ec, 0xb51f1f, 'MALIGAYANG PAGDATING'), (0x1f5fae, 0xffffff, 'BARANGAY SAN ROQUE'), (0xf2f2ea, 0x1f4f98, 'WAITING SHED'), (0xf0efe6, 0x8c2a1c, 'BAWAL TUMAWID DITO'))): im = Image.new('RGB', (506, 72), C(bg)); d = ImageDraw.Draw(im); text(d, t, (16, 12, 490, 60), 'arch', C(fg)); A.add('name%d' % i, wear(im, .6, .15))
A.finish(); A.im.save(OUT + 'shop.webp', quality=82, method=6)
# ---- road signs
A = Atlas('road', 1024, 1024); G = (0, 106, 77); WHT = (240, 243, 240); RED = (190, 22, 30)
def panel(w, h, bg, rows, name, bord=WHT):
    q = 2; im = Image.new('RGB', (w * q, h * q), bg); d = ImageDraw.Draw(im); d.rounded_rectangle((7 * q, 7 * q, (w - 8) * q, (h - 8) * q), 16 * q, outline=bord, width=5 * q)
    for t, x0, y0, x1, y1, a, *c in rows:
        if t in '↑↗→': arrow(d, ((x0 + x1) / 2 * w * q, (y0 + y1) / 2 * h * q), (y1 - y0) * h * q, {'↑': 0, '↗': 45, '→': 90}[t], c[0] if c else WHT)
        elif t == '#': d.rounded_rectangle((x0 * w * q, y0 * h * q, x1 * w * q, y1 * h * q), 8 * q, fill=c[0])
        else: text(d, t, (x0 * w * q, y0 * h * q, x1 * w * q, y1 * h * q), 'road', c[0] if c else WHT, a)
    A.add(name, wear(im.resize((w, h), Image.LANCZOS), .18, 0, .04))
def arrow(d, c, s, a, col):
    a = math.radians(a); P = [(-.09, .5), (.09, .5), (.09, -.12), (.3, .08), (.3, -.14), (0, -.5), (-.3, -.14), (-.3, .08), (-.09, -.12)]; d.polygon([(c[0] + s * (x * math.cos(a) - y * math.sin(a)), c[1] + s * (x * math.sin(a) + y * math.cos(a))) for x, y in P], fill=col)
panel(504, 300, G, (('EXIT', .06, .08, .2, .2, 'l'), ('#', .22, .07, .36, .21, 'c', (235, 190, 40)), ('26', .24, .085, .34, .195, 'c', (20, 20, 20)), ('San Isidro', .06, .3, .75, .52, 'l'), ('Santa Cruz', .06, .6, .75, .82, 'l'), ('1 km', .72, .08, .94, .22, 'r'), ('↗', .8, .4, .95, .78, 'c')), 'exit')
panel(504, 252, G, (('NORTH', .32, .1, .68, .27, 'c'), ('Poblacion', .1, .36, .9, .62, 'c'), ('↑', .2, .68, .3, .92, 'c'), ('↑', .7, .68, .8, .92, 'c')), 'ahead')
panel(400, 250, G, (('SAN MIGUEL', .07, .1, .66, .3, 'l'), ('7 km', .7, .1, .94, .3, 'r'), ('STA. LUCIA', .07, .4, .66, .6, 'l'), ('18 km', .7, .4, .94, .6, 'r'), ('POBLACION', .07, .7, .66, .9, 'l'), ('31 km', .7, .7, .94, .9, 'r')), 'dist')
panel(330, 200, G, (('CAUTION', .1, .12, .9, .42, 'c'), ('ACCIDENT PRONE AREA', .07, .52, .93, .82, 'c')), 'caution')
panel(248, 200, (24, 74, 156), (('LOADING &', .1, .12, .9, .36, 'c'), ('UNLOADING', .1, .4, .9, .64, 'c'), ('ZONE', .3, .68, .7, .9, 'c')), 'loading')
def tri(name, draw):
    q = 4; s = 124; im = Image.new('RGB', (s * q, s * q), (125, 128, 126)); d = ImageDraw.Draw(im); d.polygon(((s * q / 2, 0), (s * q, s * q * .89), (0, s * q * .89)), fill=RED); d.polygon(((s * q / 2, s * q * .15), (s * q * .87, s * q * .815), (s * q * .13, s * q * .815)), fill=WHT); draw(d, s * q); A.add(name, wear(im.resize((s, s), Image.LANCZOS), .2, 0, .06))
K = (18, 18, 20)
def curve(d, s): p = [(.44, .76), (.44, .62), (.47, .52), (.55, .45), (.58, .38)]; d.line([(x * s, y * s) for x, y in p], fill=K, width=int(s * .065), joint='curve'); d.polygon([(x * s, y * s) for x, y in ((.6, .27), (.67, .42), (.5, .39))], fill=K)
def kids(d, s):
    for x, k in ((.43, 1), (.57, .85)): d.ellipse(((x - .035) * s, (.74 - .36 * k) * s, (x + .035) * s, (.81 - .36 * k) * s), fill=K); d.line([(x * s, (.8 - .34 * k) * s), (x * s, .64 * s), ((x - .05) * s, .77 * s)], fill=K, width=int(s * .04)); d.line([(x * s, .63 * s), ((x + .05) * s, .77 * s)], fill=K, width=int(s * .035)); d.line([((x - .06) * s, .58 * s), ((x + .06) * s, .54 * s)], fill=K, width=int(s * .03))
def cross(d, s): d.rectangle((.47 * s, .33 * s, .53 * s, .77 * s), fill=K); d.rectangle((.34 * s, .56 * s, .66 * s, .62 * s), fill=K)
def excl(d, s): d.polygon([(x * s, y * s) for x, y in ((.46, .33), (.54, .33), (.525, .62), (.475, .62))], fill=K); d.ellipse((.462 * s, .67 * s, .538 * s, .75 * s), fill=K)
def carabao(d, s): d.ellipse((.36 * s, .5 * s, .62 * s, .66 * s), fill=K); [d.rectangle((x * s, .6 * s, (x + .03) * s, .75 * s), fill=K) for x in (.38, .43, .54, .585)]; d.ellipse((.59 * s, .5 * s, .69 * s, .6 * s), fill=K); d.arc((.57 * s, .4 * s, .71 * s, .54 * s), 20, 200, fill=K, width=int(s * .02))
for n, f in (('w_curve', curve), ('w_kids', kids), ('w_cross', cross), ('w_excl', excl), ('w_cow', carabao)): tri(n, f)
def disc(name, n):
    q = 4; s = 124; im = Image.new('RGB', (s * q, s * q), RED); d = ImageDraw.Draw(im); m = s * q; d.ellipse((m * .12, m * .12, m * .88, m * .88), fill=WHT); text(d, n, (m * .22, m * .32, m * .78, m * .68), 'road', K); A.add(name, wear(im.resize((s, s), Image.LANCZOS), .15, 0, .04))
for v in ('100', '80', '60', '40'): disc('v' + v, v)
im = Image.new('RGB', (100, 124), WHT); d = ImageDraw.Draw(im); [d.polygon(((x, 0), (x + 30, 0), (x + 58, 62), (x + 30, 124), (x, 124), (x + 28, 62)), fill=RED) for x in (10,)]; A.add('chev', wear(im, .2, 0))
im = Image.new('RGB', (60, 180), (232, 178, 20)); d = ImageDraw.Draw(im); [d.polygon(((0, y), (60, y + 60), (60, y + 90), (0, y + 30)), fill=K) for y in range(-120, 220, 60)]; A.add('hazard', wear(im, .4, .1))
for i, t in enumerate(('Mabini St.', 'Rosal St.', 'San Pablo St.', 'Narra St.')): im = Image.new('RGB', (250, 60), (0, 98, 72)); d = ImageDraw.Draw(im); d.rectangle((3, 3, 246, 56), outline=WHT, width=2); text(d, t, (12, 10, 238, 50), 'road', WHT); A.add('street%d' % i, wear(im, .3, .1))
im = Image.new('RGB', (150, 200), (24, 74, 156)); d = ImageDraw.Draw(im); d.rectangle((14, 14, 136, 120), fill=WHT); d.rounded_rectangle((30, 40, 120, 88), 8, fill=K); d.rectangle((38, 48, 112, 66), fill=WHT); [d.ellipse((x, 80, x + 18, 98), fill=K) for x in (38, 92)]; text(d, 'JEEPNEY', (12, 128, 138, 156), 'road', WHT); text(d, 'STOP', (30, 162, 120, 190), 'road', WHT); A.add('jeep', wear(im, .25, .1))
im = Image.new('RGB', (150, 150), WHT); d = ImageDraw.Draw(im); d.ellipse((6, 6, 143, 143), outline=RED, width=16); text(d, 'P', (45, 36, 105, 114), 'road', K); d.line((32, 32, 118, 118), fill=RED, width=14); A.add('nopark', wear(im, .25, .1))
im = Image.new('RGB', (90, 110), (238, 214, 60)); d = ImageDraw.Draw(im); d.rectangle((0, 30, 90, 110), fill=WHT); text(d, 'KM', (15, 4, 75, 28), 'road', K); text(d, '84', (12, 40, 78, 98), 'road', K); A.add('km', wear(im, .6, .1))
panel(248, 160, WHT, (('KEEP RIGHT', .08, .14, .92, .42, 'c', K), ('OVERTAKE LEFT', .08, .55, .92, .83, 'c', K)), 'keep', K)
A.finish(); A.im.save(OUT + 'road.webp', quality=86, method=6); json.dump({k: [v[0], *[round(q, 5) for q in v[1:]]] for k, v in rects.items()}, open(OUT + 'signs.json', 'w'))
