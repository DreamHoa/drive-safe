import json,sys,numpy as np
D=json.load(open(sys.argv[1])); AT=json.load(open('/home/user/drive-safe/site/img/ph/atlas.json')); S={'city':(4096,3200),'rural':(4096,1920)}
for n in sys.argv[2:]:
    nm,x,y,turn,W,H=AT[n]; w,h=S[nm]; print('==',n)
    seen={}
    T=D[n]
    for i in range(len(T)):
        P=np.array(T[i]['P']);U=np.array(T[i]['U']); u=U[:,0].copy();v=U[:,1].copy(); X=(x+W*(v if turn else u))*w; Y=(y+H*(1-u if turn else v))*h
        N=np.cross(P[1]-P[0],P[2]-P[0]); a=np.linalg.norm(N)/2; N=N/(np.linalg.norm(N)+1e-9)
        T[i]['q']=(P,np.stack([X,Y],1),N,a)
    i=0
    while i<len(T):
        P,X,N,a=T[i]['q']
        if i+1<len(T) and np.allclose(T[i+1]['q'][2],N,atol=.02): P=np.vstack([P,T[i+1]['q'][0]]);X=np.vstack([X,T[i+1]['q'][1]]);a+=T[i+1]['q'][3];i+=1
        i+=1
        lo,hi=P.min(0),P.max(0)
        if lo[1]>3.4 or a<.02: continue
        print('N%s x%.2f..%.2f y%.2f..%.2f z%.2f..%.2f px %d..%d,%d..%d a%.2f'%(np.round(N,1).tolist(),lo[0],hi[0],lo[1],hi[1],lo[2],hi[2],X[:,0].min(),X[:,0].max(),X[:,1].min(),X[:,1].max(),a))
