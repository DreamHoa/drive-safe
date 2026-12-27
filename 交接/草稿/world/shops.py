# Paints 16 street-level shop fronts (each 5 x 4 m) and their night picture. Alpha marks glass (0 = glass, mirrors the street).
import random, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
B='/tmp/claude-0/s/030704002320/scratchpad/world/'; F=B+'fonts/'; W,H=1280,1024; PX=256 # px per metre
R=random.Random(5); NR=np.random.default_rng(5)
def font(f,s,w=None):
    q=ImageFont.truetype(F+f+'.ttf',s)
    if f=='noto': q.set_variation_by_axes([w or 700])
    return q
def noise(w,h,cell,amp):
    a=NR.random((h//cell+2,w//cell+2))*2-1; i=Image.fromarray((a*127+128).astype('uint8')).resize((w+2*cell,h+2*cell),Image.BICUBIC).crop((cell,cell,cell+w,cell+h)); return (np.asarray(i).astype(np.float32)/127.5-1)*amp
def tex(im,amps=((6,.05),(60,.07))):
    a=np.asarray(im).astype(np.float32); k=1+sum(noise(im.width,im.height,c,m) for c,m in amps); return Image.fromarray((a*k[...,None]).clip(0,255).astype('uint8'))
def grad(w,h,top,bot,g=1): t=(np.linspace(0,1,h)**g)[:,None,None]; return Image.fromarray((np.array(top)[None,None]*(1-t)+np.array(bot)[None,None]*t).repeat(w,1).astype('uint8'))
def text(d,xy,s,f,fill,anchor='mm',**k): d.text(xy,s,font=f,fill=fill,anchor=anchor,**k)
def jit(c,a=14): return tuple(max(0,min(255,int(v+R.uniform(-a,a)))) for v in c)
GOODS=[(196,40,36),(232,180,40),(240,236,226),(46,110,60),(40,70,140),(214,110,40),(120,60,40),(220,120,150),(90,160,180),(60,60,66)]

def interior(w,h,kind): # a lit room seen through the window, brightness as at night
    warm={'food':(250,214,160),'clean':(236,242,244),'mild':(248,234,206)}[{'noodle':'food','hotpot':'food','bun':'food','tea':'mild','barber':'mild','fruit':'mild','wine':'mild'}.get(kind,'clean')]
    im=grad(w,h,[c*.92 for c in warm],[c*.5 for c in warm]); d=ImageDraw.Draw(im); vx,vy=w*.5,h*.42; bw,bt,bb=w*.29,h*.2,h*.74 # back wall
    d.polygon([(0,0),(w,0),(vx+bw,bt),(vx-bw,bt)],fill=tuple(int(c*.86) for c in warm)); d.polygon([(0,h),(w,h),(vx+bw,bb),(vx-bw,bb)],fill=(120,112,102) if warm[2]<200 else (150,150,148)); d.rectangle((vx-bw,bt,vx+bw,bb),fill=tuple(int(c*.8) for c in warm))
    for r in (.25,.6): # ceiling light panels in perspective
        for s in (-.55,0,.55): z0,z1=r,r+.16; f=lambda x,z:(vx+(x*w*.5)*(1-z)+(x*bw)*z*1.0, 0*(1-z)+bt*z); d.polygon([f(s-.13,z0),f(s+.13,z0),f(s+.13,z1),f(s-.13,z1)],fill=(255,255,250))
    def shelf(x0,x1,y0,y1,rows,pal):
        d.rectangle((x0,y0,x1,y1),fill=(86,80,74)); rh=(y1-y0)/rows
        for i in range(rows):
            y=y0+rh*(i+1); x=x0+3
            while x<x1-6:
                c=R.choice(pal); n=R.randint(1,5); bw2=R.uniform(6,15); bh=rh*R.uniform(.5,.85)
                for j in range(n):
                    if x+bw2<x1-2: d.rectangle((x,y-4-bh,x+bw2-1,y-4),fill=jit(c)); d.rectangle((x+1,y-4-bh*.7,x+bw2-2,y-4-bh*.45),fill=jit((236,232,224),20))
                    x+=bw2
                x+=R.uniform(0,4)
            d.rectangle((x0,y-4,x1,y),fill=(206,202,196))
    if kind in('store','pharm','wine','tool','pet','phone'):
        pal={'pharm':[(240,244,244),(70,150,120),(220,226,230),(60,110,170),(214,120,60)],'wine':[(150,24,24),(196,150,50),(240,232,210),(60,30,22),(30,60,40)],'tool':[(70,76,84),(210,120,30),(150,154,158),(40,60,110),(190,50,40)],'phone':[(30,32,38),(230,232,236),(60,90,160)]}.get(kind,GOODS)
        shelf(vx-bw,vx+bw,bt+(bb-bt)*.16,bb,5,pal); 
        for s in(-1,1): # side shelves, foreshortened
            for i in range(9):
                t0,t1=i/9,(i+1)/9; x0=vx+s*(w*.5*(1-t0)+bw*t0); x1=vx+s*(w*.5*(1-t1)+bw*t1); y0=h*.12*(1-t0)+(bt+20)*t0; y1=h*.98*(1-t0)+bb*t0; a,b=sorted((x0,x1)); shelf(a,b-2,y0,y1,5,pal)
        d.rectangle((vx-w*.16,h*.62,vx+w*.2,h*.9),fill=jit((196,176,146))); d.rectangle((vx-w*.16,h*.61,vx+w*.2,h*.635),fill=(236,230,220))
    elif kind in('noodle','hotpot','bun'):
        for i in range(5): d.rectangle((vx-bw+i*bw*.4+6,bt+10,vx-bw+(i+1)*bw*.4-6,bt+(bb-bt)*.42),fill=jit((170,40,30) if i%2 else (240,226,200))); [d.line((vx-bw+i*bw*.4+14,bt+24+j*12,vx-bw+(i+1)*bw*.4-16,bt+24+j*12),fill=(90,50,30) if i%2==0 else (250,220,150),width=4) for j in range(5)]
        for z,k in((.62,.45),(.8,.75),(1.0,1.15)):
            for x in(-.62,-.05,.55): cx=vx+x*w*.5*k*1.2; y=h*z; tw=w*.13*k; d.rectangle((cx-tw,y-h*.17*k,cx+tw,y-h*.145*k),fill=jit((150,96,54))); d.rectangle((cx-4*k,y-h*.145*k,cx+4*k,y),fill=(60,50,44)); [d.rounded_rectangle((cx+q*tw*1.35-14*k,y-h*.2*k,cx+q*tw*1.35+14*k,y-h*.02),4,fill=jit((120,40,30))) for q in(-1,1)]
        for x in(-.3,.3): d.ellipse((vx+x*w-34,h*.16,vx+x*w+34,h*.24),fill=(255,226,160))
    elif kind=='barber':
        for i in range(3): x=vx-w*.36+i*w*.26; d.rectangle((x,h*.3,x+w*.17,h*.66),fill=(214,226,232)); d.rectangle((x-5,h*.29,x,h*.67),fill=(255,250,236)); d.rectangle((x+w*.17,h*.29,x+w*.17+5,h*.67),fill=(255,250,236)); d.rounded_rectangle((x+w*.03,h*.6,x+w*.14,h*.92),14,fill=(38,34,36)); d.rounded_rectangle((x+w*.045,h*.5,x+w*.125,h*.66),12,fill=(46,40,42))
    elif kind=='estate':
        for i in range(7):
            for j in range(3): x=vx-w*.42+i*w*.122; y=h*.2+j*h*.19; d.rectangle((x,y,x+w*.105,y+h*.165),fill=(244,246,246)); d.rectangle((x+5,y+5,x+w*.105-5,y+h*.09),fill=jit((120,150,170),40)); [d.line((x+6,y+h*.105+k*9,x+w*.09,y+h*.105+k*9),fill=(200,60,40) if k==0 else (90,90,90),width=4) for k in range(3)]
        d.rectangle((vx-w*.3,h*.8,vx+w*.3,h*.97),fill=(226,226,222))
    elif kind=='tea':
        d.rectangle((0,h*.12,w,h*.3),fill=(64,44,34)); [text(d,(w*(.12+.25*i),h*.21),s,font('noto',30,500),(252,236,206)) for i,s in enumerate(['经典奶茶','鲜果茶','冰柠檬','芋泥牛乳'])]; [d.line((w*(.05+.25*i),h*.26,w*(.19+.25*i),h*.26),fill=(200,180,150),width=3) for i in range(4)]
        d.rectangle((0,h*.62,w,h),fill=(238,230,214)); d.rectangle((0,h*.6,w,h*.63),fill=(120,84,54)); [d.rounded_rectangle((w*(.08+.11*i),h*.47,w*(.08+.11*i)+42,h*.6),6,fill=jit((190,196,200))) for i in range(8)]; d.ellipse((w*.42,h*.33,w*.5,h*.46),fill=(206,160,130)); d.polygon([(w*.38,h*.62),(w*.41,h*.47),(w*.51,h*.47),(w*.54,h*.62)],fill=(60,90,76))
    elif kind=='fruit':
        for j in range(3):
            y=h*(.42+.17*j)
            for i in range(8): c=R.choice([(214,60,40),(240,160,40),(120,170,50),(250,210,70),(110,40,70),(236,120,60)]); x=w*i/8; d.rectangle((x+4,y+h*.09,x+w/8-4,y+h*.16),fill=(150,112,70)); [d.ellipse((x+6+k%6*(w/8-26)/5,y+h*.1-(k//6)*15-8,x+6+k%6*(w/8-26)/5+20,y+h*.1-(k//6)*15+12),fill=jit(c,24)) for k in range(17)]
        [d.ellipse((w*q-30,h*.1,w*q+30,h*.19),fill=(255,240,200)) for q in(.2,.5,.8)]
    elif kind=='laundry':
        [d.line((w*.03,h*.2,w*.97,h*.2),fill=(120,120,124),width=6)]; x=w*.05
        while x<w*.95: ww=R.uniform(16,34); c=jit(R.choice([(40,44,54),(230,232,236),(90,110,150),(160,60,60),(200,190,170)])); d.polygon([(x,h*.24),(x+ww*.5,h*.205),(x+ww,h*.24),(x+ww*.95,h*R.uniform(.5,.66)),(x+ww*.05,h*.56)],fill=c); x+=ww*.8
        for i in range(3): X=w*(.1+.29*i); d.rounded_rectangle((X,h*.68,X+w*.2,h*.99),8,fill=(232,234,236)); d.ellipse((X+w*.045,h*.74,X+w*.155,h*.93),fill=(60,70,84),outline=(170,174,178),width=9)
    im=im.filter(ImageFilter.GaussianBlur(2.2)); return tex(im,((90,.1),))

def goods(d,kind,im): # things standing on the pavement in front
    if kind=='fruit':
        for i in range(7): x=40+i*172; y=H-250; c=R.choice([(206,50,36),(240,150,36),(130,176,56),(248,206,70),(236,120,60)]); d.polygon([(x,y+70),(x+160,y+70),(x+152,H-60),(x+8,H-60)],fill=jit((150,108,64))); [d.line((x+4,y+88+j*30,x+156,y+88+j*30),fill=(104,72,42),width=5) for j in range(4)]; [d.ellipse((x+4+k%8*18,y+44-(k//8)*17,x+30+k%8*18,y+70-(k//8)*17),fill=jit(c,26),outline=jit([v*.6 for v in c],5)) for k in range(24)]; d.rectangle((x+50,y-34,x+110,y+6),fill=(250,240,90)); text(d,(x+80,y-14),str(R.choice([3.9,5.8,7.9,12.8])),font('noto',28,800),(200,30,20))
    if kind=='tool':
        for i in range(4): x=60+i*90; d.rectangle((x,H-330,x+22,H-8),fill=jit((170,174,176))); 
        d.rounded_rectangle((900,H-210,1010,H-10),10,fill=(190,60,36)); d.rounded_rectangle((1030,H-160,1130,H-10),10,fill=(46,86,150))
    if kind=='store': d.rounded_rectangle((60,H-420,250,H-10),10,fill=(200,40,34)); d.rectangle((78,H-380,232,H-110),fill=(60,70,76)); [d.rectangle((86+j*24,H-370+i*64,104+j*24,H-316+i*64),fill=jit(R.choice(GOODS))) for i in range(4) for j in range(6)]
    if kind=='bun': 
        for i in range(3): [d.rounded_rectangle((90+i*170,H-430+j*48,240+i*170,H-386+j*48),10,fill=jit((196,156,96)),outline=(120,86,46),width=4) for j in range(4)]
        d.rectangle((60,H-236,620,H-8),fill=(186,190,192)); d.rectangle((60,H-250,620,H-228),fill=(222,226,228))

def shop(name,sub,kind,sign,ink,f,style,wall,frame,shut=False):
    day=tex(Image.new('RGB',(W,H),wall),((5,.07),(80,.06))); d=ImageDraw.Draw(day); glass=Image.new('L',(W,H),0); g=ImageDraw.Draw(glass); night=Image.new('RGB',(W,H),(0,0,0)); 
    if style%2==0: # tiles on the pillars
        for y in range(0,H,64): d.line((0,y,W,y),fill=tuple(int(c*.72) for c in wall),width=3)
        for x in(0,48,W-48): d.line((x,0,x,H),fill=tuple(int(c*.72) for c in wall),width=3)
    x0,x1,y0,y1=80,W-80,300,H-24; d.rectangle((x0-10,y0-10,x1+10,H),fill=(30,30,32))
    if shut:
        sh=grad(x1-x0,H-y0,(136,140,142),(164,167,168)); s=ImageDraw.Draw(sh)
        for y in range(0,H-y0,22): s.rectangle((0,y,x1-x0,y+9),fill=(118,122,125)); s.line((0,y+10,x1-x0,y+10),fill=(188,190,191),width=3)
        for x in((x1-x0)//2,): s.rectangle((x-9,0,x+9,H-y0),fill=(104,108,110))
        for i in range(9): px,py=R.randint(40,x1-x0-200),R.randint(180,620); ww,hh=R.randint(60,150),R.randint(40,90); s.rectangle((px,py,px+ww,py+hh),fill=jit(R.choice([(236,234,224),(240,220,90),(226,120,100)]))); [s.line((px+8,py+12+k*14,px+ww-10,py+12+k*14),fill=(90,50,50),width=5) for k in range(hh//16)]
        if name: s.rectangle((330,250,790,390),fill=(222,40,30)); text(s,(560,320),name,font('noto',92,800),(255,244,200))
        day.paste(tex(sh,((70,.12),(9,.05))),(x0,y0))
    else:
        w,h=x1-x0,H-y0; inn=interior(w,h,kind); a=np.asarray(inn).astype(np.float32); dim=Image.fromarray((a*.27+np.array([10,13,15])).clip(0,255).astype('uint8')); day.paste(dim,(x0,y0)); night.paste(inn,(x0,y0)); g.rectangle((x0,y0,x1,y1),fill=255); nd=ImageDraw.Draw(night)
        n={0:4,1:3,2:5}[style%3]; door=R.randrange(n); fw=16 if style%2 else 24; open_=kind in('fruit','bun','tea','tool')
        if open_: g.rectangle((x0,y0,x1,y1),fill=0); day.paste(Image.fromarray((a*.4).clip(0,255).astype('uint8')),(x0,y0)); d.rectangle((x0,y0,x1,y0+34),fill=(120,124,126)); [d.line((x0,y0+k,x1,y0+k),fill=(90,94,96),width=3) for k in(8,18,28)]; nd.rectangle((x0,y0,x1,y0+34),fill=(0,0,0))
        else:
            for i in range(n+1): x=x0+(x1-x0)*i/n; b=(x-fw/2,y0,x+fw/2,y1); d.rectangle(b,fill=frame); d.line((x-fw/2+3,y0,x-fw/2+3,y1),fill=tuple(min(255,int(c*1.35)) for c in frame),width=3); g.rectangle(b,fill=0); nd.rectangle(b,fill=(0,0,0))
            for y in(y0+4,y1-6,y0+170): b=(x0,y-fw/2,x1,y+fw/2); d.rectangle(b,fill=frame); g.rectangle(b,fill=0); nd.rectangle(b,fill=(0,0,0))
            if style in(1,4): b=(x0,y1-170,x1,y1); d.rectangle(b,fill=tuple(int(c*.9) for c in wall)); g.rectangle(b,fill=0); nd.rectangle(b,fill=(0,0,0)); bx=(x0+(x1-x0)*door/n+fw/2,y1-170,x0+(x1-x0)*(door+1)/n-fw/2,y1); day.paste(dim.crop((bx[0]-x0,bx[1]-y0,bx[2]-x0,bx[3]-y0)),(int(bx[0]),int(bx[1])))
            hx=x0+(x1-x0)*(door+.86)/n; d.rounded_rectangle((hx-7,y0+330,hx+7,y0+560),7,fill=(206,208,208)); 
            for i in range(n): # stickers and posters on the panes
                X=x0+(x1-x0)*i/n
                if R.random()<.5: c=R.choice([(214,34,28),(238,196,40),(30,110,90),(240,240,236)]); py=y0+R.randint(210,300); pw=R.randint(90,150); ph=R.randint(120,200); b=(X+34,py,X+34+pw,py+ph); d.rectangle(b,fill=jit(c)); g.rectangle(b,fill=0); nd.rectangle(b,fill=tuple(v//5 for v in c)); t=(250,240,210) if sum(c)<420 else (170,30,24); text(d,(X+34+pw/2,py+ph*.36),R.choice(['特惠','新品','会员','招聘','优惠']),font('noto',int(pw*.38),800),t); d.line((X+46,py+ph*.66,X+22+pw,py+ph*.66),fill=t,width=6); d.line((X+46,py+ph*.8,X+2+pw,py+ph*.8),fill=t,width=5)
                if R.random()<.7: d.rectangle((X+fw,y0+430,X+(x1-x0)/n-fw,y0+446),fill=jit((200,60,50) if style%2 else (214,218,220)))
        goods(d,kind,day); goods(ImageDraw.Draw(glass.convert('L')),'none',None)
        if kind in('fruit','store','tool','bun'): a=np.asarray(night).astype(np.float32); m=Image.new('L',(W,H),0); q=Image.new('RGB',(W,H)); goods(ImageDraw.Draw(q),kind,None); lum=np.asarray(q.convert('L'))>0; a[lum]=np.asarray(q)[lum]*.45; night=Image.fromarray(a.astype('uint8')); gl=np.asarray(glass).copy(); gl[lum]=0; glass=Image.fromarray(gl)
        shade=np.ones((H,1),np.float32); ys=np.arange(H); shade[:,0]=np.where(ys>y0,1-.5*np.exp(-(ys-y0)/70.),1); day=Image.fromarray((np.asarray(day)*shade[...,None]).astype('uint8')); d=ImageDraw.Draw(day)
    # sign box
    sy0,sy1=34,268; b=(24,sy0,W-24,sy1); s=grad(b[2]-b[0],b[3]-b[1],[min(255,c*1.08+6) for c in sign],[c*.86 for c in sign]); ns=grad(b[2]-b[0],b[3]-b[1],[c*.8 for c in sign],[c*.8 for c in sign]); SW,SH=s.size
    for q,lit in((ImageDraw.Draw(s),0),(ImageDraw.Draw(ns),1)):
        if style in(1,4): [q.line((x,0,x,SH),fill=tuple(int(c*.9*(.8 if lit else 1)) for c in sign),width=3) for x in range(0,SW,SW//12)]
        big=font(f,min(128 if sub else 150,int((SW*.6)/max(3,len(name)))),900); cx=SW*(.5 if style%3 else .4); yy=SH*.4 if sub else SH*.5
        if not lit: text(q,(cx+5,yy+6),name,big,tuple(int(c*.45) for c in sign))
        text(q,(cx,yy),name,big,ink)
        if sub: text(q,(cx,SH*.85),sub,font('noto',34,500),ink if not lit else tuple(int(v*.8) for v in ink))
        if style%3==0: text(q,(SW*.84,SH*.4),R.choice(['营业中','欢迎光临','外卖']),font('noto',46,700),ink); text(q,(SW*.84,SH*.7),'138****%04d'%(sum(map(ord,name or 'x'))%10000),font('noto',30,500),ink)
    if shut: ns=Image.new('RGB',ns.size)
    a=np.asarray(day).astype(np.float32); sh=np.zeros((H,W),np.float32); sh[sy0+16:sy1+60,30:W-10]=1; sh=np.asarray(Image.fromarray((sh*255).astype('uint8')).filter(ImageFilter.GaussianBlur(20))).astype(np.float32)/255; day=Image.fromarray((a*(1-.55*sh[...,None])).astype('uint8')); d=ImageDraw.Draw(day)
    day.paste(tex(s,((120,.05),)),(b[0],b[1])); d.rectangle(b,outline=tuple(int(c*.5) for c in sign),width=5); d.line((b[0]+4,b[1]+4,b[2]-4,b[1]+4),fill=tuple(min(255,int(c*1.3+20)) for c in sign),width=4); night.paste(ns,(b[0],b[1])); 
    # street dirt: darker towards the ground, a few runs below the sign
    a=np.asarray(day).astype(np.float32); y=np.arange(H)[:,None]/H; k=1-.28*np.clip((y-.86)/.14,0,1)**1.5; k=k*(1+noise(W,H,150,.06)); st=np.repeat(NR.random((1,W//4)),4,1)**7*.22; k=k*(1-st*np.exp(-np.abs(y-.3)*3)); day=Image.fromarray((a*k[...,None]).clip(0,255).astype('uint8'))
    glow=np.asarray(night.filter(ImageFilter.GaussianBlur(26))).astype(np.float32)*.35+np.asarray(night).astype(np.float32); night=Image.fromarray(glow.clip(0,255).astype('uint8'))
    return day,night,glass
L=[('便民超市','烟酒 · 副食 · 日用百货','store',(196,34,30),(255,246,220),'noto',0,(176,168,154),(196,200,202)),
 ('兰州牛肉面','清真 · 手工拉面','noodle',(24,112,82),(255,240,190),'mashan',1,(150,140,126),(96,60,38)),
 ('四季鲜果','','fruit',(244,244,238),(60,140,50),'huang',2,(186,184,178),(200,202,204)),
 ('康民大药房','医保定点','pharm',(18,122,98),(255,255,255),'noto',3,(190,190,186),(206,208,210)),
 ('五金水电','管材 · 灯具 · 开锁','tool',(30,70,150),(255,236,70),'noto',4,(158,152,142),(150,154,156)),
 ('老灶火锅','','hotpot',(58,18,14),(255,190,80),'mashan',5,(92,70,58),(46,34,28)),
 ('安居房产','买卖 · 租赁 · 过户','estate',(26,132,72),(255,255,255),'noto',6,(196,196,194),(70,74,78)),
 ('早点包子铺','豆浆 · 油条 · 粥','bun',(228,120,28),(255,250,230),'kuai',3,(178,172,160),(160,164,166)),
 ('造型美发','','barber',(28,28,32),(238,226,206),'xiao',1,(120,116,112),(30,30,32)),
 ('手机维修','贴膜 · 配件 · 回收','phone',(236,238,240),(30,90,190),'noto',4,(188,190,190),(190,194,198)),
 ('洁净干洗','皮具护理','laundry',(40,110,170),(255,255,255),'huang',0,(196,192,184),(214,216,218)),
 ('烟酒茶行','','wine',(120,18,22),(250,214,130),'xiao',2,(140,120,100),(112,78,46)),
 ('茶饮小站','鲜奶现泡','tea',(246,232,206),(96,60,40),'kuai',5,(206,196,178),(120,84,54)),
 ('宠物生活馆','洗护 · 寄养','pet',(250,190,60),(70,50,40),'kuai',1,(200,196,188),(240,240,238)),
 ('旺铺转让','','x',(150,154,156),(120,124,126),'noto',2,(164,158,148),(0,0,0),True),
 ('','','x',(126,60,50),(126,60,50),'noto',4,(170,166,156),(0,0,0),True)]
if __name__=='__main__':
    D=Image.new('RGBA',(2560,2048)); N=Image.new('RGB',(1280,1024))
    for i,a in enumerate(L):
        d,n,g=shop(*a); d=d.resize((640,512),Image.LANCZOS); d.putalpha(Image.eval(g.resize((640,512),Image.LANCZOS),lambda v:255-int(v*.9))); D.paste(d,(i%4*640,i//4*512)); N.paste(n.resize((320,256),Image.LANCZOS),(i%4*320,i//4*256))
    D.save(B+'shops_d.png'); N.save(B+'shops_n.png'); s=Image.new('RGB',(2560,2048)); s.paste(D.convert('RGB')); s.save(B+'shops_v.png')
