import sys,glob
from PIL import Image
W,H=640,440; im=[]
for f in sorted(glob.glob('ref/*.jpg')):
    if len(sys.argv)>1 and not any(f[4:].startswith(a) for a in sys.argv[1:]): continue
    try: a=Image.open(f).convert('RGB')
    except Exception: continue
    a.thumbnail((W,H)); im.append((f,a))
o=Image.new('RGB',(3*W,((len(im)+2)//3)*H))
for i,(f,a) in enumerate(im): o.paste(a,(i%3*W,i//3*H))
o.save('refs.jpg',quality=88); print([f for f,_ in im])
