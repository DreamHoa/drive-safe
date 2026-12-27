import json,sys
B='/tmp/claude-0/s/030704002320/scratchpad/more/'
def hw(look,rows,crop=[640,400,400,225],**k):
    return [dict(env='hwy',look=look,s=2000,ego={'v':28},list=r,crop=crop,**k) for r in rows]
V=lambda d,look:[["hatch",7.5,d+22,{"hazard":True,"color":0xe9eaeb}],["triangle",1.62,d-95],["sign",9.6,d-110,{"sign":"bump"}],["pothole",0.62,d,{"w":1.15,"l":1.9}],["patch",0,d+3,{"l":20}]]
def rur(look,rows,crop=[640,400,400,225],**k): return [dict(env='rural',look=look,s=2360,ego={'v':17},list=r,crop=crop,**k) for r in rows]
PR=lambda d:[["pothole",0.5,d,{"w":1.25,"l":1.9}],["pothole",-0.55,d+5.5,{"w":.95,"l":1.3}],["pothole",.75,d+10.5,{"w":1.15,"l":1.6}],["patch",.1,d+7,{"l":22}]]
RK=lambda d,x=-.3:[["rock",x,d,{"size":1}],["rock",x+1.35,d+2.2,{"size":.6}],["rubble",1.5,d+1]]
PP=lambda d:[['person',1.05,d,{'dark':True,'u':1.3,'role':'crosser'}],['sedan',-3.5,d+70,{'h':3.14159,'u':16}]]
PC=lambda d:PR(d)+[['cones',0.5,d-1.5,{'list':[[0,0],[-.5,3.6]],'down':{}}],['sign',4.7,d-55,{'sign':'bump'}]]
WT=lambda d,x=.2:[['water',x,d,{'l':18}],['sign',4.7,d-75,{'sign':'water'}]]
W2=lambda d,**k:[['water',.2,d,{'l':18,**k}]]
SP=dict(sp={'x':0,'ds':0,'w':1.8,'v':18})
CL=[[-.34*0,0]]+[[k*i*.34,i*7] for i in range(1,6) for k in (-1,1)]+[[k*1.7,35+i*9] for i in range(1,6) for k in (-1,1)]
CO=lambda d:[['cones',0,d,{'list':CL,'down':{}}],['board',0,d+48,{'dir':2}],['sign',8.2,d-60,{'sign':'lane','dir':2}]]
PW=lambda d:[[k,x,q,{**m[0],**({'wet':True} if k=='pothole' else {})}] for k,x,q,*m in PR(d)]
sets={
 'v1':rur('night',[RK(69),RK(45)])+hw('night',[RK(80,0)+V(80,0)[:2]])+rur('rain',[PW(57),PW(40)])+hw('rain',[V(76,0)[3:]])+hw('fog',[V(49,0)])+hw('dusk',[V(85,0)]),
 'co':hw('night',[CO(70),CO(100)])+hw('fog',[CO(70),CO(40)])+hw('day',[CO(12)],[400,300,800,450])+hw('dusk',[CO(90)]),
 'w3':rur('rain',[W2(75),W2(50)])+hw('rain',[W2(75),W2(50)])+rur('rain',[W2(16)],[400,400,800,450])+rur('night',[W2(40)]),
 'w4':rur('rain',[W2(50)])+rur('rain',[W2(16)],[400,400,800,450])+hw('rain',[W2(60)])+rur('night',[PR(43),PP(55),PC(43)]),
 'wt':rur('rain',[W2(75),W2(35)+[['suv',0,75]]])+hw('rain',[W2(60,**SP)+[['suv',.2,60,{'u':18}]],W2(28)])+rur('rain',[W2(16)],[400,400,800,450])+rur('overcast',[W2(60)]),
 'rk':rur('day',[RK(115)])+hw('dusk',[RK(103,0)+V(103,0)[:2]])+rur('rain',[WT(100),RK(70)])+rur('dusk',[RK(80),PC(65)]),
 'c2':rur('day',[PR(13)],[500,420,500,281])+hw('day',[V(95,0)])+rur('night',[PC(43),PC(60)])+rur('fog',[PC(37),PC(45)]),
 'cl':rur('day',[PR(14)],[400,400,800,450])+hw('day',[V(95,0)])+rur('day',[PR(72)])+rur('night',[PR(43),PR(30)])+rur('fog',[PR(37)]),
 'pd':rur('day',[PR(72),PR(50)])+rur('night',[PR(36),PR(28)])+rur('fog',[PR(30)])+hw('day',[V(95,0)])+hw('night',[V(45,0),V(35,0)]),
 'pn':rur('night',[PP(55),PP(42)])+rur('rain',[WT(60),WT(35)])+hw('rain',[[['water',.2,60,{'l':18}]],[['water',.2,30,{'l':18}]]]),

 'nh':hw('night',[V(165,0),V(130,0),V(95,0),V(60,0)]),
 'nr':rur('night',[PR(43),RK(64),RK(45),[["person",1.05,55,{"dark":True,"u":1.3,"role":"crosser"}],["sedan",-3.5,120,{"h":3.14159,"u":16}]],[["moto",.75,55,{"dark":True,"lamp":0,"u":7}],["sedan",-3.5,120,{"h":3.14159,"u":16}]],[["moto",.75,55,{"dark":True,"lamp":0,"u":7}]]]),
 'fg':hw('fog',[V(49,0),RK(60,0),V(80,0)])+rur('fog',[PR(37),RK(60)]),
}
for n in sys.argv[1:]: json.dump(sets[n],open(B+n+'.json','w'))
