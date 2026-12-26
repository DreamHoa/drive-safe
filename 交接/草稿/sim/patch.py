def patch(p, rs):
    t=open(p).read()
    for a,b in rs:
        assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
    open(p,'w').write(t)
