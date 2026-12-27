import json,sys
B='/tmp/claude-0/s/030704002320/scratchpad/more/'
def hw(look,rows,crop=[640,400,400,225],**k):
    return [dict(env='hwy',look=look,s=2000,ego={'v':28},list=r,crop=crop,**k) for r in rows]
V=lambda d,look:[["hatch",7.5,d+22,{"hazard":True,"color":0xe9eaeb}],["triangle",1.62,d-95],["sign",9.6,d-110,{"sign":"bump"}],["pothole",0.62,d,{"w":1.15,"l":1.9}],["patch",0,d+3,{"l":20}]]
def rur(look,rows,crop=[640,400,400,225],**k): return [dict(env='rural',look=look,s=2360,ego={'v':17},list=r,crop=crop,**k) for r in rows]
PR=lambda d:[["pothole",0.5,d,{"w":1.25,"l":1.9}],["pothole",-0.55,d+5.5,{"w":.95,"l":1.3}],["pothole",.75,d+10.5,{"w":1.15,"l":1.6}],["patch",.1,d+7,{"l":22}]]
RK=lambda d,x=-.3:[["rock",x,d,{"size":1}],["rock",x+1.35,d+2.2,{"size":.6}],["rubble",1.5,d+1]]
sets={
 'nh':hw('night',[V(165,0),V(130,0),V(95,0),V(60,0)]),
 'nr':rur('night',[PR(43),RK(64),RK(45),[["person",1.05,55,{"dark":True,"u":1.3,"role":"crosser"}],["sedan",-3.5,120,{"h":3.14159,"u":16}]],[["moto",.75,55,{"dark":True,"lamp":0,"u":7}],["sedan",-3.5,120,{"h":3.14159,"u":16}]],[["moto",.75,55,{"dark":True,"lamp":0,"u":7}]]]),
 'fg':hw('fog',[V(49,0),RK(60,0),V(80,0)])+rur('fog',[PR(37),RK(60)]),
}
for n in sys.argv[1:]: json.dump(sets[n],open(B+n+'.json','w'))
