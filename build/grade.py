# Tone the rendered building fronts and convert them, with the shop strips, to webp. Run from build/.
from PIL import Image, ImageEnhance
import numpy as np, os
R, O = 'raw/f/', '../site/img/'
for n, sat, gain in [('tower', .45, 1.42), ('brick', .8, 1.12), ('old', .35, 1.3), ('office', 1, 1.15)]:
    im = ImageEnhance.Color(Image.open(R + n + '.png').convert('RGB')).enhance(sat); a = np.asarray(im).astype(float) * gain
    a = 255 * (1 - np.exp(-a / 255 * 1.35)) / (1 - np.exp(-1.35 * 1.25)); Image.fromarray(np.uint8(np.clip(a, 0, 255))).save(O + f'f_{n}.webp', quality=84, method=6)
    Image.open(R + n + '_n.png').convert('RGB').resize((512, 427)).save(O + f'f_{n}_n.webp', quality=78)
for k in (0, 1):
    Image.open(R + f'shop{k}.png').convert('RGB').save(O + f'shop{k}.webp', quality=86, method=6)
    if os.path.exists(R + f'shop{k}_n.png'): Image.open(R + f'shop{k}_n.png').convert('RGB').resize((1024, 205)).save(O + f'shop{k}_n.webp', quality=80)
