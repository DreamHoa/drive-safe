import re,sys,collections
for f in sys.argv[1:]:
    c=collections.Counter();T=collections.Counter();idle=0
    for l in open(f):
        if ' v ' not in l: continue
        e=[x.split(':') for x in re.findall(r'\d+:[\w-]+',l)];end=float(re.search(r' t (\d+)',l)[1])
        for i,(t,k) in enumerate(e): c[k]+=1;T[k]+=(float(e[i+1][0]) if i+1<len(e) else end)-float(t)
    print(f,' '.join(f'{k}:{c[k]}x{T[k]/c[k]:.0f}' for k in sorted(c)))
