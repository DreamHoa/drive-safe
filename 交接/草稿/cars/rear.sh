cd /home/user/drive-safe; S=/tmp/claude-0/s/030704002320/scratchpad; export SCENES=$(node $S/cars/rear.cjs) WxH=1280x720 DPR=2
for k in ${@:-sedanL ev evsuv suv}; do node test/mirrors.cjs $S/cars/r ${k}_d,${k}_d_b,${k}_n,${k}_n_b; done; $S/bv/bin/python -I - ${@:-sedanL ev evsuv suv} <<'P'
import sys
from PIL import Image
S='/tmp/claude-0/s/030704002320/scratchpad/cars/r/'; K=sys.argv[1:]; W=Image.new('RGB',(2000,390*len(K)))
for i,k in enumerate(K):
    for j,t in enumerate(('_d','_d_b','_n','_n_b')): W.paste(Image.open(S+k+t+'.png').convert('RGB').crop((1060,650,1600,1070)).resize((500,389),3),(500*j,390*i))
W.save(S+'sheet.png')
P
echo done
