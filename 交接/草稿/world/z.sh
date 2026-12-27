#!/bin/bash
# z.sh dir name : two enlarged crops
python3 - "$1" "$2" <<'P'
import sys
from PIL import Image
a=Image.open(f'{sys.argv[1]}/{sys.argv[2]}.png').convert('RGB').resize((1600,900)); o=Image.new('RGB',(1600,1100)); o.paste(a.crop((0,280,800,560)).resize((1600,560)),(0,0)); o.paste(a.crop((800,200,1600,480)).resize((1600,560)),(0,550)); o.save(f'{sys.argv[1]}/z.png')
P
