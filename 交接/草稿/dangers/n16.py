import json
exec(open('dist.py').read().split("for n in sys")[0])
def eg(o,**e):
    for x in o: x['ego']={**x['ego'],**e}
    return o
BR=dict(a=-8.5,p=0)
json.dump(rur('night',[PP(55),PC(43),RK(69)])+eg(rur('night',[PP(55),PC(43),RK(69)]),**BR)+hw('night',[V(130,0),RK(80,0)+V(80,0)[:2]])+eg(hw('night',[V(130,0),RK(80,0)+V(80,0)[:2]]),**BR),open('n1.json','w'))
wet=lambda L:[[k,x,q,{**(m[0] if m else {}),**({'wet':True} if k=='pothole' else {})}] for k,x,q,*m in L]
c=lambda d:[['cones',1.7,d-11,{'list':[[0,0],[-.1,4]],'down':{}}]]
T=lambda d:[["tyre",.3,d],["plank",-.4,d+1.6]]
K=lambda d,h=False:[["sedan",0,d,{'hazard':h,'h':.1,'color':0x3a3f45}]]
json.dump(rur('rain',[wet(PC(57)),W2(57)+c(57),RK(70)])+hw('rain',[V(125,0)[:2]+W2(125),K(120)])+rur('dusk',[PC(65),RK(80)])+hw('dusk',[RK(103,0)+V(103,0)[:2],V(165,0),V(85,0)[3:]])+hw('night',[K(110)]) +hw('dusk',[T(110)]),open('n2.json','w'))
