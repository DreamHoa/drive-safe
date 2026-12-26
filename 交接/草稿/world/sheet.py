import sys
from PIL import Image
ns=sys.argv[1].split(','); o=Image.new('RGB',(1920,540*((len(ns)+1)//2)))
for i,n in enumerate(ns): o.paste(Image.open(f'a/{n}.png').convert('RGB').resize((960,540)),((i%2)*960,(i//2)*540))
o.save('a/x.png')
