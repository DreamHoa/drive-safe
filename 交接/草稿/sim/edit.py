# python3 edit.py file < json [[old,new],...]; checked with node --check before replacing
import sys,json,subprocess,shutil,os
p=sys.argv[1]; t=open(p).read()
for a,b in eval(sys.stdin.read()):
    assert t.count(a)==1,(t.count(a),a[:100]); t=t.replace(a,b)
n='/home/claude/scratch/sim/chk/'+os.path.basename(p); os.makedirs(os.path.dirname(n),exist_ok=True)
n=n.replace('.js','.mjs') if n.endswith('.js') else n
open(n,'w').write(t); subprocess.run(['node','--check',n],check=True); shutil.copyfile(n,p); print('ok')
