import json,gzip,glob,re,collections
out=[]
lic=collections.Counter()
for f in sorted(glob.glob('md/*.gz')):
    try: d=json.load(gzip.open(f))
    except Exception as e: print(f,e); continue
    for u,m in d.items():
        t=' '.join([m.get('name') or '',' '.join(x['name'] for x in m.get('tags',[])),' '.join(c['name'] for c in m.get('categories',[]))]).lower()
        if re.search(r'\b(car|cars|sedan|saloon|vehicle|automobile|fastback|crossover|suv|coupe|cars-vehicles)\b',t):
            out.append(dict(u=u,n=m['name'],l=m.get('license'),a=m['user']['username'],f=m.get('faceCount'),k=m.get('likeCount'),v=m.get('viewCount'),t=[x['name'] for x in m.get('tags',[])],d=(m.get('description') or '')[:1500],url=m.get('viewerUrl'),tex=m.get('archives',{}).get('glb',{}).get('textureCount') if isinstance(m.get('archives'),dict) else None)); lic[m.get('license')]+=1
json.dump(out,open('cars.json','w')); print(len(out),lic)
