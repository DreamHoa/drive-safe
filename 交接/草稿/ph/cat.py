import sys,re,os,time,html,urllib.parse,subprocess
UA="DriveSafeRefViewer/0.1 (reference viewing only)"
def get(u,o=None):
    a=['curl','-s','-m','20','-A',UA,u]
    if o: a+=['-o',o,'-w','%{http_code}']
    return subprocess.run(a,capture_output=True).stdout
c,name,n=sys.argv[1],sys.argv[2],int(sys.argv[3]); skip=int(sys.argv[4]) if len(sys.argv)>4 else 0

for t in range(5):
    h=get('https://commons.wikimedia.org/wiki/Category:'+urllib.parse.quote(c)).decode('utf8','ignore')
    if len(h)>20000: break
    time.sleep(4)
sub=[html.unescape(x) for x in re.findall(r'href="/wiki/Category:([^"]+)"',h)]
im=[]
for x in re.findall(r'(https://(?:thumb|upload)\.wikimedia\.org/wikipedia/commons/thumb/[^"\s]+?\.jpe?g/)\d+px-([^"\s?]+)',h,re.I):
    if x not in im: im.append(x)
print(len(im),'images; sub:',[urllib.parse.unquote(s) for s in dict.fromkeys(sub)][:40])
d='ref/'+name; os.makedirs(d,exist_ok=True); step=max(1,(len(im)-skip)//n) if n else 1
for i,(b,f) in enumerate(im[skip::step][:n]):
    f=html.unescape(f); o=f'{d}/{i:02d}.jpg'; 
    for t in range(4):
        r=get(html.unescape(b)+'500px-'+f,o)
        if r==b'200': break
        time.sleep(3)
    if r!=b'200': print(i,r); 
    print(i,urllib.parse.unquote(f)[:90]); time.sleep(1.2)
