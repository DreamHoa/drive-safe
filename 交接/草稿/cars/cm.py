import json,sys,urllib.request,urllib.parse,os,re
q,n,tag=sys.argv[1],int(sys.argv[2]),sys.argv[3]
u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch=q,gsrnamespace=6,gsrlimit=n,prop='imageinfo',iiprop='url|size',iiurlwidth=960))
H={'User-Agent':'image-viewer/1.0'}
d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=30))
for i,p in enumerate(sorted(d.get('query',{}).get('pages',{}).values(),key=lambda p:p['index'])):
    t=p['imageinfo'][0].get('thumburl')
    if not t or not re.search(r'\.jpe?g',t,re.I): continue
    import time; time.sleep(4)
    try: open(f'{tag}_{i}.jpg','wb').write(urllib.request.urlopen(urllib.request.Request(t,headers=H),timeout=30).read()); print(tag,i,p['title'][:90])
    except Exception as e: print('x',e)
