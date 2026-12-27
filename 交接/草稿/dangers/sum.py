import re,glob,os,sys
d='/home/claude/scratch/more/t/'; R={}
for f in sorted(glob.glob(d+'*.txt')):
    c,env,look,st=os.path.basename(f)[:-4].split('.')
    for l in open(f):
        m=re.match(r'[✓✗–] ?(?:撞|没来)? *(cn|ph) +(\w+) +(\w+) +\S+ +(\S+)',l)
        if m and '/' in m.group(4):
            a=m.group(4).split('+'); x,n=map(int,a[0].split('/')); R[(m.group(3),env,c,look,st)]=(x,n,int(a[1]) if len(a)>1 else 0)
kinds=[]; 
for k in R:
    q=(k[0],k[1],k[4])
    if q not in kinds: kinds.append(q)
order={'hwy':0,'city':1,'rural':2}; kinds.sort(key=lambda q:(q[2]=='core',order[q[1]]))
N={'hwy':'高速','city':'城市','rural':'乡村/省道'}
def cell(k,env,c,st):
    o=[]
    for l in('day','rain','night'):
        r=R.get((k,env,c,l,st)); o.append(f'{r[0]}/{r[1]}' if r else '–')
    return ' '.join(o) if any(x!='–' for x in o) else '不出现'
for st,name in(('more','本任务的情况'),('core','原有的情况（sim 的）')):
    print(f'\n**{name}**（每格是 晴 雨 夜）\n\n| 情况 | 路 | 中国 | 菲律宾 |\n|---|---|---|---|')
    for k,env,s in kinds:
        if s==st: print(f'| {k} | {N[env]} | {cell(k,env,"cn",s)} | {cell(k,env,"ph",s)} |')
tot={}
for (k,e,c,l,s),(x,n,o) in R.items():
    for key in((c,s),(c,e)): 
        a=tot.setdefault(key,[0,0,0]); a[0]+=x;a[1]+=n;a[2]+=o
print(); print(tot)
print('worst',sorted(((x/n,x,n,k) for k,(x,n,o) in R.items() if x),reverse=True)[:12])
print('low n',[(k,n) for k,(x,n,o) in R.items() if n<4])
