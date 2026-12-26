import json,re,sys
d=json.load(open('cars.json')); inc=re.compile(sys.argv[1],re.I); mn=int(sys.argv[2]); fld=sys.argv[3]
r=[]
for x in d:
    s={'n':x['n'],'t':x['n']+' '+' '.join(x['t']),'d':x['n']+' '+' '.join(x['t'])+' '+x['d']}[fld]
    if x['l'] in('by','cc0') and (x['f'] or 0)>=mn and inc.search(s): r.append(x)
r.sort(key=lambda x:-(x['k'] or 0))
print(len(r))
for x in r[:int(sys.argv[4])]: print(x['u'][:8],x['l'],x['f'],'L',x['k'],x['a'],'|',x['n'][:60],'|',','.join(x['t'])[:90])
