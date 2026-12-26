import json,re,sys
d=[x for x in json.load(open('all.json')) if 'cars-vehicles' in x['c']]
json.dump(d,open('veh.json','w'));print(len(d))
