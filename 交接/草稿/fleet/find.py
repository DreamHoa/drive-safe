import json,re,sys
d=json.load(open('veh.json'));from collections import Counter
cnt=Counter(x['a'] for x in json.load(open('all.json')))
pat,bad=sys.argv[1],r'bike|motor\b|f1|police|photogram|crash|wreck|rust|low ?poly|lego|toy\b|19[0-8]\d|race|racing|camper|interior|gta|cyber'
for x in sorted(d,key=lambda x:-x['k']):
    n=x['n'].lower()
    if re.search(pat,n) and not re.search(bad,n) and 20000<x['f']<6e6: print(x['u'][:8],'|',x['n'][:44],'|',x['a'][:20],cnt[x['a']],'|',x['f']//1000,'k|',x['l'],x['k'],x['y'][:7],'|',re.sub(r'\s+',' ',x['d'])[:90])
