import sys;from PIL import Image,ImageDraw
out=sys.argv[1];ks=sys.argv[2:];n=4;im=[[Image.open(f'v/{k}_{i}.png').convert('RGB') for i in range(n)] for k in ks];w,h=im[0][0].size
W=Image.new('RGB',(w*n,h*len(ks)));d=ImageDraw.Draw(W)
for j,r in enumerate(im):
    for i,q in enumerate(r):W.paste(q.resize((w,h)),(i*w,j*h))
    d.text((5,j*h+4),ks[j],fill=(255,0,0))
W.save(out,quality=88)
