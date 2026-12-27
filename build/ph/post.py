# Finish the baked pictures: fill the unused gaps with neighbouring colour so nothing dark bleeds in at a distance,
# put the "may be repainted" mask into the alpha channel (128 = no, 255 = yes) and save WebP.
#   python post.py <raw folder> <site/tex/ph> name[:scale[:quality]] ...
import sys, json, os
import numpy as np
from PIL import Image
raw, out = sys.argv[1] + '/', sys.argv[2] + '/'; EXT = os.environ.get('EXT', '.webp'); # .png: without loss, for atlas.py
os.makedirs(out, exist_ok=True)
def fill(a, ok): # push-pull
    lv = [(a * ok[..., None], ok.astype(np.float32))]
    while min(lv[-1][1].shape) > 1:
        c, w = lv[-1]; h, k = c.shape[0] // 2 * 2, c.shape[1] // 2 * 2; f = lambda q: q[:h:2, :k:2] + q[1:h:2, :k:2] + q[:h:2, 1:k:2] + q[1:h:2, 1:k:2]; C, Wt = f(c), f(w); n = np.maximum(Wt, 1e-6); s = np.minimum(1, Wt) ; lv.append((C / n[..., None] * s[..., None], s))
    c, w = lv[-1]; cur = c / np.maximum(w, 1e-6)[..., None]
    for c, w in lv[-2::-1]: up = np.repeat(np.repeat(cur, 2, 0), 2, 1); H, W = w.shape; up = np.pad(up, ((0, max(0, H - up.shape[0])), (0, max(0, W - up.shape[1])), (0, 0)), 'edge')[:H, :W]; cur = c + up * (1 - w[..., None])
    return cur
for arg in sys.argv[3:]:
    n, sc, q = (arg.split(':') + ['1', '80'])[:3] if arg.count(':') < 2 else arg.split(':'); sc = float(sc); q = int(q)
    im = np.asarray(Image.open(raw + n + '_c.png').convert('RGB')).astype(np.float32); H, W, _ = im.shape; ok = np.zeros((H, W), bool)
    for x, y, a, b in json.load(open(raw + n + '_r.json')): ok[max(0, int(H - y - b) - 1):int(np.ceil(H - y)) + 1, max(0, int(x) - 1):int(np.ceil(x + a)) + 1] = 1
    if n[0] not in 'p': ok &= im.max(2) > 3 # parts hidden inside others came out black
    r = fill(im, ok); m = np.asarray(Image.open(raw + n + '_m.png').convert('L')).astype(np.float32); A = (128 + m / 2).clip(0, 255); o = Image.fromarray(np.dstack([r, A]).clip(0, 255).astype(np.uint8), 'RGBA')
    if sc != 1: o = o.resize((round(W * sc / 4) * 4, round(H * sc / 4) * 4), Image.LANCZOS)
    o.save(out + n + EXT, **({} if EXT == '.png' else dict(quality=q, method=6, exact=True, alpha_quality=60)))
    if os.path.exists(raw + n + '_e.png'): e = Image.open(raw + n + '_e.png').convert('RGB'); e.resize((e.width // 2, e.height // 2), Image.BOX).save(out + n + '_e' + EXT, quality=70, method=6)
    print(n, o.size, os.path.getsize(out + n + EXT) // 1024, 'KB')
