# One picture for everything green: leaves (left), broad trees (right), bark below. Leaf colour is spread into the empty
# parts, so there are no dark rims at a distance.   python leaves_post.py <raw> <out> <Poly Haven jpgs>
import sys, os
import numpy as np
from PIL import Image, ImageFilter
arg = sys.argv[:]; sys.argv = arg[:3]; exec(open(__file__.replace('leaves_post', 'post')).read().split('for arg in')[0]); tex = arg[3] + '/'
def leaf(f, gain): im = np.asarray(Image.open(raw + f)).astype(np.float32); al = im[..., 3]; return np.dstack([fill(im[..., :3], al > 200) * gain, al])
def bark(f, gain, sat, crop): # along the stem is along the picture; the two ends meet when mirrored
    a = Image.open(f).convert('RGB'); w, h = a.size; a = a.crop((0, 0, int(w * crop), h)).rotate(90, expand=True).resize((1024, 256), Image.LANCZOS); a = np.asarray(a).astype(np.float32); g = a.mean(2, keepdims=True); return np.dstack([(g + (a - g) * sat) * gain, np.full(a.shape[:2], 255.)])
top = np.hstack([leaf('leaves.png', 1.0), leaf('trees.png', 1.12)]); low = np.hstack([bark(tex + 'palm_tree_bark_d.jpg', 1.25, .5, .6), bark(os.path.join(os.path.dirname(__file__) or '.', '../../site/img/bark_oak.webp'), 1.0, .5, 1)])
o = Image.fromarray(np.vstack([top, low]).clip(0, 255).astype(np.uint8), 'RGBA'); o.save(out + 'leaves.webp', quality=82, method=6, exact=True); print(o.size, os.path.getsize(out + 'leaves.webp') >> 10, 'KB')
