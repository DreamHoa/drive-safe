# usage: from ed import W ; edits checked by node before the live file is replaced
import subprocess
B='/tmp/claude-0/s/030704002320/scratchpad/world/'
class W:
    def __init__(s,p='/tmp/claude-0/s/030704002320/scratchpad/world/wt/site/js/world.js'): s.p=p; s.s=open(p).read()
    def rep(s,a,b,n=1):
        assert s.s.count(a)==n,(s.s.count(a),a[:90]); s.s=s.s.replace(a,b)
    def save(s):
        open(B+'chk.mjs','w').write(s.s); r=subprocess.run(['node','--check',B+'chk.mjs'],capture_output=True,text=True)
        if r.returncode: raise SystemExit(r.stderr[:1500])
        open(s.p,'w').write(s.s); print('saved')
