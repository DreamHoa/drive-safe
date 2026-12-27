cd /home/user/drive-safe/build/ph; P=/tmp/claude-0/s/030704002320/scratchpad/ph; python3 - <<'E'
f='city.py'; s=open(f).read()
a="    for i in range(3): A.box(x + .5 + i * 2.7, x + 2.3 + i * 2.7, 0.02, .04, .5, 1.5 + .4 * (i % 2), mat('poster%d' % i, [0xd8b42a, 0xb8322c, 0x2f6fb0][i], None), 'f', .8)\n"; assert s.count(a)==1
s=s.replace(a,"    freezer(A, k, x + .55, -.62, 0xb8322c); crates(A, k, x + 3.15, -.42); freezer(A, k, x + 5.75, -.62, 0x2f6fb0); sacks(A, k, x + 8.35, -.5)\n")
a="h.append((*stock(A, k, a, a + 2.4, .35, 3.0, 0, 'store', 1.5)[:6], k['alu']))"; assert s.count(a)==1
s=s.replace(a,"h.append((*stock(A, k, a, a + 2.4, .35, 3.0, 0, 'store', 1.5)[:6], k['alu']) if i != 2 else shutter(A, k, a, a + 2.4, .12, 3.0, 0, k['shut']))")
a="def c5(A, k):"; s=s.replace(a,'''def freezer(A, k, x, y, c): # chest freezer: white tub on feet, coloured band with stripes, sliding glass lids
    w, wm, cm, g = 1.55, mat('frz', 0xe9ebea, None, grime=.35, base=.4), mat('frz%x' % c, c, None, grime=.2), mat('frzg', 0x31414c, None); A.box(x, x + w, y, y + .6, .06, .84, wm, 'flrt', .9); A.hbox(x + .02, x + w - .02, y - .012, y, .30, .66, cm); A.hbox(x + .02, x + w - .02, y - .016, y, .60, .63, wm); A.hbox(x + .02, x + w - .02, y - .016, y, .34, .36, wm)
    for i in range(6): A.hcyl((x + .22 + i * .22, y - .02, .48), (x + .22 + i * .22, y, .48), .065, [mat('yelf', 0xe7bd2f, None), wm][i % 2], 18)
    A.hbox(x + .03, x + w - .03, y + .05, y + .55, .84, .85, g); A.hbox(x + w / 2 - .02, x + w / 2 + .02, y + .04, y + .56, .84, .865, k['alu']); A.hbox(x, x + w, y - .02, y + .02, .80, .85, k['alu']); A.hbox(x + w - .34, x + w - .06, y - .01, y, .10, .24, k['dark'])
def crates(A, k, x, y): # drink cases, four high, bottles showing between the slats
    for i in range(4):
        n = [4, 4, 3, 2][i]; x0 = x + (4 - n) * .12; A.box(x0, x0 + n * .46, y, y + .32, .02 + i * .29, .30 + i * .29, mat('crb%d' % (i % 3), [0xb02a24, 0xd9a51f, 0x2a6a3c][i % 3], None, grime=.35), 'flrt', .9)
        for j in range(n):
            a = x0 + j * .46; A.hbox(a + .005, a + .02, y - .012, y, .02 + i * .29, .30 + i * .29, k['dark']); [A.hbox(a + .05 + q * .095, a + .115 + q * .095, y - .010, y, .10 + i * .29, .25 + i * .29, mat('btl%d' % (q % 2), [0x3a2417, 0x23402a][q % 2], None)) for q in range(4)]; A.hbox(a + .03, a + .43, y - .014, y, .055 + i * .29, .085 + i * .29, mat('crw', 0xe6e2d6, None))
def sacks(A, k, x, y): # rice in open sacks on a low bench, price cards stuck in
    A.box(x, x + 2.0, y, y + .42, .02, .30, k['wood'], 'flrt', .8)
    for i in range(4):
        a = x + .04 + i * .49; A.box(a, a + .44, y + .02, y + .40, .30, .80, mat('sack%d' % (i % 2), [0xd9d2bd, 0xc9d0cf][i % 2], None, grime=.3, base=.2), 'flrt', .9); A.hbox(a + .05, a + .39, y + .07, y + .36, .80, .83, mat('rice%d' % (i % 3), [0xf0ead8, 0xe2d6b4, 0xb98d62][i % 3], None)); A.hbox(a + .13, a + .31, y + .19, y + .21, .82, .98, mat('crw', 0xe6e2d6, None)); A.hbox(a + .08, a + .36, y + .005, y + .02, .46, .62, mat('sk%d' % i, [0xa8322a, 0x2c5f9c, 0x2f7a48, 0xa8322a][i], None))
def c5(A, k):''',1)
open(f,'w').write(s)
E
grep -n "'wood'\|'alu'\|'dark'" parts.py | head -4 | cut -c1-140; . $P/env.sh; mkdir -p $P/w/raw2; cp $P/w/raw/* $P/w/raw2/ 2>/dev/null
cat > $P/hq4.sh <<E
. $P/env.sh; export PHOUT=$P/w/raw2 PHTHREADS=2; date +%T; for n in c5 c3 c7 c1 c2 c4 c6; do SPP=48 nice -n 5 \$PY -B city.py \$n 2>&1 | grep -E "triangles|rror|line "; echo "\$n done \$(date +%T)"; done; echo FIN4
E
setsid nohup bash $P/hq4.sh > $P/hq4.log 2>&1 & sleep 60; cat /tmp/claude-0/s/030704002320/scratchpad/ph/hq4.log; tail -3 /tmp/claude-0/s/030704002320/scratchpad/ph/refs2.log