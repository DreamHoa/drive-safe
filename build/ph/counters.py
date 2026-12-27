"""Turns the three plain coloured blocks in the shops of site/img/ph/city.webp into glass counters with goods. Run once: python3 build/ph/counters.py"""
import random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
F = 'site/img/ph/city.webp'; im = Image.open(F).convert('RGBA'); a = np.asarray(im).astype(int); random.seed(4)
def spread(x, y): # the block of one colour around a point
    c = a[y, x, :3]; ok = lambda p, q: abs(a[q, p, :3] - c).max() < 26; x0 = x1 = x; y0 = y1 = y
    while ok(x0 - 1, y): x0 -= 1
    while ok(x1 + 1, y): x1 += 1
    while ok(x, y0 - 1): y0 -= 1
    while ok(x, y1 + 1): y1 += 1
    return x0, y0, x1 + 1, y1 + 1, tuple(int(v) for v in c)
for px, py in ((1100, 2450), (1240, 2470), (1420, 2495)):
    x0, y0, x1, y1, c = spread(px, py); w, h = x1 - x0, y1 - y0; S = 4; q = Image.new('RGB', (w * S, h * S), c); d = ImageDraw.Draw(q); W, H = q.size; u = H / 100
    d.rectangle([0, 0, W, 5 * u], fill=(206, 208, 206)); d.rectangle([2 * u, 6 * u, W - 2 * u, 66 * u], fill=(34, 38, 40))
    for s in range(3):
        y = (24 + s * 20) * u; x = 5 * u
        while x < W - 9 * u: ww = random.uniform(3, 8) * u; hh = random.uniform(8, 15) * u; k = random.choice([(196, 60, 44), (222, 190, 70), (70, 130, 80), (60, 96, 150), (214, 206, 190), (150, 80, 50), (180, 176, 170)]); d.rectangle([x, y - hh, x + ww, y], fill=tuple(int(v * random.uniform(.55, .95)) for v in k)); d.rectangle([x, y - hh * .6, x + ww, y - hh * .35], fill=(214, 210, 200)) if random.random() < .5 else None; x += ww + random.uniform(.6, 2) * u
        d.rectangle([2 * u, y, W - 2 * u, y + 1.6 * u], fill=(150, 154, 154))
    g = Image.new('L', q.size); e = ImageDraw.Draw(g); e.polygon([(W * .1, 6 * u), (W * .3, 6 * u), (W * .12, 66 * u), (0, 66 * u)], fill=46); e.polygon([(W * .62, 6 * u), (W * .7, 6 * u), (W * .5, 66 * u), (W * .42, 66 * u)], fill=30); q.paste((210, 226, 230), (0, 0), g.filter(ImageFilter.GaussianBlur(3)))
    d.rectangle([0, 66 * u, W, 69 * u], fill=(190, 192, 190)); d.rectangle([0, 94 * u, W, H], fill=(48, 46, 44)); d.rectangle([W * .06, 74 * u, W * .94, 77 * u], fill=(226, 222, 212)); [d.rectangle([W * t - 1.2 * u, 6 * u, W * t + 1.2 * u, 66 * u], fill=(176, 180, 180)) for t in (.0, .34, .67, 1.0)]
    r = np.asarray(q.resize((w, h), Image.LANCZOS)).astype(np.float32); n = np.asarray(Image.effect_noise((w, h), 24)).astype(np.float32)[..., None] / 128; yy = np.linspace(1, .72, h)[:, None, None]; im.paste(Image.fromarray(np.clip(r * (.75 + .25 * n) * yy, 0, 255).astype(np.uint8)), (x0, y0), None); print((x0, y0, x1, y1), c)
B = np.asarray(im).copy(); B[..., 3] = a[..., 3]; Image.fromarray(B).save(F, quality=84, alpha_quality=90, method=6, exact=True)
