import sys;from PIL import Image
o=sys.argv[1];n=int(sys.argv[2]);f=[Image.open(x).convert('RGB') for x in sys.argv[3:]];w,h=f[0].size;W=Image.new('RGB',(w*n,h*((len(f)+n-1)//n)))
for i,q in enumerate(f):W.paste(q.resize((w,h)),(i%n*w,i//n*h))
W.save(o,quality=88)
