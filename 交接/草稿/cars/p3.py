import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
import pickle,re
ps=pickle.load(open(sys.argv[1],'rb'));ex=sys.argv[3];mp=eval(sys.argv[5]) if len(sys.argv)>5 else {}
q=[]
for p in ps:
    n=p['name']+'|'+p['mat']
    if ex and re.search(ex,n):continue
    for k,v in mp.items():
        if re.search(k,n):p=dict(p,mat=v);break
    q.append(p)
W,H=(int(v) for v in (sys.argv[6].split('x') if len(sys.argv)>6 else (900,560)))
look(q,sys.argv[2],sys.argv[4],W,H,12)
