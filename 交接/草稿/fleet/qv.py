import json,re,sys
d=json.load(open('veh.json'));inc=re.compile(sys.argv[1],re.I);mn=int(sys.argv[2])
r=[x for x in d if x['f']>=mn and inc.search(x['n']+' | '+' '.join(x['t']))]
r.sort(key=lambda x:-x['k']);print('##',sys.argv[1][:50],len(r))
for x in r[:int(sys.argv[3])]:print(x['u'][:8],x['f']//1000,'k L',x['k'],x['y'][:4],x['a'],'|',x['n'][:50],'|',x['d'][:110].replace('\n',' '))
