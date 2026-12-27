import json,sys
B='/tmp/claude-0/s/030704002320/scratchpad/more/'
C=[300,250,1000,500]; F=[0,0,1600,800]
T={
'a':[('close_follow','hwy','day',F),('blind_spot','hwy','day',F),('merge_both','hwy','overcast',F),('blowout','hwy','day',C)],
'b':[('closure','hwy','day',C),('ramp_merge','hwy','day',C),('missed_exit','hwy','day',C),('ambulance','hwy','day',F)],
'c':[('filter_moto','city','day',F),('amber_stop','city','day',C),('bus_pull','city','day',C),('bike_side','city','day',F)],
'd':[('ambulance','city','night',F),('curve_line','rural','day',C),('slow_farm','rural','day',C),('narrow','rural','day',C)],
'e':[('unlit','rural','night',C),('water_rock','rural','day',C),('pothole_hwy','hwy','night',C),('closure','hwy','night',C)],
}
A={'close_follow':(-1,1.5),'blind_spot':(-.5,1.5),'blowout':(-1,.8),'closure':(-2,2.5),'ramp_merge':(-2,1.8),'missed_exit':(-1.5,1.2),'ambulance':(.5,4),'filter_moto':(.5,2.5),'amber_stop':(-.5,1.8),'bus_pull':(-1.5,1.8),'bike_side':(-1,2),'curve_line':(.2,2.2),'slow_farm':(-3,1),'narrow':(-1,1.8),'unlit':(-.5,1.3),'water_rock':(-1.5,2),'pothole_hwy':(-.5,3.5),'merge_both':(.3,1.5)}
SP={'hwy':108,'city':50,'rural':64}
for n in sys.argv[1:]:
    o=[]
    for id,env,look,c in T[n]:
        for a in A[id]: o.append(dict(id=id,env=env,look=look,after=a,speed=SP[env],seed=7,crop=c))
    json.dump(o,open(B+n+'.json','w'))
