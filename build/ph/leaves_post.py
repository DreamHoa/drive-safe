# Leaf picture: spread the leaf colour into the empty parts (no dark rims at a distance).   python leaves_post.py <raw> <out>
import sys
import numpy as np
from PIL import Image
sys.argv, a = [sys.argv[0], sys.argv[1], sys.argv[2]], sys.argv
exec(open(__file__.replace('leaves_post', 'post')).read().split('for arg in')[0])
im = np.asarray(Image.open(raw + 'leaves.png')).astype(np.float32); al = im[..., 3]; c = fill(im[..., :3], al > 200); Image.fromarray(np.dstack([c, al]).clip(0, 255).astype(np.uint8), 'RGBA').save(out + 'leaves.webp', quality=82, method=6, exact=True)
