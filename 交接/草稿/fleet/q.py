import json,re,sys
d=json.load(open('all.json'));inc=re.compile(sys.argv[1],re.I);mn=int(sys.argv[2]);fld=sys.argv[3]
r=[x for x in d if x['f']>=mn and inc.search({'n':x['n'],'t':x['n']+' '+' '.join(x['t']),'d':x['n']+' '+' '.join(x['t'])+' '+x['d']}[fld])]
r.sort(key=lambda x:-x['k']);print(len(r))
for x in r[:int(sys.argv[4])]:print(x['u'][:8],x['l'],x['f'],'L',x['k'],x['y'],x['a'],'|',x['n'][:60],'|',','.join(x['t'])[:80])
