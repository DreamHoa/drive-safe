import json,gzip,sys,subprocess
P=json.load(gzip.open('paths.json.gz')); C={x['u'][:8]:x['u'] for x in json.load(open('cars.json'))}
l=[]
for k in sys.argv[1:]:
    u=C[k]; l.append(f"glb/{k}.glb https://huggingface.co/datasets/allenai/objaverse/resolve/main/{P[u]}")
subprocess.run(['xargs','-P','8','-L1','sh','-c','[ -s $0 ] || curl -sL --retry 2 -m 100 -o $0 $1'],input='\n'.join(l),text=True)
