# pack trees + ground textures
import json,base64,io,os,numpy as np
from PIL import Image,ImageFilter
O='../site/img/'; M='../site/models/trees/'; os.makedirs(O,exist_ok=True) # ground pictures; one folder per kind of tree
def bleed(im):
    a=np.asarray(im).astype(np.float32); rgb,al=a[...,:3],a[...,3:]/255; acc,w=rgb*al,al.copy(); out=rgb.copy(); done=(al>0.02)
    for r in (2,4,8,16,40):
        b=np.asarray(Image.fromarray(np.uint8(np.clip(rgb*al,0,255))).filter(ImageFilter.BoxBlur(r))).astype(np.float32); ww=np.asarray(Image.fromarray(np.uint8(al[...,0]*255)).filter(ImageFilter.BoxBlur(r))).astype(np.float32)[...,None]/255; m=(~done)&(ww>.004); out=np.where(m,b/np.maximum(ww,.004),out); done|=m
    avg=(rgb*al).sum((0,1))/np.maximum(al.sum(),1); out=np.where(done,out,avg); return Image.fromarray(np.uint8(np.clip(np.concatenate([out,al*255],2),0,255)))
meta={}
for n in ['oak','ash','aspen','pine','bush','bush2']:
    r=json.load(open(f'raw/t/{n}.json')); ims=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGBA') for x in r['imp']]; h=768 if n[:4]!='bush' else 512; s=[i.resize((512 if n[:4]!='bush' else 384,h),Image.LANCZOS) for i in ims]; W=Image.new('RGBA',(s[0].width*2,h)); W.paste(s[0],(0,0)); W.paste(s[1],(s[0].width,0)); os.makedirs(M+n,exist_ok=True); meta[n]={'aspect':r['size'][0]/r['size'][1]}
    f=[np.frombuffer(base64.b64decode(p[k]),np.uint32 if k=='i' else np.float32) for p in r['parts'] for k in 'pnui']; H=r['size'][1]; blob=b''; info=[]
    for q in range(2):
        p,nn,u,i=f[q*4:q*4+4]; P=p.reshape(-1,3).copy(); P[:,1]-=r['base'] if q==0 or True else 0; P/=H; k=len(P); a=np.int16(np.clip(P/2*32767,-32767,32767)); b=np.int8(np.clip(nn.reshape(-1,3)*127,-127,127)); c=np.float32(u.reshape(-1,2)); pad=lambda x:x+b'\0'*(-len(x)%4); parts=[pad(np.hstack([a,np.zeros((k,1),np.int16)]).tobytes()),pad(np.hstack([b,np.zeros((k,1),np.int8)]).tobytes()),pad(c.tobytes()),pad((np.uint16 if k<65536 else np.uint32)(i).tobytes())]; info.append([k,len(i),k<65536]); blob+=b''.join(parts)
    open(M+n+'/mesh.bin','wb').write(blob); meta[n]['parts']=info; meta[n]['rep']=r['parts'][0]['rep']; meta[n]['tint']=[r['parts'][0]['color'],r['parts'][1]['color']]
    for q,t in ((0,'bark'),(1,'leaf')):
        im=Image.open(io.BytesIO(base64.b64decode(r['parts'][q]['img'].split(',')[1]))).convert('RGBA'); (bleed(im) if q else im.convert('RGB')).save(M+f'{n}/{t}.webp',quality=82,method=6,**({'exact':True} if q else {}))
F='../site/models/trees.json'; J=json.load(open(F)); J['kinds'].update(meta); one=lambda v:json.dumps(v,ensure_ascii=False)
open(F,'w').write('{\n"_": '+one(J['_'])+',\n"kinds": {\n'+',\n'.join('  '+one(k)+': '+one(v) for k,v in J['kinds'].items())+'\n}\n}\n') # kinds made elsewhere keep their line
T='../vendor/crumple-zone/assets/tex/'
def nrm(g,k):
    g=g.astype(np.float32)/255; dx=(np.roll(g,-1,1)-np.roll(g,1,1))*k; dy=(np.roll(g,-1,0)-np.roll(g,1,0))*k; z=np.ones_like(g); l=np.sqrt(dx*dx+dy*dy+1); return Image.fromarray(np.uint8((np.stack([-dx/l,dy/l,z/l],-1)*.5+.5)*255))
for s,o,k in [('asphalt_02','asphalt',2.2),('leafy_grass','grass',2.5),('dry_ground_01','dirt',2),('concrete_pavement','pave',2),('concrete_floor_02','concrete',1.5)]:
    im=Image.open(T+s+'.webp').convert('RGB'); a=np.asarray(im).astype(np.float32); lo=np.asarray(im.resize((8,8),Image.BOX).resize(im.size,Image.BICUBIC)).astype(np.float32); a=np.clip(a-(lo-a.mean((0,1)))*.85,0,255) # even out large patches so tiling does not show
    Image.fromarray(np.uint8(a)).save(O+o+'.webp',quality=84,method=6); nrm(np.asarray(Image.fromarray(np.uint8(a)).convert('L')),k).save(O+o+'_n.webp',quality=86,method=6)
print(sum(os.path.getsize(O+f) for f in os.listdir(O))//1024,'KB',json.dumps(meta)[:600])
