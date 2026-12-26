import json,sys,urllib.request,urllib.parse
for q in sys.argv[1:]:
    for lic in('by','cc0'):
        u='https://api.sketchfab.com/v3/search?'+urllib.parse.urlencode(dict(type='models',q=q,downloadable='true',license=lic,count=24,sort_by='-likeCount'))
        try:d=json.load(urllib.request.urlopen(u,timeout=30))
        except Exception as e:print(q,lic,e);continue
        for m in d['results']:
            if m.get('faceCount',0)>15000:print(q,'|',lic,m['uid'],m['faceCount']//1000,'k L',m['likeCount'],m['publishedAt'][:10],m['user']['username'],'|',m['name'][:50],'|',(m.get('description')or'')[:80].replace('\n',' '))
