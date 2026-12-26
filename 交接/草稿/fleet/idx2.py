import json,gzip,glob
out=[]
for f in sorted(glob.glob('../cars/obj/md/*.gz')):
    d=json.load(gzip.open(f))
    for u,m in d.items():
        if m.get('license') in('by','cc0'):
            out.append(dict(u=u,n=m['name'],l=m['license'],a=m['user']['username'],f=m.get('faceCount') or 0,k=m.get('likeCount') or 0,t=[x['name'] for x in m.get('tags',[])],c=[x['name'] for x in m.get('categories',[])],d=(m.get('description') or '')[:1000],url=m.get('viewerUrl'),y=(m.get('publishedAt')or'')[:10]))
json.dump(out,open('all.json','w'));print(len(out),max(x['y'] for x in out))
