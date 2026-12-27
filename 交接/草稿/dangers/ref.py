import json,urllib.request,urllib.parse,time
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=25).read()
n=0
for q in ['flooded country road','puddle road car splash','water over road rural','flooded road car']:
    try: d=json.loads(get('https://api.openverse.org/v1/images/?'+urllib.parse.urlencode(dict(q=q,page_size=5))))
    except Exception as e: print(q,e); time.sleep(5); continue
    for p in d['results']:
        try: open(f'{n:02}.jpg','wb').write(get(p['thumbnail'])); print(n,p['title']); n+=1
        except Exception as e: print('img',e)
        time.sleep(1)
