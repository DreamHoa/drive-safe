# dl.py uid-prefix... -> g/<prefix>/m.glb (every file in its own directory)
import json,gzip,sys,subprocess,os
P=json.load(gzip.open('../cars/obj/paths.json.gz'));V={x['u'][:8]:x['u'] for x in json.load(open('veh.json'))}
l=[]
for k in sys.argv[1:]:
    u=V.get(k[:8]);
    if not u or u not in P: print('missing',k);continue
    os.makedirs('g/'+k,exist_ok=True);l.append(f"g/{k}/m.glb https://huggingface.co/datasets/allenai/objaverse/resolve/main/{P[u]}")
subprocess.run(['xargs','-P','6','-L1','sh','-c','[ -s $0 ] || curl -sfL --retry 3 -m 200 -o $0 $1'],input='\n'.join(l),text=True)
for k in sys.argv[1:]:
    f=f'g/{k}/m.glb';print(k,os.path.getsize(f)//1024 if os.path.exists(f) else 'FAIL','KB')
