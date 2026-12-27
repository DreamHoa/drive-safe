import sys;sys.path.insert(0,'/home/user/drive-safe/build')
from carkit import *
import pickle
ps=pickle.load(open(sys.argv[1],'rb'));M={'varnish':'paint','glass':'glass','black_plastic':'trim','chrome':'chrome','metal':'rim','metal_dark':'rimdark','wheel_rubber':'tyre','brakes':'caliper','sits_leather':'seat','interior':'int','panel':'int','front_lamps':'drl','brakelights_red':'tail','back_blinkers':'ind','blinker_lamps':'ind','rearlights_white':'refl','mirror_left':'refl','mirror_right':'refl'}
look([pn(dict(p,mat=M[p['mat']]),3) for p in ps],sys.argv[2],sys.argv[3],1000,600,10)
