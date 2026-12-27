import json
def P(id,env,look,c,**m):
    d=dict(id=id,env=env,look=look,country=c,seed=5,speed=35 if env=='city' else 60,wait=1.2,zoom=True,at=[-1.5,0,1.5]); d.update(m); return d
S={
'swing':[P('swing','city','day','ph')],'swing_n':[P('swing','city','night','ph')],
'meet':[P('meet','city','day','ph')],'trike':[P('trike_turn','city','day','ph')],
'ped':[P('gap_ped','city','day','ph',at=[-1,0,.6,1.5])],'ped_n':[P('gap_ped','city','night','ph',at=[-1,0,.6,1.5])],
'dog':[P('street_dog','city','day','ph')],'narrow':[P('narrow','rural','day','ph')],
'bs_cn':[P('bend_stop','rural','day','cn')],'bs_ph':[P('bend_stop','rural','day','ph')],
'bs_phn':[P('bend_stop','rural','night','ph')],'bs_phr':[P('bend_stop','rural','rain','ph')],
'bs_city':[P('bend_stop','city','day','ph',seed=36)],
'bw_cn':[P('bend_walk','rural','day','cn')],'bw_ph':[P('bend_walk','rural','day','ph')],
'bw_cnn':[P('bend_walk','rural','night','cn')],'bw_phn':[P('bend_walk','rural','night','ph')],
'cl_cn':[P('curve_line','rural','day','cn',at=[-1.5,0,1.5,2.5])],'cl_ph':[P('curve_line','rural','day','ph',at=[-1.5,0,1.5,2.5])],
'sf':[P('slow_farm','rural','day','cn',seed=36)],
}
for k,v in S.items(): json.dump(v,open(k+'.json','w'))
