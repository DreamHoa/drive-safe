import json,sys
d=json.load(open('all.json'));us=[x['a'] for x in d]
for k in sys.argv[1:]:
    for x in d:
        if x['u'].startswith(k):
            mine=sorted([y for y in d if y['a']==x['a']],key=lambda y:-y['k'])
            print('=====',x['u'],x['l'],x['a'],x['n'],x['f'],'L',x['k'],x['y'],x['url'],x['c'],x['t'],'\nDESC:',x['d'][:600],'\nOTHERS',len(mine),[(y['n'][:40],y['f'],y['y']) for y in mine[:14]])
