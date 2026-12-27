"""Finer foliage from the same leaf pictures: every card shows a whole twig with side shoots, each a small copy of the original spray.
   python3 build/leaves.py <folder with the original leaf_*.webp> site/img
Leaves on a card come out about 2.4 times smaller, so a tree 8 m high carries leaves of 6-10 cm instead of 20. No extra triangles."""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
N, OUT = 1024, 768
KIND = {  # shoots, their size, how far they lean out, gap between leaves filled, darker inside
    'oak': dict(n=25, k=.36, lean=60), 'ash': dict(n=27, k=.37, lean=62), 'pine': dict(n=24, k=.40, lean=48),
}
def spray(im, k, a, shade, warm, flip):
    s = int(N * k); q = im.resize((s, s), Image.LANCZOS)
    if flip: q = q.transpose(Image.FLIP_LEFT_RIGHT)
    b = Image.new('RGBA', (2 * s, 2 * s)); b.paste(q, (s // 2, 0)); b = b.rotate(a, Image.BICUBIC, center=(s, s))   # foot of the spray in the middle
    r = np.asarray(b).astype(np.float32); r[..., 0] *= shade * warm; r[..., 1] *= shade; r[..., 2] *= shade * (2 - warm) ** .5
    return Image.fromarray(np.clip(r, 0, 255).astype(np.uint8), 'RGBA')
for name, p in KIND.items():
    random.seed(name); im = Image.open(f'{src}/leaf_{name}.webp').convert('RGBA'); out = Image.new('RGBA', (N, N)); shoots = []
    d = ImageDraw.Draw(out); pts = [(N * (.5 + .03 * math.sin(t * 7)), N * (.995 - .62 * t ** .9)) for t in [j / 24 for j in range(25)]]
    for j in range(24): d.line([pts[j], pts[j + 1]], fill=(74, 62, 44, 255), width=round(9 - 6 * j / 24))
    for i in range(p['n']):
        t = (i + .5) / p['n']; side = 1 if i % 2 else -1; y = N * (.99 - .60 * t ** .9); x = N * (.5 + .03 * math.sin(t * 7))
        a = -side * p['lean'] * (1 - .55 * t) * random.uniform(.55, 1.25); reach = (1 - .5 * t) * random.uniform(0, .20) * N
        x += math.sin(-math.radians(a)) * reach; y -= math.cos(math.radians(a)) * reach
        shoots.append((random.random() + t * .4, x, y, a, p['k'] * random.uniform(.8, 1.12)))
    for z, x, y, a, k in sorted(shoots):   # those behind first and darker
        f = max(0, min(1, z / 1.4)); s = spray(im, k, a, .42 + .72 * f + random.uniform(-.08, .08), random.uniform(.94, 1.10), random.random() < .5)
        out.alpha_composite(s, (max(0, int(x - s.width / 2)), max(0, int(y - s.height / 2)))) if x - s.width / 2 >= 0 and y - s.height / 2 >= 0 else out.alpha_composite(s, (max(0, int(x - s.width / 2)), max(0, int(y - s.height / 2))), (max(0, -int(x - s.width / 2)), max(0, -int(y - s.height / 2))))
    r = np.asarray(out).astype(np.float32); al = r[..., 3:] / 255; rgb = r[..., :3] * al; w = al.copy()   # leaf colour reaches out under the clear part, so no dark rim at a distance
    acc, ww = rgb.copy(), w.copy()
    for rad in (2, 5, 12, 30, 80):
        B = lambda c: np.asarray(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad))).astype(np.float32)
        bc = B(rgb); bw = B(np.repeat(w * 255, 3, 2)) / 255; m = (ww < .5) & (bw[..., :1] > .02); fill = bc / np.maximum(bw, 1e-3); acc = np.where(m, fill, acc); ww = np.where(m, 1, ww)
    mean = rgb.sum((0, 1)) / w.sum(); col = np.where(al > .6, r[..., :3], np.where(ww >= .5, np.where(al > .02, r[..., :3], acc), mean))
    F = np.dstack([np.clip(col, 0, 255), r[..., 3]]).astype(np.uint8); Image.merge('RGBA', [Image.fromarray(F[..., c]).resize((OUT, OUT), Image.LANCZOS) for c in range(4)]).save(f'{dst}/leaf_{name}.webp', quality=80, alpha_quality=70, exact=True, method=6); print(name, 'cover %.2f' % al.mean(), 'before %.2f' % (np.asarray(im)[..., 3].mean() / 255))
