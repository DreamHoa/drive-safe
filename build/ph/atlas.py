# Put the pictures of all houses of one kind of road into one, so a whole street is a single drawing.
#   python atlas.py <folder with the .png from post.py> <site/img/ph>    -> city.webp, city_e.webp, rural.webp, rural_e.webp, atlas.json
# atlas.json: name -> [picture, x, y, turned, width, height] in parts of the whole; "turned" = a quarter turn anticlockwise
import sys, os, json
from PIL import Image
src, out = sys.argv[1] + '/', sys.argv[2] + '/'; J = {}
for name, W, H, items in (('city', 4096, 3200, (('c4', 0, 0, 0), ('c1', 2048, 0, 0), ('c2', 0, 1152, 0), ('c3', 1536, 1152, 0), ('c5', 0, 2176, 0), ('c6', 1536, 2176, 0), ('c7', 3072, 1152, 1))), ('rural', 4096, 1920, (('r2', 0, 0, 0), ('r5', 1536, 0, 0), ('r4', 3072, 0, 0), ('r1', 0, 1024, 0), ('r3', 1536, 1024, 0)))):
    A = Image.new('RGBA', (W, H), (110, 104, 96, 128)); E = Image.new('RGB', (W // 4, H // 4))
    for n, x, y, turn in items:
        a = Image.open(src + n + '.png'); e = Image.open(src + n + '_e.png') if os.path.exists(src + n + '_e.png') else None
        if turn: a = a.transpose(Image.ROTATE_90); e = e and e.transpose(Image.ROTATE_90)
        A.paste(a, (x, y)); e and E.paste(e.resize((a.width // 4, a.height // 4), Image.BOX), (x // 4, y // 4)); J[n] = [name, x / W, y / H, turn, a.width / W, a.height / H]
    A.save(out + name + '.webp', quality=80, method=6, exact=True, alpha_quality=60); E.save(out + name + '_e.webp', quality=75, method=6); print(name, A.size, os.path.getsize(out + name + '.webp') >> 10, os.path.getsize(out + name + '_e.webp') >> 10, 'KB')
json.dump(J, open(out + 'atlas.json', 'w'))
