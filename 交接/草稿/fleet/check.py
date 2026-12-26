import re
t=open('/home/claude/drive-safe/build/fleet.md').read().split('## 四、')[1]
for name in ('4.1','4.2'):
    b=t.split('### '+name)[1].split('### ')[0]
    rows=[r.split('|') for r in b.splitlines() if re.match(r'\| \d+ \|',r)]
    print(name,len(rows),[sum(int(r[k]) for r in rows) for k in (-4,-3,-2)])
    for l in re.findall(r'^(\d+)\. \*\*(\w+)\*\*(.*)$',b,re.M):
        c=l[2].split('色：')[-1]; n=[int(x) for x in re.findall(r'(\d+)',c.split('（手册')[0])]
        print('  ',l[1],sum(n), '' if sum(n)==100 else c)
for m in re.findall(r'\{ (sedan|sedanL)(.*?)\}',t): print(m[0],sum(float(x) for x in re.findall(r': ([\d.]+)',m[1])))
