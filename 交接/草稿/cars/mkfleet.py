import json
c=json.load(open('/home/user/drive-safe/site/models/cars.json'))
f={}
for k,v in c.items():
    v={a:b for a,b in v.items() if b is not None}
    r=lambda x:[r(i) for i in x] if isinstance(x,list) else round(x,3) if isinstance(x,float) else x
    f[k]={a:r(b) for a,b in v.items()}
f['bus']=dict(l=11.5,w=2.5,h=3.2,plate=[0,.78],plateF=[0,.62],tail=[1.05,1.05,5.8],head=[.93,.88,-5.8])
f['truck']['back']=1
def share(h,ci,r): return {"cn":dict(hwy=h,city=ci,rural=r)}
K={
 'sedan':dict(name='普通轿车',**{'class':'car'},size=[4.7,1.82],models=[dict(file='psedan',share=1,scale=.95),dict(file='sedan2',share=1),dict(file='sedan3',share=1)],share=share(14,13,21),pick=1),
 'sedanL':dict(name='中大型油车轿车',**{'class':'car'},size=[4.96,1.88],models=[dict(file='psedan',share=1)],share=share(22,16,14),fast=34,pick=1),
 'suv':dict(name='紧凑油车 SUV',**{'class':'car'},size=[4.55,1.86],models=[dict(file='csuv',share=1)],share=share(24,20,24),fast=17,pick=2),
 'hatch':dict(name='两厢小车',**{'class':'car'},size=[4.2,1.78],models=[dict(file='hatch',share=1)],share=share(2,10,6),pick=1),
 'mpv':dict(name='旅行车、商务车',**{'class':'car'},size=[4.5,1.83],models=[dict(file='wagon',share=1)],share=share(13,9,21),fast=6,pick=1),
 'ev':dict(name='新能源轿车',**{'class':'car'},size=[4.99,1.96],models=[dict(file='evgt',share=1)],share=share(14,15,8),fast=26,pick=1),
 'evsuv':dict(name='新能源 SUV',**{'class':'car'},size=[5.05,1.97],models=[dict(file='evsuv',share=1)],share=share(11,11,6),fast=17,pick=1),
 'taxi':dict(name='出租车',**{'class':'car'},size=[4.55,1.8],models=[dict(file='sedan2',share=1)],share=share(0,6,0),colors=[['#1c6f93',1],['#1f8a5b',1],['#b8860f',1]],extra='taxiSign'),
 'old90':dict(name='九十年代旧轿车',**{'class':'car'},size=[4.4,1.74],models=[dict(file='old90',share=1)],share=share(.3,.3,1),slow=1),
 'flatbed':dict(name='敞篷货车',**{'class':'lorry'},size=[9.6,2.6],models=[dict(file='flatbed',share=1)],share=share(.45,.45,.7),colors=[['#9fa9b0',1]],extra='crates'),
 'truck':dict(name='厢式货车',**{'class':'lorry'},size=[9.6,2.6],models=[dict(file='truck',share=1)],share=share(.55,.55,.3),colors=[['#e2e4e4',2],['#d5d8d9',1],['#c9d3da',1]]),
 'bus':dict(name='公交车',**{'class':'bus'},size=[11.5,2.5],models=[dict(file='bus',share=1)],share=share(1,1,1),colors=[['#e3e6e5',1]]),
 'tricycle':dict(name='电动三轮',**{'class':'trike'},size=[2.9,1.2],share=share(1,1,1)),
 'scooter':dict(name='外卖电动车',**{'class':'bike'},size=[1.8,.7],share=share(1,1,1)),
}
j=lambda x:json.dumps(x,ensure_ascii=False,separators=(', ',': '))
o=['{']
o+=['"_": '+j("路上有哪些车，只看这个文件。怎么加、怎么换见 交接/换素材.md；改完跑 node test/fleet.test.mjs")+',']
o+=['"colors": '+j([['#e9eaeb',10],['#1a1c20',5],['#5b6168',4],['#8d9297',2],['#7a1518',1],['#1f3a63',1],['#b9b3a5',1],['#274038',1]])+',']
o+=['"plates": {\n  "cn": '+j(dict(car='blue',nev='green',big='yellow',hire='blue'))+',\n  "ph": '+j(dict(car='ph',nev='ph',big='ph',hire='phy'))+'\n},']
o+=['"kinds": {',',\n'.join(f'  "{k}": '+j(v) for k,v in K.items()),'},']
o+=['"files": {',',\n'.join(f'  "{k}": '+j(v) for k,v in f.items()),'}','}']
open('/home/user/drive-safe/site/models/fleet.json','w').write('\n'.join(o)+'\n'); json.load(open('/home/user/drive-safe/site/models/fleet.json'))
