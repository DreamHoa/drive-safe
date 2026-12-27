import sys
def rd(*fs):
    r={}
    for f in fs:
        for l in open(f):
            w=l.split()
            if len(w)<12 or w[1]!='arm': continue
            k=w[0];v=[float(w[i]) for i in (2,4,6,8,10)]+[float(w[10])*float(w[12])]
            r[k]=[a+b for a,b in zip(r.get(k,[0]*6),v)]
    return r
A=rd(*sys.argv[1].split(','));B=rd(*sys.argv[2].split(','));n=len(sys.argv[1].split(','))
for k in sorted(set(A)|set(B)):
    f=lambda r:'%3d/%2d/%2d/%2d t%5.1f v%3.0f'%(*r[:4],r[4]/n,r[5]/max(r[4],.01)) if r else '-'
    print(k.ljust(14),f(A.get(k)),' | ',f(B.get(k)))
