import re,urllib.request,urllib.parse,time
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=25).read()
n=0
for u in ['https://highways.dot.gov/history/general-highway-history/back-time/flooded-roadways','https://www.txdot.gov/about/newsroom/stories/know-the-hidden-dangers-of-a-flooded-roadway.html','https://road.cc/content/news/near-miss-day-609-driver-gives-cyclist-soaking-284745','https://www.thedrive.com/news/1555/san-diego-flood-dashcam-is-a-horror-film-in-slow-motion','https://www.climate.gov/print/835435','https://en.wikipedia.org/wiki/Puddle','https://en.wikipedia.org/wiki/Aquaplaning']:
    try: h=get(u).decode('utf8','ignore')
    except Exception as e: print(u[:40],e); continue
    L=re.findall(r'og:image" content="([^"]+)',h)+[x for x in re.findall(r'<img[^>]+src="([^"]+\.(?:jpe?g|JPG)[^"]*)',h)]
    for i in dict.fromkeys(L[:4]):
        try: open(f'{n:02}.jpg','wb').write(get(urllib.parse.urljoin(u,i.replace('&amp;','&')))); print(n,i[-70:]); n+=1
        except Exception as e: print('img',e)
        time.sleep(.6)
